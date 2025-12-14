/* eslint-disable @typescript-eslint/no-explicit-any */

import { Worker } from "bullmq";
import Dockerode from "dockerode";
import crypto from "crypto";
import { faker } from "@faker-js/faker";
import { findAvailablePort } from "./lib/utils";
import Redis from "ioredis";
import { env } from "./env";
import { eq } from "drizzle-orm";
import { generateAllConnectionStrings } from "./lib/connection-strings";
import { db, tables } from "./database/db";
import { DATABASE_STATUS, JOB_STATUS } from "./database/schema";
import { logToDatabase } from "./lib/job-utils";

// Generate a cryptographically secure password (URL-safe, no special characters)
function generateSecurePassword(length: number = 32): string {
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const randomBytes = crypto.randomBytes(length);
  let password = "";

  for (let i = 0; i < length; i++) {
    password += charset[randomBytes[i] % charset.length];
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  if (!hasLower || !hasUpper || !hasNumber) {
    return generateSecurePassword(length);
  }

  return password;
}

function generateDbName(type: string): string {
  const adjective = faker.word
    .adjective()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const noun = faker.word
    .noun()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `${adjective}-${noun}-${type}-db`;
}

const docker = new Dockerode();

const worker = new Worker(
  "database-creation",
  async (job) => {
    const {
      type,
      version = "latest",
      config = {},
      databaseId,
      jobRecordId,
    } = job.data;

    if (!databaseId) {
      throw new Error("databaseId is required");
    }

    if (!jobRecordId) {
      throw new Error("jobRecordId is required");
    }

    await logToDatabase(job, databaseId, "Starting database creation", "info");
    await job.updateProgress(10);

    const userDbName =
      config.database?.trim() || generateDbName(type as string);
    const dbName = type !== "redis" ? userDbName : undefined;

    const image = `${type}:${version}`;

    await job.updateProgress(20);
    const images = await docker.listImages();
    const imageExists = images.some((img) => img.RepoTags?.includes(image));

    if (!imageExists) {
      await logToDatabase(job, databaseId, `Pulling image ${image}...`, "info");
      await job.updateProgress(30);

      await new Promise((resolve, reject) => {
        docker.pull(image, (err: any, stream: any) => {
          if (err) return reject(err);
          docker.modem.followProgress(stream, (err: any) =>
            err ? reject(err) : resolve(null),
          );
        });
      });

      await logToDatabase(
        job,
        databaseId,
        `Image ${image} pulled successfully`,
        "info",
      );
    } else {
      await logToDatabase(
        job,
        databaseId,
        `Image ${image} already exists`,
        "info",
      );
    }

    await job.updateProgress(60);

    const defaultPorts: Record<string, number> = {
      mysql: 3306,
      postgres: 5432,
      mongo: 27017,
      redis: 6379,
    };

    const containerPort = defaultPorts[type] || 3000;
    const hostPort = await findAvailablePort(containerPort);

    await logToDatabase(job, databaseId, `Allocated port ${hostPort}`, "info");

    let defaultUser = "";
    let defaultPassword = "";

    const createOptions: any = {
      Image: image,
      name: `${type}-${version.replace(/[^a-zA-Z0-9]/g, "")}-${Date.now()}`,
      ExposedPorts: { [`${containerPort}/tcp`]: {} },
      HostConfig: {
        PortBindings: {
          [`${containerPort}/tcp`]: [{ HostPort: hostPort.toString() }],
        },
      },
      Env: [],
    };

    switch (type) {
      case "mysql":
        defaultUser = "root";
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`MYSQL_ROOT_PASSWORD=${defaultPassword}`);
        if (dbName) createOptions.Env.push(`MYSQL_DATABASE=${dbName}`);
        if (config.user) createOptions.Env.push(`MYSQL_USER=${config.user}`);
        if (config.user && config.userPassword)
          createOptions.Env.push(`MYSQL_PASSWORD=${config.userPassword}`);
        break;

      case "postgres":
        defaultUser = config.user || "postgres";
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`POSTGRES_USER=${defaultUser}`);
        createOptions.Env.push(`POSTGRES_PASSWORD=${defaultPassword}`);
        if (dbName) createOptions.Env.push(`POSTGRES_DB=${dbName}`);
        break;

      case "mongo":
        defaultUser = config.user || "root";
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`MONGO_INITDB_ROOT_USERNAME=${defaultUser}`);
        createOptions.Env.push(`MONGO_INITDB_ROOT_PASSWORD=${defaultPassword}`);
        break;

      case "redis":
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`REDIS_PASSWORD=${defaultPassword}`);
        break;

      default:
        throw new Error("Unsupported database type");
    }

    await job.updateProgress(80);
    await logToDatabase(job, databaseId, "Creating container...", "info");

    const container = await docker.createContainer(createOptions);
    await container.start();

    await logToDatabase(
      job,
      databaseId,
      `Container ${container.id} started`,
      "info",
    );
    await job.updateProgress(90);

    // Generate both local and remote connection strings
    const connectionConfig = {
      type,
      user: defaultUser,
      password: defaultPassword,
      port: hostPort,
      databaseName: type === "redis" ? undefined : dbName || undefined,
    };

    const connectionStrings = generateAllConnectionStrings(connectionConfig);

    const result = {
      id: container.id,
      type,
      version,
      port: hostPort,
      databaseName: type === "redis" ? null : dbName || null,
      user: defaultUser || null,
      password: defaultPassword || null,
      connectionString: connectionStrings.local,
      remoteConnectionString: connectionStrings.remote,
      message: "Database created and started",
    };

    // Update database record
    await db
      .update(tables.database)
      .set({
        container_id: container.id,
        port: hostPort,
        connection_string: connectionStrings.local,
        remote_connection_string: connectionStrings.remote,
        database_name: type === "redis" ? null : dbName || null,
        user: defaultUser || null,
        password: defaultPassword || null,
        status: DATABASE_STATUS.RUNNING,
      })
      .where(eq(tables.database.id, databaseId));

    // Update job record
    await db
      .update(tables.job)
      .set({
        status: JOB_STATUS.COMPLETED,
        completed_at: new Date(),
        result: result,
      })
      .where(eq(tables.job.id, jobRecordId));

    await job.updateProgress(100);
    await logToDatabase(
      job,
      databaseId,
      "Database creation completed successfully",
      "info",
    );

    return result;
  },
  {
    connection: new Redis({
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      maxRetriesPerRequest: null,
      password: env.REDIS_PASSWORD,
    }),
    concurrency: 3,
  },
);

worker.on("completed", (job) => {
  console.log(`✅ Job ${job.id} completed`);
});

worker.on("failed", async (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err.message);

  if (job?.data?.databaseId) {
    // Log error to database
    try {
      await db.insert(tables.database_logs).values({
        database_id: job.data.databaseId,
        message: `Job failed: ${err.message}`,
        level: "error",
      });
    } catch (logError) {
      console.error("Failed to log error to database:", logError);
    }

    // Update database status
    await db
      .update(tables.database)
      .set({ status: DATABASE_STATUS.FAILED })
      .where(eq(tables.database.id, job.data.databaseId));
  }

  if (job?.data?.jobRecordId) {
    // Update job record status
    await db
      .update(tables.job)
      .set({
        status: JOB_STATUS.FAILED,
        completed_at: new Date(),
        error_message: err.message,
      })
      .where(eq(tables.job.id, job.data.jobRecordId));
  }
});

console.log("🔄 Worker started, waiting for jobs...");
