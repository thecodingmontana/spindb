// src/routes/databases/status/[jobId].ts
import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { databaseQueue } from "@/lib/queue";
import {
  getLogsSafely,
  getReturnValue,
  getFailedReason,
} from "@/lib/job-utils";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Workspace"],
    summary: "Get database creation job status",
    request: {
      params: z.object({
        jobId: z.string(),
        workspaceId: z.string().min(16, "Workspace ID is required"),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          jobId: z.string(),
          status: z.string(),
          progress: z.number().optional(),
          result: z.any().optional(),
          error: z.string().optional(),
          logs: z.array(z.string()).optional(),
        }),
        "Job status",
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

    console.log("workspaceId", workspaceId);
    console.log("jobId", jobId);

    try {
      const job = await databaseQueue.getJob(jobId);

      if (!job) {
        return c.json({ error: "Job not found" }, HttpStatusCodes.NOT_FOUND);
      }

      // Job state & progress
      const state = await job.getState();
      const progress = job.progress;

      // Fetch logs using centralized helper
      const jobLogs = await getLogsSafely(job);

      // Return different payloads depending on state
      if (state === "completed") {
        return c.json(
          {
            jobId,
            status: "completed",
            progress: 100,
            result: getReturnValue(job),
            logs: jobLogs,
          },
          HttpStatusCodes.OK,
        );
      }

      if (state === "failed") {
        return c.json(
          {
            jobId,
            status: "failed",
            error: getFailedReason(job),
            logs: jobLogs,
          },
          HttpStatusCodes.OK,
        );
      }

      // Default / in-progress states
      return c.json(
        {
          jobId,
          status: state,
          progress: typeof progress === "number" ? progress : 0,
          logs: jobLogs,
        },
        HttpStatusCodes.OK,
      );
    } catch (err) {
      console.error(
        `Error fetching job status for ${jobId}:`,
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
