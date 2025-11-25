import { createRouter } from "@/lib/create-app";
import { CreateDatabaseBodySchema } from "@/types";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import { databaseQueue } from "@/lib/queue";

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases"],
    summary: "Create a new database container",
    request: {
      body: jsonContentRequired(
        CreateDatabaseBodySchema,
        "Database creation parameters",
      ),
    },
    responses: {
      [HttpStatusCodes.ACCEPTED]: jsonContent(
        z.object({
          jobId: z.string(),
          status: z.string(),
          message: z.string(),
          statusUrl: z.string(),
        }),
        "Database creation started",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        z.object({ error: z.string() }),
        "Invalid database type or parameters",
      ),
    },
  }),
  async (c) => {
    const body = c.req.valid("json");

    // Add job to queue
    const job = await databaseQueue.add("create-database", body, {
      jobId: `db-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    });

    return c.json(
      {
        jobId: job.id!,
        status: "pending",
        message: "Database creation started",
        statusUrl: `/api/databases/status/${job.id}`,
      },
      HttpStatusCodes.ACCEPTED,
    );
  },
);

export default router;
