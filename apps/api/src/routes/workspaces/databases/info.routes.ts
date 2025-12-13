// src/routes/databases/info.routes.ts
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
  DatabaseContainerInfoResponseSchema,
  DatabaseIdParamSchema,
} from "@repo/shared/zod-schema/databases";

const router = createRouter();

// Get database container info
router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Monitoring", "Workspace"],
    summary: "Get database container info",
    request: {
      params: DatabaseIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseContainerInfoResponseSchema,
        "Container info",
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
      const info = await container.inspect();

      return c.json(
        {
          container: {
            id: info.Id,
            name: info.Name,
            state: info.State,
            created: info.Created,
            image: info.Config.Image,
            ports: info.NetworkSettings.Ports,
            networks: info.NetworkSettings.Networks,
          },
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[DatabaseInfo] Error:", error);

      if (isDockerNotFoundError(error)) {
        return c.json(
          { error: "Container not found" },
          HttpStatusCodes.NOT_FOUND,
        );
      }

      return c.json(
        { error: `Failed to get container info: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
