// src/routes/databases/action.routes.ts

import { createRoute } from "@hono/zod-openapi";
import {
  type DatabaseAction,
  DatabaseActionBodySchema,
  DatabaseActionResponseSchema,
  DatabaseIdParamSchema,
} from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { eq } from "drizzle-orm";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import { DATABASE_STATUS, database } from "@/database/schema";
import { createRouter } from "@/lib/create-app";
import {
  docker,
  getErrorMessage,
  isDockerNotFoundError,
  verifyDatabaseAccess,
} from "@/lib/database-helpers";

const router = createRouter();

// Map action to status
const actionToStatus: Record<DatabaseAction, DATABASE_STATUS | null> = {
  start: DATABASE_STATUS.RUNNING,
  stop: DATABASE_STATUS.STOPPED,
  restart: DATABASE_STATUS.RUNNING,
  delete: null,
};

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases", "Workspace"],
    summary:
      "Perform action on a database container (start, stop, restart, delete)",
    request: {
      params: DatabaseIdParamSchema,
      body: jsonContentRequired(
        DatabaseActionBodySchema,
        "Action to perform on the database",
      ),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseActionResponseSchema,
        "Action completed successfully",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        errorResponseSchema,
        "Database or container not found",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Container not ready or invalid action",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { databaseId, workspaceId } = c.req.valid("param");
    const { action } = c.req.valid("json");
    const userId = c.get("user")?.id;

    try {
      // Verify user has access to the database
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

      // Check if container exists
      if (!dbRecord.container_id) {
        return c.json(
          { error: "Container not yet created for this database" },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      const container = docker.getContainer(dbRecord.container_id);

      // Perform the action
      switch (action) {
        case "start": {
          await container.start();
          break;
        }

        case "stop": {
          await container.stop();
          break;
        }

        case "restart": {
          await container.restart();
          break;
        }

        case "delete": {
          // Stop container first if running (ignore errors if already stopped)
          try {
            await container.stop();
          } catch {
            // Container might already be stopped, continue
          }

          // Remove container
          await container.remove({ force: true });

          // Delete database record from DB
          await db.delete(database).where(eq(database.id, databaseId));

          return c.json(
            { message: "Database deleted successfully" },
            HttpStatusCodes.OK,
          );
        }
      }

      // Update database status for non-delete actions
      const newStatus = actionToStatus[action];
      if (newStatus) {
        await db
          .update(database)
          .set({ status: newStatus })
          .where(eq(database.id, databaseId));
      }

      return c.json(
        {
          message: `Database ${action}${action.endsWith("e") ? "d" : "ed"} successfully`,
          status: newStatus ?? undefined,
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error(`[DatabaseAction:${action}] Error:`, error);

      if (isDockerNotFoundError(error)) {
        return c.json(
          { error: "Container not found" },
          HttpStatusCodes.NOT_FOUND,
        );
      }

      return c.json(
        { error: `Failed to ${action} database: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
