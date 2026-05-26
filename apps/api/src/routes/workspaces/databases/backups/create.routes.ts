import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import { db } from "@/database/db";
import {
  CreateBackupBodySchema,
  CreateBackupResponseSchema,
  DatabaseIdParamSchema,
} from "@repo/shared/zod-schema/databases";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { getErrorMessage, verifyDatabaseAccess } from "@/lib/database-helpers";
import {
  database_backup,
  DATABASE_BACKUP_STATUS,
  DATABASE_STATUS,
} from "@/database/schema";
import * as fs from "fs/promises";
import * as path from "path";
import { promisify } from "util";
import { env } from "@/env";
import { exec } from "child_process";
import { eq } from "drizzle-orm";

// Backup directory
const BACKUP_DIR = env.BACKUP_DIR || "./backups";

const execAsync = promisify(exec);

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
  let command: string;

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

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases", "Backups", "Workspace"],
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
    const { databaseId, workspaceId } = c.req.valid("param");
    const body = c.req.valid("json");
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
          { error: "Database must be running to create backup" },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      // Create backup record
      const backupName = body.name || `backup-${dbRecord.type}-${Date.now()}`;
      const fileName = `${backupName}.sql`;
      const filePath = path.join(BACKUP_DIR, databaseId, fileName);

      const [backupRecord] = await db
        .insert(database_backup)
        .values({
          database_id: databaseId,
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

export default router;
