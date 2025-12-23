// src/routes/jobs/delete.routes.ts

import { createRoute, z } from "@hono/zod-openapi";
import { and, eq } from "drizzle-orm";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db, tables } from "@/database/db";
import { JOB_STATUS } from "@/database/schema";
import { createRouter } from "@/lib/create-app";
import { databaseQueue } from "@/lib/queue";

const router = createRouter();

router.openapi(
  createRoute({
    method: "delete",
    path: "",
    tags: ["Jobs", "Workspace"],
    summary: "Delete a job",
    description:
      "Delete a job record. If the job is still running in the queue, it will be cancelled first.",
    request: {
      params: z.object({
        jobId: z.string().min(16, "Job ID is required"),
        workspaceId: z.string().min(16, "Workspace ID is required"),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          message: z.string(),
          jobId: z.string(),
          cancelled: z.boolean(),
        }),
        "Job deleted successfully",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        z.object({ error: z.string() }),
        "Not authorized to delete this job",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        z.object({ error: z.string() }),
        "Job not found",
      ),
      [HttpStatusCodes.CONFLICT]: jsonContent(
        z.object({ error: z.string() }),
        "Cannot delete a running job without cancelling it first",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        z.object({ error: z.string() }),
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { jobId, workspaceId } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      // Verify user has access to workspace and fetch job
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

      // Fetch the job
      const jobRecord = await db.query.job.findFirst({
        where: and(
          eq(tables.job.id, jobId),
          eq(tables.job.workspace_id, workspaceId),
        ),
      });

      if (!jobRecord) {
        return c.json({ error: "Job not found" }, HttpStatusCodes.NOT_FOUND);
      }

      let cancelled = false;

      // If job is pending or running, try to cancel it from the queue
      if ([JOB_STATUS.PENDING, JOB_STATUS.RUNNING].includes(jobRecord.status)) {
        const queueJobId = jobRecord.metadata?.queueJobId;

        if (queueJobId) {
          try {
            const queueJob = await databaseQueue.getJob(queueJobId);

            if (queueJob) {
              const state = await queueJob.getState();

              // Only cancel if job is still active in queue
              if (["waiting", "active", "delayed", "paused"].includes(state)) {
                await queueJob.remove();
                cancelled = true;
                console.log(`[DeleteJob] Cancelled queue job ${queueJobId}`);
              }
            }
          } catch (queueError) {
            console.error(
              `[DeleteJob] Error cancelling queue job ${queueJobId}:`,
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
          .where(eq(tables.job.id, jobId));
      }

      // Delete the job record
      await db.delete(tables.job).where(eq(tables.job.id, jobId));

      return c.json(
        {
          message: "Job deleted successfully",
          jobId,
          cancelled,
        },
        HttpStatusCodes.OK,
      );
    } catch (err) {
      console.error(
        `Error deleting job ${jobId}:`,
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
