import { db } from "@/database/db";
import { database_backup } from "@/database/schema";
import { createRouter } from "@/lib/create-app";
import { getErrorMessage, verifyDatabaseAccess } from "@/lib/database-helpers";
import { createRoute, z } from "@hono/zod-openapi";
import {
  DatabaseBackupListResponseSchema,
  DatabaseIdParamSchema,
} from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { desc, eq } from "drizzle-orm";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Backups", "Workspace"],
    summary: "List database backups",
    request: {
      params: DatabaseIdParamSchema,
      query: z.object({
        limit: z
          .string()
          .optional()
          .default("0")
          .transform(Number)
          .pipe(z.number().int().nonnegative().max(100)),
        offset: z
          .string()
          .optional()
          .default("0")
          .transform(Number)
          .pipe(z.number().int().nonnegative()),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseBackupListResponseSchema.extend({
          pagination: z.object({
            limit: z.number(),
            offset: z.number(),
            total: z.number(),
          }),
        }),
        "List of backups",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { databaseId, workspaceId } = c.req.valid("param");
    const { limit, offset } = c.req.valid("query");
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

      const allBackups = await db
        .select()
        .from(database_backup)
        .where(eq(database_backup.database_id, databaseId))
        .orderBy(desc(database_backup.created_at));

      const total = allBackups.length;
      const backups =
        limit === 0 ? allBackups : allBackups.slice(offset, offset + limit);

      return c.json(
        {
          backups,
          pagination: {
            limit,
            offset,
            total,
          },
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[ListBackups] Error:", error);
      return c.json(
        { error: `Failed to list backups: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
