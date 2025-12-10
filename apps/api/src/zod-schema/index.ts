import { createSelectSchema, createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { tables } from "@/database/db";

// Common response schemas
export const errorResponseSchema = z.object({
  error: z.string(),
});

export const successResponseSchema = z.object({
  message: z.string(),
});

// Database schemas
export const DatabaseSchema = createSelectSchema(tables.database);
export const DatabaseInsertSchema = createInsertSchema(tables.database);

export const DatabaseListResponseSchema = z.object({
  databases: z.array(DatabaseSchema),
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
export const DatabaseBackupSchema = createSelectSchema(tables.database_backup);
export const DatabaseBackupInsertSchema = createInsertSchema(
  tables.database_backup,
);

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
  backup_id: z.string().min(1, "Backup ID is required"),
});

export const DatabaseAndBackupIdParamSchema = z.object({
  database_id: z.string().min(1, "Database ID is required"),
  backup_id: z.string().min(1, "Backup ID is required"),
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

// Workspace schemas
export const WorkspaceSchema = createSelectSchema(tables.workspace);
export const WorkspaceInsertSchema = createInsertSchema(tables.workspace);

export const createWorkspaceResponseSchema = z.object({
  message: z.string(),
  data: WorkspaceSchema,
});

// User schemas
export const UserSchema = createSelectSchema(tables.user);

export const UserSchemaWithNoPassword = z.object({
  id: z.string(),
  email: z.string(),
  username: z.string(),
  avatar: z.string(),
  email_verified: z.boolean(),
  registered_2fa: z.boolean(),
  created_at: z.date(),
  updated_at: z.date().nullable(),
});

// Workspace member schemas
export const WorkspaceMemberSchema = createSelectSchema(
  tables.workspace_members,
);
export const WorkspaceMemberInsertSchema = createInsertSchema(
  tables.workspace_members,
);

// Param schemas (reusable)
export const WorkspaceIdParamSchema = z.object({
  workspace_id: z.string().min(1, "Workspace ID is required"),
});

export const DatabaseIdParamSchema = z.object({
  database_id: z.string().min(1, "Database ID is required"),
});

export const WorkspaceAndDatabaseIdParamSchema = z.object({
  workspace_id: z.string().min(1, "Workspace ID is required"),
  database_id: z.string().min(1, "Database ID is required"),
});
