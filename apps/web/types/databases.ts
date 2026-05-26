import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconRedis } from "@repo/ui/svgs/icons/redis";
import * as z from "zod";

export interface DatabaseConfig {
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>;
  description: string;
  versions: string[];
  popular?: boolean;
  defaultPort: number;
}

export type DatabaseType = "postgres" | "mysql" | "mongo" | "redis";

export type DatabasesConfig = Record<DatabaseType, DatabaseConfig>;

export interface FormData {
  dbType: string;
  dbName: string;
  version: string;
}

export const createDatabaseFormSchema = z.object({
  dbType: z.string().min(1, "Please select a database type"),
  dbName: z
    .string()
    .min(3, "Database name must be at least 3 characters")
    .max(50, "Database name must be less than 50 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Only lowercase letters, numbers, and hyphens allowed",
    ),
  version: z.string().min(1, "Please select a version"),
});

export const systemDatabases: DatabasesConfig = {
  postgres: {
    name: "PostgreSQL",
    icon: IconPostgresql,
    description: "Advanced open-source relational database",
    versions: ["16", "15", "14", "13"],
    popular: true,
    defaultPort: 5432,
  },
  mysql: {
    name: "MySQL",
    icon: IconMysql,
    description: "World's most popular open-source database",
    versions: ["8.2", "8.0", "5.7"],
    popular: true,
    defaultPort: 3306,
  },
  mongo: {
    name: "MongoDB",
    icon: IconMongodb,
    description: "Document-oriented NoSQL database",
    versions: ["7.0", "6.0", "5.0"],
    defaultPort: 27017,
  },
  redis: {
    name: "Redis",
    icon: IconRedis,
    description: "In-memory data structure store",
    versions: ["7.2", "7.0", "6.2"],
    defaultPort: 6379,
  },
};
