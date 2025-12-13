import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import { exec } from "child_process";
import { promisify } from "util";
import {
  BackupRestoreResponseSchema,
  DatabaseAndBackupIdParamSchema,
} from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { getErrorMessage, verifyDatabaseAccess } from "@/lib/database-helpers";
import {
  database_backup,
  DATABASE_BACKUP_STATUS,
  DATABASE_STATUS,
} from "@/database/schema";
import { eq } from "drizzle-orm";

const execAsync = promisify(exec);

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases", "Backups", "Workspace"],
    summary: "Restore a database from backup",
    request: {
      params: DatabaseAndBackupIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        BackupRestoreResponseSchema,
        "Restore completed",
      ),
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
        "Database must be running or backup not completed",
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

      if (
        !dbRecord.container_id ||
        dbRecord.status !== DATABASE_STATUS.RUNNING
      ) {
        return c.json(
          { error: "Database must be running to restore backup" },
          HttpStatusCodes.BAD_REQUEST,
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
          { error: "Backup not completed" },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Perform restore
      let command = "";

      switch (dbRecord.type) {
        case "mysql":
          command = `docker exec -i ${dbRecord.container_id} mysql -u${dbRecord.user} -p${dbRecord.password} ${dbRecord.database_name || ""} < ${backup.file_path}`;
          break;

        case "postgres":
          command = `docker exec -i ${dbRecord.container_id} psql -U ${dbRecord.user} ${dbRecord.database_name || "postgres"} < ${backup.file_path}`;
          break;

        case "mongodb":
          command = `docker cp ${backup.file_path} ${dbRecord.container_id}:/backup && docker exec ${dbRecord.container_id} mongorestore --username=${dbRecord.user} --password=${dbRecord.password} --authenticationDatabase=admin /backup`;
          break;

        case "redis":
          command = `docker cp ${backup.file_path} ${dbRecord.container_id}:/data/dump.rdb && docker restart ${dbRecord.container_id}`;
          break;

        default:
          return c.json(
            { error: "Unsupported database type for restore" },
            HttpStatusCodes.BAD_REQUEST,
          );
      }

      await execAsync(command);

      return c.json(
        { message: "Backup restored successfully" },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("[RestoreBackup] Error:", error);

      return c.json(
        { error: `Failed to restore backup: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
