/* eslint-disable @typescript-eslint/no-explicit-any */
import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import Dockerode from "dockerode";
import { Client } from "pg";
import Redis from "ioredis";

const router = createRouter();
const docker = new Dockerode();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases", "Workspace"],
    summary: "Test database connectivity",
    request: {
      params: z.object({
        id: z.string(),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          success: z.boolean(),
          connected: z.boolean(),
          message: z.string(),
          testedAt: z.string(),
        }),
        "Connection test result",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        z.object({ error: z.string() }),
        "Unsupported database type",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        z.object({
          success: z.boolean(),
          connected: z.boolean(),
          message: z.string(),
          error: z.string().optional(),
        }),
        "Connection failed",
      ),
    },
  }),
  async (c) => {
    const { id } = c.req.valid("param");

    try {
      const containerInfo = await docker.getContainer(id).inspect();
      const image = containerInfo.Config.Image;
      const type = image.split(":")[0].split("/").pop();
      const ports = containerInfo.NetworkSettings.Ports;
      const hostPortStr = Object.values(ports)[0]?.[0]?.HostPort;

      if (!hostPortStr) throw new Error("No host port exposed");

      const hostPort = parseInt(hostPortStr);
      const env = Object.fromEntries(
        containerInfo.Config.Env.map((e: string) => e.split("=")) as [
          string,
          string,
        ][],
      );

      let connected = false;
      let message = "";

      switch (type) {
        case "mysql": {
          const mysql2 = await import("mysql2/promise");
          const conn = await mysql2.createConnection({
            host: "localhost",
            port: hostPort,
            user: "root",
            password: env.MYSQL_ROOT_PASSWORD || "root",
            database: env.MYSQL_DATABASE,
          });
          await conn.ping();
          await conn.end();
          connected = true;
          message = "MySQL connection successful!";
          break;
        }
        case "postgres": {
          const client = new Client({
            host: "localhost",
            port: hostPort,
            user: env.POSTGRES_USER || "postgres",
            password: env.POSTGRES_PASSWORD || "postgres",
            database: env.POSTGRES_DB || "postgres",
          });
          await client.connect();
          await client.query("SELECT 1");
          await client.end();
          connected = true;
          message = "PostgreSQL connection successful!";
          break;
        }
        case "mongo": {
          const { MongoClient } = await import("mongodb");
          const uri = env.MONGO_INITDB_ROOT_USERNAME
            ? `mongodb://${env.MONGO_INITDB_ROOT_USERNAME}:${env.MONGO_INITDB_ROOT_PASSWORD}@localhost:${hostPort}/admin?authSource=admin`
            : `mongodb://localhost:${hostPort}`;
          const client = new MongoClient(uri);
          await client.connect();
          await client.db("admin").command({ ping: 1 });
          await client.close();
          connected = true;
          message = "MongoDB connection successful!";
          break;
        }
        case "redis": {
          const redis = new Redis({
            host: "localhost",
            port: hostPort,
            password: env.REDIS_PASSWORD || undefined,
          });
          await redis.ping();
          redis.disconnect();
          connected = true;
          message = "Redis connection successful!";
          break;
        }
        default:
          return c.json(
            { error: "Unsupported database type" },
            HttpStatusCodes.BAD_REQUEST,
          );
      }

      return c.json(
        {
          success: true,
          connected,
          message,
          testedAt: new Date().toISOString(),
        },
        HttpStatusCodes.OK,
      );
    } catch (err: any) {
      return c.json(
        {
          success: false,
          connected: false,
          message: "Connection failed",
          error: err.message || String(err),
        },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
