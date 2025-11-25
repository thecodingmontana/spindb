import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { databaseQueue } from "@/lib/queue";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases"],
    summary: "Get database creation status",
    request: {
      params: z.object({
        jobId: z.string(),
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
        }),
        "Job status",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        z.object({ error: z.string() }),
        "Job not found",
      ),
    },
  }),
  async (c) => {
    const { jobId } = c.req.valid("param");

    const job = await databaseQueue.getJob(jobId);

    if (!job) {
      return c.json({ error: "Job not found" }, HttpStatusCodes.NOT_FOUND);
    }

    const state = await job.getState();
    const progress = job.progress;

    if (state === "completed") {
      return c.json(
        {
          jobId,
          status: "completed",
          progress: 100,
          result: job.returnvalue,
        },
        HttpStatusCodes.OK,
      );
    }

    if (state === "failed") {
      return c.json(
        {
          jobId,
          status: "failed",
          error: job.failedReason,
        },
        HttpStatusCodes.OK,
      );
    }

    return c.json(
      {
        jobId,
        status: state,
        progress: typeof progress === "number" ? progress : 0,
      },
      HttpStatusCodes.OK,
    );
  },
);

export default router;
