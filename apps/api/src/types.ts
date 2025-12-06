import { z, type OpenAPIHono } from "@hono/zod-openapi";
import type { PinoLogger } from "hono-pino";
import type { User, Session } from "@repo/shared/types/index";

export type AppBindings = {
  Variables: {
    logger: PinoLogger;
    csrfToken?: string;
    user: User | null;
    session: Session | null;
  };
};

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

export const ContainerSummarySchema = z.object({
  id: z.string(),
  type: z.string(),
  version: z.string(),
  status: z.string(),
  ports: z.array(z.any()),
});

export type AppOpenAPI = OpenAPIHono<AppBindings>;
