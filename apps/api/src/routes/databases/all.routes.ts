// src/routes/databases/all.routes.ts
import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import { database, workspace_members } from "@/database/schema";
import { eq, and, desc } from "drizzle-orm";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { DatabaseListResponseSchema } from "@repo/shared/zod-schema/databases";
import { WorkspaceIdParamSchema } from "@repo/shared/zod-schema/workspaces";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "/{workspace_id}/all",
    tags: ["Databases"],
    summary: "List all databases in workspace",
    request: {
      params: WorkspaceIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseListResponseSchema,
        "List of databases in the workspace",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this workspace",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { workspace_id } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      // Verify user has access to workspace
      const membership = await db.query.workspace_members.findFirst({
        where: and(
          eq(workspace_members.workspace_id, workspace_id),
          eq(workspace_members.user_id, userId!),
        ),
      });

      if (!membership) {
        return c.json(
          { error: "Not authorized to access this workspace" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Get all databases in the workspace
      const databases = await db
        .select()
        .from(database)
        .where(eq(database.workspace_id, workspace_id))
        .orderBy(desc(database.created_at));

      return c.json(
        {
          databases,
          message: "Successfully retrieved all workspace databases",
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[ListDatabases] Error:", error);

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";

      return c.json(
        { error: `Failed to list databases: ${errorMessage}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
