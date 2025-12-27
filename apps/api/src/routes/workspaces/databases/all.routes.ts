/* eslint-disable @typescript-eslint/no-explicit-any */
import { createRoute, z } from "@hono/zod-openapi";
import { DatabaseListWithMetricsResponseSchema } from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { WorkspaceIdParamSchema } from "@repo/shared/zod-schema/workspaces";
import Dockerode from "dockerode";
import { and, desc, eq } from "drizzle-orm";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import {
  DATABASE_STATUS,
  database,
  workspace_members,
} from "@/database/schema";
import { createRouter } from "@/lib/create-app";

const router = createRouter();
const docker = new Dockerode();

// Helper function to get container stats
async function getContainerStats(containerId: string) {
  try {
    const container = docker.getContainer(containerId);

    // Check if container exists and is running
    const containerInfo = await container.inspect();

    // Return status even if not running
    const containerStatus = containerInfo.State.Status;

    if (!containerInfo.State.Running) {
      return {
        pid: containerInfo.State.Pid || 0,
        uptime: 0,
        cpu: 0,
        memory: {
          usage: 0,
          limit: 0,
          percent: 0,
        },
        connections: 0,
        status: containerStatus,
      };
    }

    // Get container stats (single read, no stream)
    const stats = await container.stats({ stream: false });

    // Calculate CPU usage percentage with safety checks
    let cpuPercent = 0;

    const cpuDelta =
      (stats.cpu_stats?.cpu_usage?.total_usage || 0) -
      (stats.precpu_stats?.cpu_usage?.total_usage || 0);
    const systemDelta =
      (stats.cpu_stats?.system_cpu_usage || 0) -
      (stats.precpu_stats?.system_cpu_usage || 0);
    const cpuCount = stats.cpu_stats?.online_cpus || 1;

    // Only calculate if we have valid deltas
    if (systemDelta > 0 && cpuDelta >= 0) {
      cpuPercent = (cpuDelta / systemDelta) * cpuCount * 100;
    }

    // Calculate memory usage with safety checks
    const memoryUsage = stats.memory_stats?.usage || 0;
    const memoryLimit = stats.memory_stats?.limit || 0;
    const memoryPercent =
      memoryLimit > 0 ? (memoryUsage / memoryLimit) * 100 : 0;

    // Get network connections (approximate)
    const connections = stats.networks ? Object.keys(stats.networks).length : 0;

    // Calculate uptime
    const startedAt = new Date(containerInfo.State.StartedAt);
    const uptime = Math.floor((Date.now() - startedAt.getTime()) / 1000);

    return {
      pid: containerInfo.State.Pid || 0,
      uptime,
      cpu: parseFloat(cpuPercent.toFixed(2)),
      memory: {
        usage: memoryUsage,
        limit: memoryLimit,
        percent: parseFloat(memoryPercent.toFixed(2)),
      },
      connections,
      status: containerStatus,
    };
  } catch (error) {
    console.error(`Error getting stats for container ${containerId}:`, error);
    return null;
  }
}

// Helper function to sync database status with actual container state
async function syncDatabaseStatus(
  dbRecord: any,
  containerStatus: string | null,
) {
  // Map Docker container status to our database status
  let newStatus = dbRecord.status;

  if (containerStatus) {
    switch (containerStatus) {
      case "running":
        newStatus = DATABASE_STATUS.RUNNING;
        break;
      case "restarting":
      case "paused":
      case "exited":
      case "dead":
        newStatus = DATABASE_STATUS.STOPPED;
        break;
      case "created":
        // Map created to CREATING since you don't have STARTING
        newStatus = DATABASE_STATUS.CREATING;
        break;
      case "removing":
        newStatus = DATABASE_STATUS.STOPPED;
        break;
    }

    // Update database status if it differs from container status
    if (newStatus !== dbRecord.status) {
      await db
        .update(database)
        .set({ status: newStatus, updated_at: new Date() })
        .where(eq(database.id, dbRecord.id));
    }
  }

  return newStatus;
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

      // Fetch real-time container stats for all databases with container IDs
      const databasesWithMetrics = await Promise.all(
        paginatedDatabases.map(async (dbRecord) => {
          let containerMetrics = null;
          let syncedStatus = dbRecord.status;

          if (dbRecord.container_id) {
            containerMetrics = await getContainerStats(dbRecord.container_id);

            // Sync database status with actual container status
            if (containerMetrics) {
              syncedStatus = await syncDatabaseStatus(
                dbRecord,
                containerMetrics.status,
              );
            }
          }

          return {
            ...dbRecord,
            status: syncedStatus, // Use the synced status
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
