/* eslint-disable @typescript-eslint/no-explicit-any */
/** biome-ignore-all lint/style/useTemplate: ignore all */

import crypto from "node:crypto";
import { faker } from "@faker-js/faker";
import { Worker } from "bullmq";
import Dockerode from "dockerode";
import { eq } from "drizzle-orm";
import Redis from "ioredis";
import { db, tables } from "./database/db";
import { DATABASE_STATUS, JOB_STATUS } from "./database/schema";
import { env } from "./env";
import { generateAllConnectionStrings } from "./lib/connection-strings";
import { logToDatabase } from "./lib/job-utils";
import { findAvailablePort } from "./lib/utils";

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

// Image cache to avoid repeated lookups
const imageCache = new Set<string>();

/**
 * Intelligently map user-provided version to the most optimized image variant
 * Priority: Alpine > Slim > Oracle > Official
 */
function getOptimizedImage(type: string, userVersion: string): string {
  const version = userVersion.toLowerCase();

  // PostgreSQL optimization mapping
  if (type === "postgres") {
    // Map common versions to Alpine variants
    const postgresMap: Record<string, string> = {
      latest: "postgres:17-alpine",
      "17": "postgres:17-alpine",
      "16": "postgres:16-alpine",
      "15": "postgres:15-alpine",
      "14": "postgres:14-alpine",
      "13": "postgres:13-alpine",
      "12": "postgres:12-alpine",
      "11": "postgres:11-alpine",
    };

    // Check exact match
    if (postgresMap[version]) {
      return postgresMap[version];
    }

    // Check if user already specified alpine
    if (version.includes("alpine")) {
      return `postgres:${version}`;
    }

    // Try to append -alpine to user's version
    return `postgres:${version}-alpine`;
  }

  // MySQL optimization mapping
  if (type === "mysql") {
    const mysqlMap: Record<string, string> = {
      latest: "mysql:8.4-oracle",
      "8": "mysql:8.4-oracle",
      "8.4": "mysql:8.4-oracle",
      "8.0": "mysql:8.0-oracle",
      "5.7": "mysql:5.7",
      "5": "mysql:5.7",
    };

    if (mysqlMap[version]) {
      return mysqlMap[version];
    }

    // Check if oracle variant available for version
    if (version.startsWith("8")) {
      return `mysql:${version}-oracle`;
    }

    return `mysql:${version}`;
  }

  // Redis optimization mapping
  if (type === "redis") {
    const redisMap: Record<string, string> = {
      latest: "redis:7-alpine",
      "7": "redis:7-alpine",
      "6": "redis:6-alpine",
      "5": "redis:5-alpine",
    };

    if (redisMap[version]) {
      return redisMap[version];
    }

    if (version.includes("alpine")) {
      return `redis:${version}`;
    }

    return `redis:${version}-alpine`;
  }

  // MongoDB optimization mapping
  if (type === "mongo") {
    const mongoMap: Record<string, string> = {
      latest: "mongo:8",
      "8": "mongo:8",
      "7": "mongo:7",
      "6": "mongo:6",
      "5": "mongo:5",
      "4": "mongo:4",
    };

    if (mongoMap[version]) {
      return mongoMap[version];
    }

    // MongoDB doesn't have alpine variants, use official
    return `mongo:${version}`;
  }

  // Fallback for unknown types
  return `${type}:${userVersion}`;
}

/**
 * Get optimized resource limits based on database type
 */
function getResourceLimits(type: string, userConfig: any = {}) {
  // User can override, otherwise use optimized defaults
  const baseMemory = userConfig.memoryLimit || 256 * 1024 * 1024; // 256MB default
  const baseCpu = userConfig.cpuLimit || 500000000; // 0.5 CPU default

  // Type-specific adjustments
  const limits: Record<string, { memory: number; cpu: number; swap: number }> =
    {
      redis: {
        memory: Math.max(baseMemory, 128 * 1024 * 1024), // Min 128MB for Redis
        cpu: baseCpu,
        swap: 0, // No swap for Redis
      },
      postgres: {
        memory: Math.max(baseMemory, 256 * 1024 * 1024), // Min 256MB for Postgres
        cpu: baseCpu,
        swap: baseMemory, // Equal swap
      },
      mysql: {
        memory: Math.max(baseMemory, 256 * 1024 * 1024), // Min 256MB for MySQL
        cpu: baseCpu,
        swap: baseMemory,
      },
      mongo: {
        memory: Math.max(baseMemory, 512 * 1024 * 1024), // Min 512MB for MongoDB (WiredTiger cache)
        cpu: baseCpu,
        swap: baseMemory,
      },
    };

  return (
    limits[type] || {
      memory: baseMemory,
      cpu: baseCpu,
      swap: baseMemory,
    }
  );
}

/**
 * System-wide logger that logs to both database and console
 */
async function systemLog(
  message: string,
  level: "info" | "warn" | "error" = "info",
  databaseId?: string,
) {
  const timestamp = new Date().toISOString();
  const emoji = level === "error" ? "❌" : level === "warn" ? "⚠️" : "ℹ️";
  const formattedMessage = `[${timestamp}] ${emoji} ${message}`;

  // Console log
  if (level === "error") {
    console.error(formattedMessage);
  } else if (level === "warn") {
    console.warn(formattedMessage);
  } else {
    console.log(formattedMessage);
  }

  // Database log (if databaseId provided)
  if (databaseId) {
    try {
      await db.insert(tables.database_logs).values({
        database_id: databaseId,
        message: message,
        level: level,
      });
    } catch (error) {
      console.error(`Failed to write to database logs: ${error}`);
    }
  }
}

/**
 * Pre-pull commonly used images on worker startup for faster job execution
 */
async function prePullCommonImages(): Promise<void> {
  const commonImages = [
    "postgres:17-alpine",
    "postgres:16-alpine",
    "mysql:8.4-oracle",
    "redis:7-alpine",
    "mongo:8",
  ];

  await systemLog("📦 Pre-pulling optimized images in background...", "info");

  // Fire-and-forget background pre-pull to avoid blocking startup
  void (async () => {
    try {
      await Promise.all(
        commonImages.map(async (image) => {
          try {
            const images = await docker.listImages();
            const exists = images.some((img) => img.RepoTags?.includes(image));

            if (!exists) {
              await systemLog(`Pulling ${image}...`, "info");
              await new Promise<void>((resolve, reject) => {
                docker.pull(
                  image,
                  (
                    err: Error | null | undefined,
                    stream?: NodeJS.ReadableStream,
                  ) => {
                    if (err) return reject(err);
                    if (!stream)
                      return reject(
                        new Error("No stream returned from docker.pull"),
                      );

                    docker.modem.followProgress(
                      stream,
                      (followErr: Error | null | undefined) => {
                        if (followErr) {
                          // Report but don't fail the whole pre-pull
                          systemLog(
                            `Failed to pull ${image}: ${followErr.message}`,
                            "warn",
                          );
                          resolve();
                        } else {
                          systemLog(`${image} ready`, "info");
                          imageCache.add(image);
                          resolve();
                        }
                      },
                      // progress handler intentionally ignores the event to avoid log spam
                      () => {
                        /* progress event ignored */
                      },
                    );
                  },
                );
              });
            } else {
              imageCache.add(image);
              await systemLog(`${image} already exists locally`, "info");
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            await systemLog(`Skipping ${image}: ${msg}`, "warn");
          }
        }),
      );

      await systemLog("✅ Pre-pull completed", "info");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await systemLog(`Pre-pull encountered an error: ${msg}`, "warn");
    }
  })();
}

/**
 * Cleanup dangling and unused images to free disk space
 */
async function cleanupUnusedImages() {
  try {
    await systemLog("🧹 Cleaning up unused Docker images...", "info");

    // Remove dangling images
    const danglingImages = await docker.listImages({
      filters: { dangling: ["true"] },
    });

    for (const image of danglingImages) {
      try {
        await docker.getImage(image.Id).remove({ force: false });
        await systemLog(
          `Removed dangling image ${image.Id.substring(0, 12)}`,
          "info",
        );
      } catch {
        // Ignore errors (image might be in use)
      }
    }

    // Prune unused images (not just dangling)
    await docker.pruneImages({
      filters: {
        until: ["24h"], // Remove images not used in 24 hours
      },
    });

    await systemLog("✅ Cleanup completed", "info");
  } catch (err: any) {
    await systemLog(`Cleanup error: ${err.message}`, "error");
  }
}

/**
 * Main worker for database creation
 */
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
    await systemLog(
      `Starting database creation for ${type}:${version} (Job: ${job.id})`,
      "info",
      databaseId,
    );
    await job.updateProgress(10);

    const userDbName =
      config.database?.trim() || generateDbName(type as string);
    const dbName = type !== "redis" ? userDbName : undefined;

    await systemLog(
      `Generated database name: ${userDbName}`,
      "info",
      databaseId,
    );

    // Get optimized image based on user's version
    const image = getOptimizedImage(type, version);
    await logToDatabase(
      job,
      databaseId,
      `Using optimized image: ${image}`,
      "info",
    );
    await systemLog(
      `Optimized image selection: ${version} → ${image}`,
      "info",
      databaseId,
    );

    await job.updateProgress(20);

    // Check if image exists (use cache first for speed)
    let imageExists = imageCache.has(image);

    if (!imageExists) {
      await systemLog(
        `Checking if ${image} exists locally...`,
        "info",
        databaseId,
      );
      const images = await docker.listImages();
      imageExists = images.some((img) => img.RepoTags?.includes(image));

      if (!imageExists) {
        await logToDatabase(
          job,
          databaseId,
          `Pulling image ${image}...`,
          "info",
        );
        await systemLog(
          `Image ${image} not found, pulling...`,
          "info",
          databaseId,
        );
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
        await systemLog(
          `Image ${image} pulled successfully`,
          "info",
          databaseId,
        );
        imageCache.add(image);
      } else {
        imageCache.add(image);
        await logToDatabase(
          job,
          databaseId,
          `Image ${image} already exists`,
          "info",
        );
        await systemLog(`Image ${image} found locally`, "info", databaseId);
      }
    } else {
      await logToDatabase(
        job,
        databaseId,
        `Image ${image} found in cache`,
        "info",
      );
      await systemLog(
        `Image ${image} found in memory cache`,
        "info",
        databaseId,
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
    await systemLog(
      `Port allocation: ${containerPort} (container) → ${hostPort} (host)`,
      "info",
      databaseId,
    );

    // Get optimized resource limits
    const resourceLimits = getResourceLimits(type, config);
    await systemLog(
      `Resource limits: ${Math.floor(resourceLimits.memory / 1024 / 1024)}MB RAM, ${resourceLimits.cpu / 1000000000} CPU`,
      "info",
      databaseId,
    );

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

        // OPTIMIZATION: Memory limits
        Memory: resourceLimits.memory,
        MemorySwap: resourceLimits.memory + resourceLimits.swap,
        MemorySwappiness: 0, // Prefer not to swap

        // OPTIMIZATION: CPU limits
        NanoCpus: resourceLimits.cpu,
        CpuShares: 512, // Lower priority if system is busy

        // OPTIMIZATION: Disk I/O limits
        BlkioWeight: 500, // Medium I/O priority

        // OPTIMIZATION: Use tmpfs for temporary files (RAM-based, faster)
        Tmpfs: {
          "/tmp": "rw,noexec,nosuid,size=64m",
        },

        // OPTIMIZATION: Disable unnecessary features
        SecurityOpt: ["no-new-privileges:true"],
        ReadonlyRootfs: false, // Can't be true for databases
        Privileged: false,

        // OPTIMIZATION: Log rotation to prevent disk bloat
        LogConfig: {
          Type: "json-file",
          Config: {
            "max-size": "5m", // 5MB per log file
            "max-file": "2", // Keep only 2 files = 10MB max
            compress: "true", // Compress rotated logs
          },
        },

        // OPTIMIZATION: Restart policy
        RestartPolicy: {
          Name: "unless-stopped",
        },

        // OPTIMIZATION: Network mode
        NetworkMode: "bridge", // Default, most efficient
      },
      Env: [],

      // Will be set per database type
      Cmd: undefined,
      Healthcheck: {},
    };

    // Database-specific optimizations
    await systemLog(
      `Configuring ${type}-specific optimizations...`,
      "info",
      databaseId,
    );

    switch (type) {
      case "mysql": {
        defaultUser = "root";
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`MYSQL_ROOT_PASSWORD=${defaultPassword}`);
        if (dbName) createOptions.Env.push(`MYSQL_DATABASE=${dbName}`);
        if (config.user) createOptions.Env.push(`MYSQL_USER=${config.user}`);
        if (config.user && config.userPassword)
          createOptions.Env.push(`MYSQL_PASSWORD=${config.userPassword}`);

        // MySQL memory and performance tuning
        createOptions.Env.push("MYSQL_INITDB_SKIP_TZINFO=1");

        // Calculate buffer pool size
        const innodbBufferPoolSize = Math.floor(resourceLimits.memory * 0.5);

        // MySQL server configuration via command line
        createOptions.Cmd = [
          "mysqld",
          "--character-set-server=utf8mb4",
          "--collation-server=utf8mb4_unicode_ci",
          "--innodb-buffer-pool-size=" + innodbBufferPoolSize,
          "--innodb-log-file-size=32M",
          "--innodb-flush-log-at-trx-commit=2",
          "--innodb-flush-method=O_DIRECT",
          "--max-connections=50",
          "--max-allowed-packet=16M",
          "--query-cache-size=0",
          "--query-cache-type=0",
          "--performance-schema=OFF",
          "--skip-log-bin",
          "--skip-log-slave-updates",
        ];

        createOptions.Healthcheck = {
          Test: [
            "CMD",
            "mysqladmin",
            "ping",
            "-h",
            "localhost",
            "-u",
            "root",
            "-p" + defaultPassword,
          ],
          Interval: 10000000000,
          Timeout: 5000000000,
          Retries: 3,
          StartPeriod: 30000000000,
        };

        await systemLog(
          `MySQL optimizations: buffer_pool=${Math.floor(innodbBufferPoolSize / 1024 / 1024)}MB, fsync=2, max_conn=50`,
          "info",
          databaseId,
        );
        break;
      }

      case "postgres": {
        defaultUser = config.user || "postgres";
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`POSTGRES_USER=${defaultUser}`);
        createOptions.Env.push(`POSTGRES_PASSWORD=${defaultPassword}`);
        if (dbName) createOptions.Env.push(`POSTGRES_DB=${dbName}`);

        createOptions.Env.push(
          "POSTGRES_INITDB_ARGS=--encoding=UTF-8 --lc-collate=C --lc-ctype=C",
        );

        // Calculate values first to avoid template literal spacing issues
        const sharedBuffersMB = Math.floor(
          (resourceLimits.memory * 0.25) / 1024 / 1024,
        );

        createOptions.Cmd = [
          "postgres",
          "-c",
          "shared_buffers=" + sharedBuffersMB + "MB",
          "-c",
          "effective_cache_size=128MB",
          "-c",
          "maintenance_work_mem=32MB",
          "-c",
          "work_mem=2MB",
          "-c",
          "max_connections=50",
          "-c",
          "checkpoint_completion_target=0.9",
          "-c",
          "wal_buffers=8MB",
          "-c",
          "default_statistics_target=50",
          "-c",
          "fsync=off",
          "-c",
          "synchronous_commit=off",
          "-c",
          "full_page_writes=off",
          "-c",
          "random_page_cost=1.1",
          "-c",
          "log_statement=none",
          "-c",
          "log_duration=off",
          "-c",
          "log_min_duration_statement=-1",
        ];

        createOptions.Healthcheck = {
          Test: [
            "CMD-SHELL",
            `pg_isready -U ${defaultUser} -d ${dbName || "postgres"}`,
          ],
          Interval: 10000000000,
          Timeout: 5000000000,
          Retries: 3,
          StartPeriod: 20000000000,
        };

        await systemLog(
          `PostgreSQL optimizations: shared_buffers=${sharedBuffersMB}MB, fsync=off (dev mode), max_conn=50`,
          "info",
          databaseId,
        );
        break;
      }

      case "mongo": {
        defaultUser = config.user || "root";
        defaultPassword = config.password || generateSecurePassword();
        createOptions.Env.push(`MONGO_INITDB_ROOT_USERNAME=${defaultUser}`);
        createOptions.Env.push(`MONGO_INITDB_ROOT_PASSWORD=${defaultPassword}`);

        // Calculate WiredTiger cache size
        const wiredTigerCacheSizeGB = Math.max(
          0.25,
          Math.floor((resourceLimits.memory * 0.3) / 1024 / 1024 / 1024),
        );

        createOptions.Cmd = [
          "mongod",
          "--bind_ip_all",
          "--wiredTigerCacheSizeGB=" + wiredTigerCacheSizeGB,
          "--nojournal",
          "--maxConns=50",
          "--setParameter",
          "tcmallocAggressiveMemoryDecommit=true",
        ];

        createOptions.Healthcheck = {
          Test: [
            "CMD",
            "mongosh",
            "--quiet",
            "--eval",
            "db.adminCommand('ping').ok",
          ],
          Interval: 10000000000,
          Timeout: 5000000000,
          Retries: 3,
          StartPeriod: 30000000000,
        };

        await systemLog(
          `MongoDB optimizations: wiredTiger=${wiredTigerCacheSizeGB}GB, journal=off, max_conn=50`,
          "info",
          databaseId,
        );
        break;
      }

      case "redis": {
        defaultPassword = config.password || generateSecurePassword();

        // Calculate max memory
        const maxMemory = Math.floor(resourceLimits.memory * 0.8);

        createOptions.Cmd = [
          "redis-server",
          "--requirepass",
          defaultPassword,
          "--maxmemory",
          String(maxMemory),
          "--maxmemory-policy",
          "allkeys-lru",
          "--save",
          "",
          "--appendonly",
          "no",
          "--bind",
          "0.0.0.0",
          "--protected-mode",
          "yes",
          "--maxclients",
          "100",
          "--tcp-backlog",
          "128",
          "--timeout",
          "300",
          "--tcp-keepalive",
          "60",
          "--lazyfree-lazy-eviction",
          "yes",
          "--lazyfree-lazy-expire",
          "yes",
          "--lazyfree-lazy-server-del",
          "yes",
        ];

        createOptions.Healthcheck = {
          Test: ["CMD", "redis-cli", "--raw", "incr", "ping"],
          Interval: 10000000000,
          Timeout: 3000000000,
          Retries: 3,
          StartPeriod: 5000000000,
        };

        await systemLog(
          `Redis optimizations: maxmemory=${Math.floor(maxMemory / 1024 / 1024)}MB, persistence=off, eviction=lru`,
          "info",
          databaseId,
        );
        break;
      }

      default:
        throw new Error("Unsupported database type");
    }

    await job.updateProgress(80);
    await logToDatabase(
      job,
      databaseId,
      "Creating optimized container...",
      "info",
    );
    await systemLog("Creating Docker container...", "info", databaseId);

    const container = await docker.createContainer(createOptions);
    await systemLog(
      `Container created: ${container.id.substring(0, 12)}`,
      "info",
      databaseId,
    );

    await systemLog("Starting container...", "info", databaseId);
    await container.start();

    await logToDatabase(
      job,
      databaseId,
      `Container ${container.id.substring(0, 12)} started with limits: ${Math.floor(resourceLimits.memory / 1024 / 1024)}MB RAM, ${resourceLimits.cpu / 1000000000} CPU`,
      "info",
    );
    await systemLog(
      `Container ${container.id.substring(0, 12)} started successfully`,
      "info",
      databaseId,
    );
    await job.updateProgress(90);

    // Generate both local and remote connection strings
    await systemLog("Generating connection strings...", "info", databaseId);
    const connectionConfig = {
      type,
      user: defaultUser,
      password: defaultPassword,
      port: hostPort,
      databaseName: type === "redis" ? undefined : dbName || undefined,
    };

    const connectionStrings = generateAllConnectionStrings(connectionConfig);
    await systemLog(
      `Connection string generated: ${connectionStrings.local.substring(0, 50)}...`,
      "info",
      databaseId,
    );

    const result = {
      id: container.id,
      type,
      version: image,
      port: hostPort,
      databaseName: type === "redis" ? null : dbName || null,
      user: defaultUser || null,
      password: defaultPassword || null,
      connectionString: connectionStrings.local,
      remoteConnectionString: connectionStrings.remote,
      resourceLimits: {
        memory: `${Math.floor(resourceLimits.memory / 1024 / 1024)}MB`,
        cpu: `${resourceLimits.cpu / 1000000000} CPUs`,
      },
      optimizations: {
        imageType: image.includes("alpine")
          ? "Alpine (70% smaller)"
          : image.includes("oracle")
            ? "Oracle (optimized)"
            : "Official",
        persistenceDisabled: type === "redis" || type === "mongo",
        fsyncDisabled: type === "postgres",
      },
      message: "Database created with maximum optimizations",
    };

    // Update database record
    await systemLog("Updating database record...", "info", databaseId);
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
    await systemLog("Updating job record...", "info", databaseId);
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
    await systemLog(
      `✅ Database creation completed successfully for ${type} (Job: ${job.id})`,
      "info",
      databaseId,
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
  systemLog(`✅ Job ${job.id} completed successfully`, "info");
});

worker.on("failed", async (job, err) => {
  await systemLog(`❌ Job ${job?.id} failed: ${err.message}`, "error");

  if (job?.data?.databaseId) {
    // Log error to database
    try {
      await db.insert(tables.database_logs).values({
        database_id: job.data.databaseId,
        message: `Job failed: ${err.message}`,
        level: "error",
      });
    } catch (logError: any) {
      await systemLog(
        `Failed to log error to database: ${logError.message}`,
        "error",
      );
    }

    // Update database status
    await db
      .update(tables.database)
      .set({ status: DATABASE_STATUS.FAILED })
      .where(eq(tables.database.id, job.data.databaseId));

    await systemLog(
      `Database ${job.data.databaseId} marked as FAILED`,
      "error",
      job.data.databaseId,
    );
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

// Graceful shutdown
process.on("SIGTERM", async () => {
  await systemLog("🛑 SIGTERM received, closing worker gracefully...", "warn");
  await worker.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  await systemLog("🛑 SIGINT received, closing worker gracefully...", "warn");
  await worker.close();
  process.exit(0);
});

// Start pre-pulling images in background (non-blocking)
prePullCommonImages();

// Cleanup unused images every 6 hours
setInterval(cleanupUnusedImages, 6 * 60 * 60 * 1000);

// Log worker startup
systemLog("🔄 Optimized worker started and ready for jobs...", "info");
systemLog("📊 Optimizations enabled:", "info");
systemLog("  • Alpine/Oracle images (70% smaller)", "info");
systemLog("  • Memory limits (256-512MB per container)", "info");
systemLog("  • CPU limits (0.5 CPU per container)", "info");
systemLog("  • Persistence disabled for dev (2-3x faster)", "info");
systemLog("  • Log rotation (max 10MB per container)", "info");
systemLog("  • Health checks enabled", "info");
systemLog("  • Auto cleanup every 6 hours", "info");
systemLog("  • Auto restart on failure", "info");
