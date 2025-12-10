import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    // Database
    DATABASE_URL: z.url(),

    // App Configuration
    NODE_ENV: z.string(),
    PORT: z.coerce.number(),

    // Google
    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),

    // Resend
    RESEND_API_KEY: z.string(),

    // Upstash
    UPSTASH_URL: z.url(),
    UPSTASH_TOKEN: z.string(),

    // Domain
    COOKIE_DOMAIN: z.string().optional(),

    // Logs
    LOG_LEVEL: z.enum([
      "fatal",
      "error",
      "warn",
      "info",
      "debug",
      "trace",
      "silent",
    ]),

    // Redis
    REDIS_HOST: z.string(),
    REDIS_PORT: z.coerce.number(),
    REDIS_PASSWORD: z.string(),

    // Minio
    MINIO_ENDPOINT: z.string(),
    MINIO_BUCKET: z.string(),
    MINIO_ACCESS_KEY: z.string(),
    MINIO_SECRET_KEY: z.string(),

    // Public Access Configuration
    SERVER_DOMAIN: z.url(),

    // SSH Configuration (for SSH tunneling)
    SSH_USER: z.string(),
    SSH_PORT: z.coerce.number(),

    // Backup Configuration
    BACKUP_DIR: z.string().default("./backups"),
  },
  runtimeEnv: process.env,
});
