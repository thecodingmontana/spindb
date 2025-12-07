import { UserRole } from "@repo/db/schema/enums";
import { z } from "zod";

export interface AuthFormData {
  email: string;
  password: string;
}

export const workspaceSchema = z.object({
  name: z
    .string()
    .min(1, "Workspace name is required")
    .min(3, "Name must be at least 3 characters"),
  image: z.string().optional(),
});

export const memberSchema = z.object({
  id: z.number(),
  email: z
    .string()
    .email({
      message: "Please enter a valid email address",
    })
    .toLowerCase()
    .refine(
      (email) => {
        return !email.includes("..");
      },
      { message: "Email cannot contain consecutive dots" },
    )
    .refine(
      (email) => {
        const domain = email.split("@")[1];
        return domain?.includes(".");
      },
      { message: "Please enter a valid email domain" },
    ),
  role: z.nativeEnum(UserRole),
});

export const membersSchema = z.object({
  members: z.array(memberSchema).min(1, "At least one member is required"),
});
