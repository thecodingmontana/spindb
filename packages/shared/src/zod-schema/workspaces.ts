import { z } from "zod";
import { workspace, workspace_members } from "@repo/db/schema/workspace";
import { createSelectSchema } from "drizzle-zod";

export const successResponseSchema = z.object({
  workspace_id: z.string().nullable(),
});

export const workspaceSchema = createSelectSchema(workspace);
export const workspaceMemberSchema = createSelectSchema(workspace_members);

export const workspaceWithMembersSchema = workspaceSchema.extend({
  members: z.array(workspaceMemberSchema),
});

export const workspaceInfoResponseSchema = z.object({
  message: z.string(),
  workspace: workspaceWithMembersSchema,
});

export type WorkspaceInfoSuccessResponse = z.infer<
  typeof workspaceInfoResponseSchema
>;
export type WorkspaceWithMembers = z.infer<typeof workspaceWithMembersSchema>;
export type CreateworkspaceSuccessResponse = z.infer<
  typeof successResponseSchema
>;
