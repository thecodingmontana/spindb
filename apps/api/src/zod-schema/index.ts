import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { tables } from "@/database/db";

export const errorResponseSchema = z.object({
  error: z.string(),
});

export const successResponseSchema = z.object({
  message: z.string(),
});

export const WorkspaceSchema = createSelectSchema(tables.workspace);

export const createWorkspaceResponseSchema = z.object({
  message: z.string(),
  data: WorkspaceSchema,
});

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
