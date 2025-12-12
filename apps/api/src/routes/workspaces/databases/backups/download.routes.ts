import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import * as fs from "fs/promises";
import { DatabaseAndBackupIdParamSchema } from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { getErrorMessage, verifyDatabaseAccess } from "@/lib/database-helpers";
import { db } from "@/database/db";
import { database_backup, DATABASE_BACKUP_STATUS } from "@/database/schema";
import { eq } from "drizzle-orm";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases", "Backups", "Workspace"],
    summary: "Download a backup file",
    request: {
      params: DatabaseAndBackupIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: {
        description: "Backup file",
        content: {
          "application/octet-stream": {
            schema: {
              type: "string",
              format: "binary",
            },
          },
        },
      },
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        errorResponseSchema,
        "Backup not found",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Backup not completed yet",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { databaseId, backupId, workspaceId } = c.req.valid("param");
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

      const backup = await db.query.database_backup.findFirst({
        where: eq(database_backup.id, backupId),
      });

      if (!backup || backup.database_id !== databaseId) {
        return c.json({ error: "Backup not found" }, HttpStatusCodes.NOT_FOUND);
      }

      if (backup.status !== DATABASE_BACKUP_STATUS.COMPLETED) {
        return c.json(
          { error: "Backup not completed yet" },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      const fileBuffer = await fs.readFile(backup.file_path);

      return c.body(fileBuffer, 200, {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${backup.name}"`,
      });
    } catch (error) {
      console.error("[DownloadBackup] Error:", error);

      return c.json(
        { error: `Failed to download backup: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
