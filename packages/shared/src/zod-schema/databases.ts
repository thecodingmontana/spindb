import { database, database_backup } from "@repo/db/schema/database";
import { createSelectSchema, createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Database schemas
export const DatabaseSchema = createSelectSchema(database);
export const DatabaseInsertSchema = createInsertSchema(database);

export const DatabaseListResponseSchema = z.object({
  databases: z.array(DatabaseSchema),
  message: z.string(),
});

export const DatabaseCreateResponseSchema = z.object({
  id: z.string(),
  jobId: z.string(),
  status: z.string(),
  message: z.string(),
  statusUrl: z.string(),
});

export const DatabaseDetailResponseSchema = z.object({
  database: DatabaseSchema,
});

// Database backup schemas
export const DatabaseBackupSchema = createSelectSchema(database_backup);
export const DatabaseBackupInsertSchema = createInsertSchema(database_backup);

export const DatabaseBackupListResponseSchema = z.object({
  backups: z.array(DatabaseBackupSchema),
});

export const DatabaseBackupDetailResponseSchema = z.object({
  backup: DatabaseBackupSchema,
});

// Database action enum and schemas
export const DatabaseActionEnum = z.enum([
  "start",
  "stop",
  "restart",
  "delete",
]);
export type DatabaseAction = z.infer<typeof DatabaseActionEnum>;

export const DatabaseActionBodySchema = z.object({
  action: DatabaseActionEnum,
});

export const DatabaseActionResponseSchema = z.object({
  message: z.string(),
  status: z.string().optional(),
});

// Database metrics schemas
export const DatabaseMetricsSchema = z.object({
  cpu_usage: z.number(),
  memory_usage: z.number(),
  memory_limit: z.number(),
  memory_percent: z.number(),
  network_rx: z.number(),
  network_tx: z.number(),
  block_read: z.number(),
  block_write: z.number(),
  active_connections: z.number().optional(),
});

export const DatabaseMetricsResponseSchema = z.object({
  metrics: DatabaseMetricsSchema,
  status: z.string(),
});

export const DatabaseLogsQuerySchema = z.object({
  tail: z.string().optional().default("100"),
  timestamps: z.string().optional().default("true"),
});

export const DatabaseLogsResponseSchema = z.object({
  logs: z.string(),
});

export const DatabaseContainerInfoResponseSchema = z.object({
  container: z.object({
    id: z.string(),
    name: z.string(),
    state: z.any(),
    created: z.string(),
    image: z.string(),
    ports: z.any(),
    networks: z.any(),
  }),
});

// Backup schemas
export const BackupIdParamSchema = z.object({
  backup_id: z.string().min(16, "Backup ID is required"),
});

export const DatabaseAndBackupIdParamSchema = z.object({
  databaseId: z.string().min(16, "Database ID is required"),
  backupId: z.string().min(16, "Backup ID is required"),
  workspaceId: z.string().min(16, "Workspace ID is required"),
});

export const CreateBackupBodySchema = z.object({
  name: z.string().min(1).max(200).optional(),
});

export const CreateBackupResponseSchema = z.object({
  id: z.string(),
  message: z.string(),
  status: z.string(),
});

export const BackupRestoreResponseSchema = z.object({
  message: z.string(),
});

export const BackupDeleteResponseSchema = z.object({
  message: z.string(),
});

export const DatabaseIdParamSchema = z.object({
  databaseId: z.string().min(16, "Database ID is required"),
  workspaceId: z.string().min(16, "Workspace ID is required"),
});

export const WorkspaceAndDatabaseIdParamSchema = z.object({
  workspaceId: z.string().min(16, "Workspace ID is required"),
  databaseId: z.string().min(16, "Database ID is required"),
});

export type WorkspaceDatabaseListResponseSchema = z.infer<
  typeof DatabaseListResponseSchema
>;
