// src/routes/databases/backup.routes.ts
import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import {
  database_backup,
  DATABASE_STATUS,
  DATABASE_BACKUP_STATUS,
} from "@/database/schema";
import { eq, desc } from "drizzle-orm";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs/promises";
import * as path from "path";
import { env } from "@/env";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import {
  BackupDeleteResponseSchema,
  BackupRestoreResponseSchema,
  CreateBackupBodySchema,
  CreateBackupResponseSchema,
  DatabaseAndBackupIdParamSchema,
  DatabaseBackupListResponseSchema,
  DatabaseIdParamSchema,
} from "@repo/shared/zod-schema/databases";
import { verifyDatabaseAccess, getErrorMessage } from "@/lib/database-helpers";

const execAsync = promisify(exec);
const router = createRouter();

// Backup directory
const BACKUP_DIR = env.BACKUP_DIR || "./backups";

// Perform backup asynchronously
async function performBackup(
  dbRecord: {
    container_id: string | null;
    type: string;
    user: string | null;
    password: string | null;
    database_name: string | null;
  },
  backupId: string,
  filePath: string,
) {
  let command = "";

  switch (dbRecord.type) {
    case "mysql":
      command = `docker exec ${dbRecord.container_id} mysqldump -u${dbRecord.user} -p${dbRecord.password} ${dbRecord.database_name || "--all-databases"} > ${filePath}`;
      break;

    case "postgres":
      command = `docker exec ${dbRecord.container_id} pg_dump -U ${dbRecord.user} ${dbRecord.database_name || "postgres"} > ${filePath}`;
      break;

    case "mongodb": {
      const mongoBackupDir = path.dirname(filePath);
      command = `docker exec ${dbRecord.container_id} mongodump --username=${dbRecord.user} --password=${dbRecord.password} --authenticationDatabase=admin --out=/backup && docker cp ${dbRecord.container_id}:/backup ${mongoBackupDir}`;
      break;
    }

    case "redis":
      command = `docker exec ${dbRecord.container_id} redis-cli SAVE && docker cp ${dbRecord.container_id}:/data/dump.rdb ${filePath}`;
      break;

    default:
      throw new Error("Unsupported database type for backup");
  }

  await execAsync(command);

  // Get file size
  const stats = await fs.stat(filePath);

  // Update backup record
  await db
    .update(database_backup)
    .set({
      status: DATABASE_BACKUP_STATUS.COMPLETED,
      file_size: stats.size,
    })
    .where(eq(database_backup.id, backupId));
}

// Create backup
router.openapi(
  createRoute({
    method: "post",
    path: "/{database_id}/backups",
    tags: ["Databases", "Backups"],
    summary: "Create a database backup",
    request: {
      params: DatabaseIdParamSchema,
      body: jsonContentRequired(CreateBackupBodySchema, "Backup parameters"),
    },
    responses: {
      [HttpStatusCodes.ACCEPTED]: jsonContent(
        CreateBackupResponseSchema,
        "Backup started",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to access this database",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Database must be running to create backup",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { database_id } = c.req.valid("param");
    const body = c.req.valid("json");
    const userId = c.get("user")?.id;

    try {
      const dbRecord = await verifyDatabaseAccess(database_id, userId!);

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
          { error: "Database must be running to create backup" },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Create backup record
      const backupName = body.name || `backup-${dbRecord.type}-${Date.now()}`;
      const fileName = `${backupName}.sql`;
      const filePath = path.join(BACKUP_DIR, database_id, fileName);

      const [backupRecord] = await db
        .insert(database_backup)
        .values({
          database_id: database_id,
          name: backupName,
          file_path: filePath,
          status: DATABASE_BACKUP_STATUS.INPROGRESS,
        })
        .returning();

      // Create backup directory
      await fs.mkdir(path.dirname(filePath), { recursive: true });

      // Start backup process asynchronously
      performBackup(dbRecord, backupRecord.id, filePath).catch(
        async (error) => {
          console.error("[Backup] Error:", error);
          await db
            .update(database_backup)
            .set({
              status: DATABASE_BACKUP_STATUS.FAILED,
              error_message: getErrorMessage(error),
            })
            .where(eq(database_backup.id, backupRecord.id));
        },
      );

      return c.json(
        {
          id: backupRecord.id,
          message: "Backup started",
          status: DATABASE_BACKUP_STATUS.INPROGRESS,
        },
        HttpStatusCodes.ACCEPTED,
      );
    } catch (error) {
      console.error("[CreateBackup] Error:", error);

      return c.json(
        { error: `Failed to create backup: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

// List backups
router.openapi(
  createRoute({
    method: "get",
    path: "/{database_id}/backups",
    tags: ["Databases", "Backups"],
    summary: "List database backups",
    request: {
      params: DatabaseIdParamSchema,
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        DatabaseBackupListResponseSchema,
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
    const { database_id } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      const dbRecord = await verifyDatabaseAccess(database_id, userId!);

      if (!dbRecord) {
        return c.json(
          { error: "Database not found or not authorized" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      const backups = await db
        .select()
        .from(database_backup)
        .where(eq(database_backup.database_id, database_id))
        .orderBy(desc(database_backup.created_at));

      return c.json({ backups }, HttpStatusCodes.OK);
    } catch (error) {
      console.error("[ListBackups] Error:", error);

      return c.json(
        { error: `Failed to list backups: ${getErrorMessage(error)}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

// Download backup
router.openapi(
  createRoute({
    method: "get",
    path: "/{database_id}/backups/{backup_id}/download",
    tags: ["Databases", "Backups"],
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
    const { database_id, backup_id } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      const dbRecord = await verifyDatabaseAccess(database_id, userId!);

      if (!dbRecord) {
        return c.json(
          { error: "Database not found or not authorized" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      const backup = await db.query.database_backup.findFirst({
        where: eq(database_backup.id, backup_id),
      });

      if (!backup || backup.database_id !== database_id) {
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

// Delete backup
router.openapi(
  createRoute({
    method: "delete",
    path: "/{database_id}/backups/{backup_id}",
    tags: ["Databases", "Backups"],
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
    const { database_id, backup_id } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      const dbRecord = await verifyDatabaseAccess(database_id, userId!);

      if (!dbRecord) {
        return c.json(
          { error: "Database not found or not authorized" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      const backup = await db.query.database_backup.findFirst({
        where: eq(database_backup.id, backup_id),
      });

      if (!backup || backup.database_id !== database_id) {
        return c.json({ error: "Backup not found" }, HttpStatusCodes.NOT_FOUND);
      }

      // Delete file (ignore errors if file doesn't exist)
      try {
        await fs.unlink(backup.file_path);
      } catch {
        // File might not exist, continue with database deletion
      }

      // Delete record
      await db.delete(database_backup).where(eq(database_backup.id, backup_id));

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

// Restore backup
router.openapi(
  createRoute({
    method: "post",
    path: "/{database_id}/backups/{backup_id}/restore",
    tags: ["Databases", "Backups"],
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
    const { database_id, backup_id } = c.req.valid("param");
    const userId = c.get("user")?.id;

    try {
      const dbRecord = await verifyDatabaseAccess(database_id, userId!);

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
        where: eq(database_backup.id, backup_id),
      });

      if (!backup || backup.database_id !== database_id) {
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
