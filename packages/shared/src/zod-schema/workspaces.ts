import { z } from "zod";
import { workspace, workspace_members } from "@repo/db/schema/workspace";
import { createSelectSchema } from "drizzle-zod";
import { createInsertSchema } from "drizzle-zod";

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

export const WorkspaceSchema = createSelectSchema(workspace);
export const WorkspaceInsertSchema = createInsertSchema(workspace);

export const createWorkspaceResponseSchema = z.object({
  message: z.string(),
  data: WorkspaceSchema,
});

// Workspace member schemas
export const WorkspaceMemberSchema = createSelectSchema(workspace_members);
export const WorkspaceMemberInsertSchema =
  createInsertSchema(workspace_members);

// Param schemas (reusable)
export const WorkspaceIdParamSchema = z.object({
  workspace_id: z.string().min(1, "Workspace ID is required"),
});

export type WorkspaceInfoSuccessResponse = z.infer<
  typeof workspaceInfoResponseSchema
>;
export type WorkspaceWithMembers = z.infer<typeof workspaceWithMembersSchema>;
export type CreateworkspaceSuccessResponse = z.infer<
  typeof successResponseSchema
>;
