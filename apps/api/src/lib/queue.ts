// src/lib/queue.ts
import { Queue, QueueEvents } from "bullmq";
import Redis from "ioredis";

const connection = new Redis({
  host: "localhost",
  port: parseInt("6379"),
  // password: "B3tterM0ntana",
  maxRetriesPerRequest: null,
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
