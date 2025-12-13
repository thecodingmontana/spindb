// src/routes/databases/metrics.routes.ts
import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import { database } from "@/database/schema";
import { eq } from "drizzle-orm";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import {
  docker,
  verifyDatabaseAccess,
  isDockerNotFoundError,
  getErrorMessage,
} from "@/lib/database-helpers";
import {
  DatabaseIdParamSchema,
  DatabaseMetricsResponseSchema,
} from "@repo/shared/zod-schema/databases";

const router = createRouter();

// Get database metrics
router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Monitoring", "Workspace"],
    summary: "Get database container metrics",
    request: {
      params: DatabaseIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseMetricsResponseSchema,
        "Database metrics",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Container not ready",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        errorResponseSchema,
        "Database or container not found",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { databaseId, workspaceId } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      const dbRecord = await verifyDatabaseAccess(
        workspaceId,
        databaseId,
        userId!,
      );

      if (!dbRecord) {
        return c.json(
          { error: "Database not found or not authorized" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      if (!dbRecord.container_id) {
        return c.json(
          { error: "Container not yet created for this database" },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      const container = docker.getContainer(dbRecord.container_id);
      const stats = await container.stats({ stream: false });

      // Calculate CPU usage
      const cpuDelta =
        stats.cpu_stats.cpu_usage.total_usage -
        stats.precpu_stats.cpu_usage.total_usage;
      const systemDelta =
        stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage;
      const cpuPercent =
        systemDelta > 0
          ? (cpuDelta / systemDelta) * (stats.cpu_stats.online_cpus || 1) * 100
          : 0;

      // Calculate memory usage
      const memoryUsage = stats.memory_stats.usage || 0;
      const memoryLimit = stats.memory_stats.limit || 1;
      const memoryPercent = (memoryUsage / memoryLimit) * 100;

      // Network stats
      const networks = stats.networks || {};
      let networkRx = 0;
      let networkTx = 0;
      Object.values(networks).forEach((net: unknown) => {
        const network = net as { rx_bytes?: number; tx_bytes?: number };
        networkRx += network.rx_bytes || 0;
        networkTx += network.tx_bytes || 0;
      });

      // Block I/O
      const blockIO = stats.blkio_stats?.io_service_bytes_recursive || [];
      let blockRead = 0;
      let blockWrite = 0;
      blockIO.forEach((io: unknown) => {
        const blockStat = io as { op?: string; value?: number };
        if (blockStat.op === "Read") blockRead += blockStat.value || 0;
        if (blockStat.op === "Write") blockWrite += blockStat.value || 0;
      });

      const metrics = {
        cpu_usage: Number(cpuPercent.toFixed(2)),
        memory_usage: memoryUsage,
        memory_limit: memoryLimit,
        memory_percent: Number(memoryPercent.toFixed(2)),
        network_rx: networkRx,
        network_tx: networkTx,
        block_read: blockRead,
        block_write: blockWrite,
      };

      // Update database record with latest metrics
      await db
        .update(database)
        .set({ metrics })
        .where(eq(database.id, databaseId));

      return c.json(
        {
          metrics,
          status: dbRecord.status,
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[DatabaseMetrics] Error:", error);

      if (isDockerNotFoundError(error)) {
        return c.json(
          { error: "Container not found" },
          HttpStatusCodes.NOT_FOUND,
        );
      }

      return c.json(
        { error: `Failed to get metrics: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
