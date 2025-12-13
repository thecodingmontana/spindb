import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import {
  BackupDeleteResponseSchema,
  DatabaseAndBackupIdParamSchema,
} from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { getErrorMessage, verifyDatabaseAccess } from "@/lib/database-helpers";
import { database_backup } from "@/database/schema";
import { eq } from "drizzle-orm";
import * as fs from "fs/promises";

const router = createRouter();

router.openapi(
  createRoute({
    method: "delete",
    path: "",
    tags: ["Databases", "Backups", "Workspace"],
    summary: "Delete a backup",
    request: {
      params: DatabaseAndBackupIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        BackupDeleteResponseSchema,
        "Backup deleted",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        errorResponseSchema,
        "Backup not found",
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

      // Delete file (ignore errors if file doesn't exist)
      try {
        await fs.unlink(backup.file_path);
      } catch {
        // File might not exist, continue with database deletion
      }

      // Delete record
      await db.delete(database_backup).where(eq(database_backup.id, backupId));

      return c.json(
        { message: "Backup deleted successfully" },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[DeleteBackup] Error:", error);

      return c.json(
        { error: `Failed to delete backup: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
