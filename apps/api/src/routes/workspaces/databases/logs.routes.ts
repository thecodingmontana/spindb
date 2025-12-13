// src/routes/databases/logs.routes.ts
import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import {
  docker,
  verifyDatabaseAccess,
  isDockerNotFoundError,
  getErrorMessage,
} from "@/lib/database-helpers";
import {
  DatabaseIdParamSchema,
  DatabaseLogsQuerySchema,
  DatabaseLogsResponseSchema,
} from "@repo/shared/zod-schema/databases";

const router = createRouter();

// Get database container logs
router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Monitoring", "Workspace"],
    summary: "Get database container logs",
    request: {
      params: DatabaseIdParamSchema,
      query: DatabaseLogsQuerySchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseLogsResponseSchema,
        "Database logs",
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
    const { tail, timestamps } = c.req.valid("query");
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
      const logs = await container.logs({
        stdout: true,
        stderr: true,
        tail: parseInt(tail, 10),
        timestamps: timestamps === "true",
      });

      return c.json(
        {
          logs: logs.toString("utf-8"),
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[DatabaseLogs] Error:", error);

      if (isDockerNotFoundError(error)) {
        return c.json(
          { error: "Container not found" },
          HttpStatusCodes.NOT_FOUND,
        );
      }

      return c.json(
        { error: `Failed to get logs: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
