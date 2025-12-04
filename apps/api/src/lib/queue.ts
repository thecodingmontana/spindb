// src/lib/queue.ts
import { env } from "@/env";
import { Queue, QueueEvents } from "bullmq";
import Redis from "ioredis";

const connection = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null,
  password: env.REDIS_PASSWORD,
});

export const databaseQueue = new Queue("database-creation", {
  connection,
  defaultJobOptions: {
    attempts: 4,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hou
      count: 100,
    },
    removeOnFail: {
      age: 7200, // Keep failed jobs for 2 hours
    },
  },
});

export const queueEvents = new QueueEvents("database-creation", { connection });
