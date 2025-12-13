import { index, integer, json, text, varchar } from "drizzle-orm/pg-core";
import { workspace } from "./workspace";
import * as enums from "./enums";
import { generateNanoId, pgTable, timestamps } from "./utils";

export const database = pgTable(
  "database",
  {
    id: varchar("id", { length: 16 })
      .primaryKey()
      .$defaultFn(() => generateNanoId()),
    workspace_id: varchar("workspace_id", { length: 16 })
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),

    // Database details
    name: varchar("name", { length: 200 }).notNull(),
    type: enums.database_type_enum("type").notNull(),
    version: varchar("version", { length: 50 }).notNull(),

    // Container details
    container_id: text("container_id").unique(),
    port: integer("port"),

    // Connection details
    database_name: text("database_name"),
    user: text("user"),
    password: text("password"),
    connection_string: text("connection_string"), // local connection
    remote_connection_string: text("remote_connection_string"), // remote connection

    // Job tracking
    job_id: text("job_id"),
    status: enums
      .database_status_enum("status")
      .notNull()
      .default(enums.DATABASE_STATUS.CREATING), // creating, running, stopped, failed

    // Monitoring metrics (store latest snapshot)
    metrics: json("metrics").$type<{
      cpu_usage?: number;
      memory_usage?: number;
      memory_limit?: number;
      active_connections?: number;
      disk_usage?: number;
    }>(),

    ...timestamps,
  },
  (t) => ({
    workspaceIdx: index("database_workspace_idx").on(t.workspace_id),
    statusIdx: index("database_status_idx").on(t.status),
  }),
);

// Database backups table
export const database_backup = pgTable(
  "database_backup",
  {
    id: varchar("id", { length: 16 })
      .primaryKey()
      .$defaultFn(() => generateNanoId()),
    database_id: varchar("database_id", { length: 16 })
      .notNull()
      .references(() => database.id, { onDelete: "cascade" }),

    // Backup details
    name: varchar("name", { length: 200 }).notNull(),
    file_path: text("file_path").notNull(),
    file_size: integer("file_size"), // in bytes
    status: enums
      .database_backup_status_enum("status")
      .notNull()
      .default(enums.DATABASE_BACKUP_STATUS.INPROGRESS), // in_progress, completed, failed
    error_message: text("error_message"),

    ...timestamps,
  },
  (t) => ({
    databaseIdx: index("backup_database_idx").on(t.database_id),
    statusIdx: index("backup_status_idx").on(t.status),
  }),
);

export const database_logs = pgTable(
  "database_logs",
  {
    id: varchar("id", { length: 16 })
      .primaryKey()
      .$defaultFn(() => generateNanoId()),
    database_id: varchar("database_id", { length: 16 })
      .notNull()
      .references(() => database.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    level: varchar("level", { length: 20 }).notNull().default("info"), // info, error, warnin
    ...timestamps,
  },
  (t) => ({
    databaseIdx: index("database_logs_database_idx").on(t.database_id),
    createdAtIdx: index("database_logs_created_at_idx").on(t.created_at),
  }),
);
