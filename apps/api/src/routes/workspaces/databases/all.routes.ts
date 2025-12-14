// src/routes/databases/all.routes.ts
import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import {
  database,
  workspace_members,
  DATABASE_STATUS,
} from "@/database/schema";
import { eq, and, desc } from "drizzle-orm";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { DatabaseSchema } from "@repo/shared/zod-schema/databases";
import { WorkspaceIdParamSchema } from "@repo/shared/zod-schema/workspaces";
import Dockerode from "dockerode";

const router = createRouter();
const docker = new Dockerode();

// Container metrics schema
const ContainerMetricsSchema = z.object({
  pid: z.number(),
  uptime: z.number(),
  cpu: z.number(),
  memory: z.object({
    usage: z.number(),
    limit: z.number(),
    percent: z.number(),
  }),
  connections: z.number(),
  status: z.string(),
});

// Extended database schema with container metrics
const DatabaseWithMetricsSchema = DatabaseSchema.extend({
  containerMetrics: ContainerMetricsSchema.nullable(),
});

// Response schema
const DatabaseListWithMetricsResponseSchema = z.object({
  databases: z.array(DatabaseWithMetricsSchema),
  message: z.string(),
  pagination: z.object({
    limit: z.number(),
    offset: z.number(),
    total: z.number(),
  }),
});

// Helper function to get container stats
async function getContainerStats(containerId: string) {
  try {
    const container = docker.getContainer(containerId);

    // Check if container exists and is running
    const containerInfo = await container.inspect();

    if (!containerInfo.State.Running) {
      return null;
    }

    // Get container stats (single read, no stream)
    const stats = await container.stats({ stream: false });

    // Calculate CPU usage percentage
    const cpuDelta =
      stats.cpu_stats.cpu_usage.total_usage -
      stats.precpu_stats.cpu_usage.total_usage;
    const systemDelta =
      stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage;
    const cpuCount = stats.cpu_stats.online_cpus || 1;
    const cpuPercent = (cpuDelta / systemDelta) * cpuCount * 100;

    // Calculate memory usage
    const memoryUsage = stats.memory_stats.usage || 0;
    const memoryLimit = stats.memory_stats.limit || 0;
    const memoryPercent =
      memoryLimit > 0 ? (memoryUsage / memoryLimit) * 100 : 0;

    // Get network connections (approximate)
    const connections = stats.networks ? Object.keys(stats.networks).length : 0;

    // Calculate uptime
    const startedAt = new Date(containerInfo.State.StartedAt);
    const uptime = Math.floor((Date.now() - startedAt.getTime()) / 1000); // uptime in seconds

    return {
      pid: containerInfo.State.Pid,
      uptime,
      cpu: parseFloat(cpuPercent.toFixed(2)),
      memory: {
        usage: memoryUsage,
        limit: memoryLimit,
        percent: parseFloat(memoryPercent.toFixed(2)),
      },
      connections,
      status: containerInfo.State.Status,
    };
  } catch (error) {
    console.error(`Error getting stats for container ${containerId}:`, error);
    return null;
  }
}

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Workspace"],
    summary: "List all databases in workspace with metrics",
    request: {
      params: WorkspaceIdParamSchema,
      query: z.object({
        limit: z
          .string()
          .optional()
          .default("0")
          .transform(Number)
          .pipe(z.number().int().nonnegative().max(100))
          .openapi({
            description: "Number of databases to return (0 = all, max: 100)",
            example: "0",
          }),
        offset: z
          .string()
          .optional()
          .default("0")
          .transform(Number)
          .pipe(z.number().int().nonnegative())
          .openapi({
            description: "Number of databases to skip",
            example: "0",
          }),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseListWithMetricsResponseSchema,
        "List of databases in the workspace with real-time metrics",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this workspace",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { workspaceId } = c.req.valid("param");
    const { limit, offset } = c.req.valid("query");
    const userId = c.get("user")?.id;

    try {
      // Verify user has access to workspace
      const membership = await db.query.workspace_members.findFirst({
        where: and(
          eq(workspace_members.workspace_id, workspaceId),
          eq(workspace_members.user_id, userId!),
        ),
      });

      if (!membership) {
        return c.json(
          { error: "Not authorized to access this workspace" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Get all databases in the workspace
      const allDatabases = await db
        .select()
        .from(database)
        .where(eq(database.workspace_id, workspaceId))
        .orderBy(desc(database.created_at));

      const total = allDatabases.length;
      const paginatedDatabases =
        limit === 0 ? allDatabases : allDatabases.slice(offset, offset + limit);

      // Fetch real-time container stats for all running databases
      const databasesWithMetrics = await Promise.all(
        paginatedDatabases.map(async (dbRecord) => {
          let containerMetrics = null;

          if (
            dbRecord.container_id &&
            dbRecord.status === DATABASE_STATUS.RUNNING
          ) {
            containerMetrics = await getContainerStats(dbRecord.container_id);
          }

          return {
            ...dbRecord,
            containerMetrics,
          };
        }),
      );

      return c.json(
        {
          databases: databasesWithMetrics,
          message: "Successfully retrieved all workspace databases",
          pagination: {
            limit,
            offset,
            total,
          },
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[ListDatabases] Error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";

      return c.json(
        { error: `Failed to list databases: ${errorMessage}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
