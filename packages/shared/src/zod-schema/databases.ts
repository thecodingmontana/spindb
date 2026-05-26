import { database, database_backup } from "@repo/db/schema/database";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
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

export const DatabaseTypeSchema = z.enum([
  "mysql",
  "postgres",
  "mongo",
  "redis",
]);

export const DatabaseResponseSchema = z.object({
  id: z.string(),
  type: DatabaseTypeSchema,
  version: z.string(),
  port: z.number(),
  databaseName: z.string().nullable(),
  user: z.string().nullable(),
  password: z.string().nullable(),
  connectionString: z.string(),
  message: z.string().optional(),
});

export const CreateDatabaseBodySchema = z.object({
  type: DatabaseTypeSchema,
  version: z.string().default("latest"),
  config: z
    .object({
      database: z.string().optional(),
      user: z.string().optional(),
      password: z.string().optional(),
      userPassword: z.string().optional(),
    })
    .optional()
    .default({}),
});

export const CreateDatabaseBodyWithNameSchema = CreateDatabaseBodySchema.extend(
  {
    name: z.string().min(1, "Database name is required").max(200),
  },
);

export const ContainerSummarySchema = z.object({
  id: z.string(),
  type: z.string(),
  version: z.string(),
  status: z.string(),
  ports: z.array(z.any()),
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

const ContainerMetricsSchema = z.object({
  pid: z.number(),
  uptime: z.number(),
  cpu: z.number(),
  memory: z.object({
    usage: z.number(),
    limit: z.number(),
    percent: z.number(),
  }),
  connections: z.number(),
  status: z.string(),
});

// Extended database schema with container metrics
export const DatabaseWithMetricsSchema = DatabaseSchema.extend({
  containerMetrics: ContainerMetricsSchema.nullable(),
});

// Response schema
export const DatabaseListWithMetricsResponseSchema = z.object({
  databases: z.array(DatabaseWithMetricsSchema),
  message: z.string(),
  pagination: z.object({
    limit: z.number(),
    offset: z.number(),
    total: z.number(),
  }),
});

export type WorkspaceDatabaseListResponseSchema = z.infer<
  typeof DatabaseListWithMetricsResponseSchema
>;

export type WorkspaceDatabaseCreateResponseSchema = z.infer<
  typeof DatabaseCreateResponseSchema
>;
export type WorkspaceDatabase = z.infer<typeof DatabaseWithMetricsSchema>;
export type WorkspaceDatabaseActionResponse = z.infer<
  typeof DatabaseActionResponseSchema
>;
