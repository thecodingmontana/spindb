import { relations } from "drizzle-orm";
import { workspace, workspace_members } from "./workspace";
import { user } from "./user";

/* ===============================================
   USER & WORKSPACE RELATIONS
   =============================================== */

export const users_relations = relations(user, ({ many }) => ({
  workspaces: many(workspace),
  memberships: many(workspace_members),
}));

export const workspace_relations = relations(workspace, ({ one, many }) => ({
  owner: one(user, { fields: [workspace.owner_id], references: [user.id] }),
  members: many(workspace_members),
}));

export const workspace_members_relations = relations(
  workspace_members,
  ({ one }) => ({
    user: one(user, {
      fields: [workspace_members.user_id],
      references: [user.id],
    }),
    workspace: one(workspace, {
      fields: [workspace_members.workspace_id],
      references: [workspace.id],
    }),
  }),
);
