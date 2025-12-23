// src/routes/jobs/bulk-delete.routes.ts

import { createRoute, z } from "@hono/zod-openapi";
import { and, eq, inArray } from "drizzle-orm";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db, tables } from "@/database/db";
import { JOB_STATUS } from "@/database/schema";
import { createRouter } from "@/lib/create-app";
import { databaseQueue } from "@/lib/queue";
import {
  JobBulkRemoveBodySchema,
  JobBulkRemoveResponseSchema,
} from "@repo/shared/zod-schema/jobs";

const router = createRouter();

router.openapi(
  createRoute({
    method: "delete",
    path: "",
    tags: ["Jobs", "Workspace"],
    summary: "Bulk delete jobs",
    description:
      "Delete multiple job records at once. Running jobs will be cancelled first before deletion.",
    request: {
      params: z.object({
        workspaceId: z.string().min(16, "Workspace ID is required"),
      }),
      body: jsonContent(JobBulkRemoveBodySchema, "Array of job IDs to delete"),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        JobBulkRemoveResponseSchema,
        "Jobs deleted successfully",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        z.object({ error: z.string() }),
        "Invalid request body",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        z.object({ error: z.string() }),
        "Not authorized to delete jobs in this workspace",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        z.object({ error: z.string() }),
        "No jobs found in this workspace",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        z.object({ error: z.string() }),
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { workspaceId } = c.req.valid("param");
    const { jobIds } = c.req.valid("json");
    const userId = c.get("user")?.id;

    try {
      // Verify user has access to workspace
      const membership = await db.query.workspace_members.findFirst({
        where: and(
          eq(tables.workspace_members.workspace_id, workspaceId),
          eq(tables.workspace_members.user_id, userId!),
        ),
      });

      if (!membership) {
        return c.json(
          { error: "Not authorized to access this workspace" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Fetch all jobs that belong to this workspace
      const jobRecords = await db.query.job.findMany({
        where: and(
          inArray(tables.job.id, jobIds),
          eq(tables.job.workspace_id, workspaceId),
        ),
      });

      if (jobRecords.length === 0) {
        return c.json(
          { error: "No jobs found in this workspace" },
          HttpStatusCodes.NOT_FOUND,
        );
      }

      let cancelledCount = 0;
      const failed: Array<{ jobId: string; error: string }> = [];
      const jobsToDelete: string[] = [];

      // Process each job
      for (const jobRecord of jobRecords) {
        try {
          // If job is pending or running, try to cancel it from the queue
          if (
            [JOB_STATUS.PENDING, JOB_STATUS.RUNNING].includes(jobRecord.status)
          ) {
            const queueJobId = jobRecord.metadata?.queueJobId;

            if (queueJobId) {
              try {
                const queueJob = await databaseQueue.getJob(queueJobId);

                if (queueJob) {
                  const state = await queueJob.getState();

                  // Only cancel if job is still active in queue
                  if (
                    ["waiting", "active", "delayed", "paused"].includes(state)
                  ) {
                    await queueJob.remove();
                    cancelledCount++;
                    console.log(
                      `[BulkDeleteJobs] Cancelled queue job ${queueJobId}`,
                    );
                  }
                }
              } catch (queueError) {
                console.error(
                  `[BulkDeleteJobs] Error cancelling queue job ${queueJobId}:`,
                  queueError,
                );
                // Continue with deletion even if queue cancellation fails
              }
            }

            // Update job status to cancelled before deletion
            await db
              .update(tables.job)
              .set({
                status: JOB_STATUS.CANCELLED,
                completed_at: new Date(),
              })
              .where(eq(tables.job.id, jobRecord.id));
          }

          jobsToDelete.push(jobRecord.id);
        } catch (err) {
          console.error(
            `[BulkDeleteJobs] Error processing job ${jobRecord.id}:`,
            err,
          );
          failed.push({
            jobId: jobRecord.id,
            error: (err as Error).message || "Unknown error",
          });
        }
      }

      // Bulk delete all jobs
      if (jobsToDelete.length > 0) {
        await db.delete(tables.job).where(inArray(tables.job.id, jobsToDelete));
      }

      // Check for jobs that were requested but not found
      const foundJobIds = new Set(jobRecords.map((j) => j.id));
      const notFoundJobIds = jobIds.filter((id) => !foundJobIds.has(id));

      notFoundJobIds.forEach((jobId) => {
        failed.push({
          jobId,
          error: "Job not found or not in this workspace",
        });
      });

      return c.json(
        {
          message: `Successfully deleted ${jobsToDelete.length} job(s)`,
          deleted: jobsToDelete.length,
          cancelled: cancelledCount,
          failed,
        },
        HttpStatusCodes.OK,
      );
    } catch (err) {
      console.error(
        `[BulkDeleteJobs] Error deleting jobs:`,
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
