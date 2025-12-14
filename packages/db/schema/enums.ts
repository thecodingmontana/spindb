import { pgEnum } from "drizzle-orm/pg-core";

export function enumToPgEnum<T extends Record<string, string>>(
  myEnum: T,
): [T[keyof T], ...T[keyof T][]] {
  return Object.values(myEnum) as [T[keyof T], ...T[keyof T][]];
}

/* ===============================================
   USER & WORKSPACE ENUMS
   =============================================== */

export enum UserRole {
  OWNER = "owner",
  COLLABORATOR = "collaborator",
  GUEST = "guest",
}

export const user_role_enum = pgEnum("user_role", enumToPgEnum(UserRole));

/* ===============================================
   DATABASE ENUMS
   =============================================== */

export enum DATABASE_TYPE {
  POSTGRES = "postgres",
  MYSQL = "mysql",
  MONGODB = "mongodb",
  REDIS = "redis",
}

export const database_type_enum = pgEnum(
  "database_type",
  enumToPgEnum(DATABASE_TYPE),
);

export enum DATABASE_STATUS {
  CREATING = "creating",
  RUNNING = "running",
  STOPPED = "stopped",
  FAILED = "failed",
}

export const database_status_enum = pgEnum(
  "database_status",
  enumToPgEnum(DATABASE_STATUS),
);

export enum DATABASE_BACKUP_STATUS {
  INPROGRESS = "inprogress",
  COMPLETED = "completed",
  FAILED = "failed",
  CANCELLED = "cancelled",
}

export const database_backup_status_enum = pgEnum(
  "database_backup_status",
  enumToPgEnum(DATABASE_BACKUP_STATUS),
);

export enum JOB_STATUS {
  PENDING = "pending",
  RUNNING = "running",
  COMPLETED = "completed",
  FAILED = "failed",
  CANCELLED = "cancelled",
}

export const job_status_enum = pgEnum("job_status", enumToPgEnum(JOB_STATUS));

export enum JOB_TYPE {
  DATABASE_CREATE = "database_create",
  DATABASE_START = "database_start",
  DATABASE_STOP = "database_stop",
  DATABASE_DELETE = "database_delete",
  BACKUP_CREATE = "backup_create",
  BACKUP_RESTORE = "backup_restore",
}

export const job_type_enum = pgEnum("job_type", enumToPgEnum(JOB_TYPE));
