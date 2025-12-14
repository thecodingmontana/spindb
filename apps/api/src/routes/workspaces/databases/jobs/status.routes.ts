/* eslint-disable @typescript-eslint/no-explicit-any */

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
import { JOB_STATUS } from "@/database/schema";

const router = createRouter();

// Response type interfaces
interface DatabaseLog {
  id: string;
  message: string;
  level: string;
  timestamp: string;
}

interface JobStatusResponse {
  jobId: string;
  databaseId: string | null;
  type: string;
  status: string;
  progress?: number;
  result?: unknown;
  error?: string | null;
  startedAt: string | null;
  completedAt: string | null;
  logs: DatabaseLog[];
  metadata?: Record<string, any>;
}

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Jobs", "Workspace"],
    summary: "Get job status and logs",
    request: {
      params: z.object({
        jobId: z.string().min(16, "Job ID is required"),
        workspaceId: z.string().min(16, "Workspace ID is required"),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          jobId: z.string(),
          databaseId: z.string().nullable(),
          type: z.string(),
          status: z.string(),
          progress: z.number().optional(),
          result: z.any().optional(),
          error: z.string().optional().nullable(),
          startedAt: z.string().nullable(),
          completedAt: z.string().nullable(),
          logs: z.array(
            z.object({
              id: z.string(),
              message: z.string(),
              level: z.string(),
              timestamp: z.string(),
            }),
          ),
          metadata: z.record(z.string(), z.any()).optional(),
        }),
        "Job status with logs",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        z.object({ error: z.string() }),
        "Not authorized to access this job",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        z.object({ error: z.string() }),
        "Job not found",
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
      // Fetch job record
      const jobRecord = await db.query.job.findFirst({
        where: and(
          eq(tables.job.id, jobId),
          eq(tables.job.workspace_id, workspaceId),
        ),
      });

      if (!jobRecord) {
        return c.json(
          { error: "Job not found or not authorized" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Initialize response data with job record
      let jobStatus = jobRecord.status;
      let progress = 0;
      let error: string | null = jobRecord.error_message ?? null;
      let result: unknown = jobRecord.result ?? undefined;
      const logs: DatabaseLog[] = [];

      // If job is associated with a database, fetch database logs
      if (jobRecord.database_id) {
        const dbLogs = await db
          .select({
            id: tables.database_logs.id,
            message: tables.database_logs.message,
            level: tables.database_logs.level,
            timestamp: tables.database_logs.created_at,
          })
          .from(tables.database_logs)
          .where(eq(tables.database_logs.database_id, jobRecord.database_id))
          .orderBy(tables.database_logs.created_at);

        logs.push(
          ...dbLogs.map((log) => ({
            id: log.id,
            message: log.message,
            level: log.level,
            timestamp: log.timestamp?.toISOString() || new Date().toISOString(),
          })),
        );
      }

      // Try to get additional real-time info from BullMQ if job is still in queue
      const queueJobId = jobRecord.metadata?.queueJobId;
      if (
        queueJobId &&
        [JOB_STATUS.PENDING, JOB_STATUS.RUNNING].includes(jobStatus)
      ) {
        try {
          const queueJob = await databaseQueue.getJob(queueJobId);

          if (queueJob) {
            const state = await queueJob.getState();

            // Get real-time progress
            progress =
              typeof queueJob.progress === "number" ? queueJob.progress : 0;

            // Map BullMQ state to our job status (properly typed)
            type BullMQState =
              | "waiting"
              | "active"
              | "completed"
              | "failed"
              | "delayed"
              | "paused";
            const stateToStatus: Record<
              BullMQState,
              (typeof JOB_STATUS)[keyof typeof JOB_STATUS]
            > = {
              waiting: JOB_STATUS.PENDING,
              active: JOB_STATUS.RUNNING,
              completed: JOB_STATUS.COMPLETED,
              failed: JOB_STATUS.FAILED,
              delayed: JOB_STATUS.PENDING,
              paused: JOB_STATUS.PENDING,
            };

            // Update status from queue if different
            const mappedStatus = stateToStatus[state as BullMQState];
            if (mappedStatus && mappedStatus !== jobStatus) {
              jobStatus = mappedStatus;

              // Update job record if status changed (async, don't wait)
              db.update(tables.job)
                .set({ status: mappedStatus })
                .where(eq(tables.job.id, jobId))
                .catch((err) =>
                  console.error("Failed to update job status:", err),
                );
            }

            // Get result if completed
            if (state === "completed" && !result) {
              result = getReturnValue(queueJob);
            }

            // Get error if failed
            if (state === "failed" && !error) {
              const failedReason = getFailedReason(queueJob);
              error = failedReason ?? null;
            }

            // Optionally add BullMQ logs that aren't in database yet
            const bullmqLogs = await getLogsSafely(queueJob);
            if (bullmqLogs.length > 0) {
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
            // Queue job not found but job record exists
            // This is normal for completed/failed jobs that have been cleaned up
            if (
              jobStatus === JOB_STATUS.RUNNING ||
              jobStatus === JOB_STATUS.PENDING
            ) {
              // If job was supposed to be running, mark as failed
              jobStatus = JOB_STATUS.FAILED;
              error = "Job not found in queue (may have been terminated)";

              // Update job record
              await db
                .update(tables.job)
                .set({
                  status: JOB_STATUS.FAILED,
                  error_message: error,
                  completed_at: new Date(),
                })
                .where(eq(tables.job.id, jobId));
            }
          }
        } catch (queueError) {
          console.error(`Error fetching BullMQ job ${queueJobId}:`, queueError);
          // Continue with database status if BullMQ query fails
        }
      }

      // Calculate progress for completed/failed jobs
      if (jobStatus === JOB_STATUS.COMPLETED) {
        progress = 100;
      } else if (jobStatus === JOB_STATUS.FAILED) {
        // Keep the last known progress
        progress = 0;
      }

      // Build response
      const response: JobStatusResponse = {
        jobId: jobRecord.id,
        databaseId: jobRecord.database_id,
        type: jobRecord.type,
        status: jobStatus,
        startedAt: jobRecord.started_at?.toISOString() ?? null,
        completedAt: jobRecord.completed_at?.toISOString() ?? null,
        logs,
      };

      // Add progress for active jobs
      if ([JOB_STATUS.PENDING, JOB_STATUS.RUNNING].includes(jobStatus)) {
        response.progress = progress;
      }

      // Add result for completed jobs
      if (jobStatus === JOB_STATUS.COMPLETED) {
        response.progress = 100;
        if (result) {
          response.result = result;
        }
      }

      // Add error for failed jobs
      if (jobStatus === JOB_STATUS.FAILED) {
        response.error = error;
      }

      // Add metadata
      if (jobRecord.metadata) {
        response.metadata = jobRecord.metadata as Record<string, any>;
      }

      return c.json(response, HttpStatusCodes.OK);
    } catch (err) {
      console.error(
        `Error fetching job status for job: ${jobId}:`,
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
