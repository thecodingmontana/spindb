// src/routes/databases/status/[databaseId].ts
import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { databaseQueue } from "@/lib/queue";
import { db, tables } from "@/database/db";
import { eq, and } from "drizzle-orm";
import {
  getLogsSafely,
  getReturnValue,
  getFailedReason,
} from "@/lib/job-utils";
import { DATABASE_STATUS } from "@/database/schema";

const router = createRouter();

// Response type interfaces
interface DatabaseLog {
  id: string;
  message: string;
  level: string;
  timestamp: string;
}

interface DatabaseStatusResponse {
  databaseId: string;
  jobId: string | null;
  status: string;
  progress?: number;
  result?: unknown;
  error?: string | null;
  logs: DatabaseLog[];
}

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Workspace", "Jobs"],
    summary: "Get database status and creation logs",
    request: {
      params: z.object({
        jobId: z.string().min(16, "Job ID is required"),
        workspaceId: z.string().min(16, "Workspace ID is required"),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          databaseId: z.string(),
          jobId: z.string().optional().nullable(),
          status: z.string(),
          progress: z.number().optional(),
          result: z.any().optional(),
          error: z.string().optional().nullable(),
          logs: z.array(
            z.object({
              id: z.string(),
              message: z.string(),
              level: z.string(),
              timestamp: z.string(),
            }),
          ),
        }),
        "Database status with logs",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        z.object({ error: z.string() }),
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        z.object({ error: z.string() }),
        "Database not found",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        z.object({ error: z.string() }),
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { jobId, workspaceId } = c.req.valid("param");

    try {
      // Fetch database record
      const [dbRecord] = await db
        .select()
        .from(tables.database)
        .where(
          and(
            eq(tables.database.job_id, jobId),
            eq(tables.database.workspace_id, workspaceId),
          ),
        );

      if (!dbRecord) {
        return c.json(
          { error: "Database not found or not authorized" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Fetch logs from database (always available)
      const dbLogs = await db
        .select({
          id: tables.database_logs.id,
          message: tables.database_logs.message,
          level: tables.database_logs.level,
          timestamp: tables.database_logs.created_at,
        })
        .from(tables.database_logs)
        .where(eq(tables.database_logs.database_id, dbRecord.id))
        .orderBy(tables.database_logs.created_at);

      // Format logs for response
      const logs: DatabaseLog[] = dbLogs.map((log) => ({
        id: log.id,
        message: log.message,
        level: log.level,
        timestamp: log.timestamp?.toISOString() || new Date().toISOString(),
      }));

      // Initialize response data with database status
      let jobStatus: string = dbRecord.status;
      let progress = 0;
      let error: string | null = null;
      let result: unknown = undefined;

      // If there's a job_id, try to get additional info from BullMQ
      if (dbRecord.job_id) {
        try {
          const job = await databaseQueue.getJob(dbRecord.job_id);

          if (job) {
            const state = await job.getState();

            // Map BullMQ states to our status, fallback to database status
            const validStates = Object.values(DATABASE_STATUS) as string[];
            jobStatus = validStates.includes(state) ? state : dbRecord.status;

            progress = typeof job.progress === "number" ? job.progress : 0;

            if (state === "completed") {
              result = getReturnValue(job);
            }

            if (state === "failed") {
              const failedReason = getFailedReason(job);
              error = failedReason ?? null;
            }

            // Optionally merge BullMQ logs (if they contain additional info)
            const bullmqLogs = await getLogsSafely(job);
            if (bullmqLogs.length > 0) {
              // Add BullMQ logs that aren't already in database logs
              const dbLogMessages = new Set(logs.map((l) => l.message));
              bullmqLogs.forEach((bullmqLog, index) => {
                if (!dbLogMessages.has(bullmqLog)) {
                  logs.push({
                    id: `bullmq-${index}`,
                    message: bullmqLog,
                    level: "info",
                    timestamp: new Date().toISOString(),
                  });
                }
              });
            }
          } else {
            // Job not found in BullMQ but database exists
            if (logs.length === 0) {
              logs.push({
                id: "system-1",
                message: "Job not found in queue (may have been cleaned up)",
                level: "warning",
                timestamp: new Date().toISOString(),
              });
            }
          }
        } catch (jobError) {
          console.error(
            `Error fetching BullMQ job ${dbRecord.job_id}:`,
            jobError,
          );
          // Continue with database status if BullMQ query fails
        }
      }

      // Build response based on status
      const response: DatabaseStatusResponse = {
        databaseId: dbRecord.id,
        jobId: dbRecord.job_id ?? null,
        status: jobStatus,
        logs,
      };

      // Add progress for active jobs
      if (
        ["waiting", "active", "delayed", "paused", "creating"].includes(
          jobStatus,
        )
      ) {
        response.progress = progress;
      }

      // Add result for completed jobs
      if (jobStatus === "completed" || jobStatus === DATABASE_STATUS.RUNNING) {
        response.progress = 100;
        if (result) {
          response.result = result;
        }
      }

      // Add error for failed jobs
      if (jobStatus === "failed" || jobStatus === DATABASE_STATUS.FAILED) {
        response.error = error;
      }

      return c.json(response, HttpStatusCodes.OK);
    } catch (err) {
      console.error(
        `Error fetching database status for job: ${jobId}:`,
        (err as Error).message ?? err,
      );
      return c.json(
        { error: "Internal server error" },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
