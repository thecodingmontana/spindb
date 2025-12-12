import { user } from "@repo/db/schema/user";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const UserSchema = createSelectSchema(user);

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
