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
import { DATABASE_STATUS } from "./database/schema";

// Generate a cryptographically secure password (URL-safe, no special characters)
function generateSecurePassword(length: number = 32): string {
  // Only alphanumeric characters to avoid URL encoding issues in connection strings
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const randomBytes = crypto.randomBytes(length);
  let password = "";

  for (let i = 0; i < length; i++) {
    password += charset[randomBytes[i] % charset.length];
  }

  // Ensure password has at least one of each required character type
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  // If missing any character type, regenerate (rare case)
  if (!hasLower || !hasUpper || !hasNumber) {
    return generateSecurePassword(length);
  }

  return password;
}

const docker = new Dockerode();

const worker = new Worker(
  "database-creation",
  async (job) => {
    const { type, version = "latest", config = {}, databaseId } = job.data;

    await job.updateProgress(10);

    const userDbName = config.database?.trim();
    const dbName =
      type !== "redis" && !userDbName
        ? faker.database.mongodbObjectId().slice(0, 12).toLowerCase()
        : userDbName;

    const image = `${type}:${version}`;

    await job.updateProgress(20);
    const images = await docker.listImages();
    const imageExists = images.some((img) => img.RepoTags?.includes(image));

    if (!imageExists) {
      await job.log(`Pulling image ${image}...`);
      await job.updateProgress(30);

      await new Promise((resolve, reject) => {
        docker.pull(image, (err: any, stream: any) => {
          if (err) return reject(err);
          docker.modem.followProgress(stream, (err: any) =>
            err ? reject(err) : resolve(null),
          );
        });
      });

      await job.log(`Image ${image} pulled successfully`);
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
        // Redis also gets a secure password by default for security
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`REDIS_PASSWORD=${defaultPassword}`);
        break;

      default:
        throw new Error("Unsupported database type");
    }

    await job.updateProgress(80);
    await job.log("Creating container...");

    const container = await docker.createContainer(createOptions);
    await container.start();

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

    // Update database record
    if (databaseId) {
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
    }

    await job.updateProgress(100);
    await job.log("Container started successfully");

    return {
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
    await db
      .update(tables.database)
      .set({ status: DATABASE_STATUS.FAILED })
      .where(eq(tables.database.id, job.data.databaseId));
  }
});

console.log("🔄 Worker started, waiting for jobs...");
