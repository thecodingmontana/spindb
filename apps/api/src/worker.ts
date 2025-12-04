/* eslint-disable @typescript-eslint/no-explicit-any */
// src/worker.ts
import { Worker } from "bullmq";
import Dockerode from "dockerode";
import { faker } from "@faker-js/faker";
import { findAvailablePort } from "./lib/utils";
import Redis from "ioredis";
import { env } from "./env";

const docker = new Dockerode();

const worker = new Worker(
  "database-creation",
  async (job) => {
    const { type, version = "latest", config = {} } = job.data;

    // Update progress
    await job.updateProgress(10);

    const userDbName = config.database?.trim();
    const dbName =
      type !== "redis" && !userDbName
        ? faker.database.mongodbObjectId().slice(0, 12).toLowerCase()
        : userDbName;

    const image = `${type}:${version}`;

    // Check if image exists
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

    // Create container (your existing logic)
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

    // Database-specific config (your existing switch statement)
    switch (type) {
      case "mysql":
        defaultUser = "root";
        defaultPassword = config.password || "root";
        createOptions.Env.push(`MYSQL_ROOT_PASSWORD=${defaultPassword}`);
        if (dbName) createOptions.Env.push(`MYSQL_DATABASE=${dbName}`);
        if (config.user) createOptions.Env.push(`MYSQL_USER=${config.user}`);
        if (config.user && config.userPassword)
          createOptions.Env.push(`MYSQL_PASSWORD=${config.userPassword}`);
        break;

      case "postgres":
        defaultUser = config.user || "postgres";
        defaultPassword = config.password || "postgres";
        createOptions.Env.push(`POSTGRES_USER=${defaultUser}`);
        createOptions.Env.push(`POSTGRES_PASSWORD=${defaultPassword}`);
        if (dbName) createOptions.Env.push(`POSTGRES_DB=${dbName}`);
        break;

      case "mongo":
        defaultUser = config.user || "root";
        defaultPassword = config.password || "example";
        createOptions.Env.push(`MONGO_INITDB_ROOT_USERNAME=${defaultUser}`);
        createOptions.Env.push(`MONGO_INITDB_ROOT_PASSWORD=${defaultPassword}`);
        break;

      case "redis":
        defaultPassword = config.password || "";
        if (defaultPassword)
          createOptions.Env.push(`REDIS_PASSWORD=${defaultPassword}`);
        break;

      default:
        throw new Error("Unsupported database type");
    }

    await job.updateProgress(80);
    await job.log("Creating container...");

    const container = await docker.createContainer(createOptions);
    await container.start();

    await job.updateProgress(100);
    await job.log("Container started successfully");

    // Build connection string
    const host = "localhost";
    let connectionString = "";

    switch (type) {
      case "mysql":
        connectionString = `mysql://${defaultUser}:${defaultPassword}@${host}:${hostPort}/${dbName || ""}`;
        break;
      case "postgres":
        connectionString = `postgresql://${defaultUser}:${defaultPassword}@${host}:${hostPort}/${dbName || "postgres"}`;
        break;
      case "mongo":
        connectionString = `mongodb://${defaultUser}:${defaultPassword}@${host}:${hostPort}/${dbName || "admin"}?authSource=admin`;
        break;
      case "redis": {
        const authPart = defaultPassword ? `${defaultPassword}@` : "";
        connectionString = `redis://${authPart}${host}:${hostPort}`;
        break;
      }
    }

    return {
      id: container.id,
      type,
      version,
      port: hostPort,
      databaseName: type === "redis" ? null : dbName || null,
      user: defaultUser || null,
      password: defaultPassword || null,
      connectionString,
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
    concurrency: 3, // Process 3 jobs at a time
  },
);

worker.on("completed", (job) => {
  console.log(`✅ Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err.message);
});

console.log("🔄 Worker started, waiting for jobs...");
