// relations.ts
import { relations } from "drizzle-orm";
import { database, database_backup, database_logs, job } from "./database";
import {
  admin,
  admin_oauth_account,
  admin_session,
  oauth_account,
  session,
  user,
} from "./user";
import { workspace, workspace_members } from "./workspace";

/* ===============================================
   USER RELATIONS
   =============================================== */
export const users_relations = relations(user, ({ many }) => ({
  workspaces: many(workspace),
  memberships: many(workspace_members),
  oauth_accounts: many(oauth_account),
  sessions: many(session),
}));

export const oauth_account_relations = relations(oauth_account, ({ one }) => ({
  user: one(user, {
    fields: [oauth_account.user_id],
    references: [user.id],
  }),
}));

export const session_relations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.user_id],
    references: [user.id],
  }),
}));

/* ===============================================
   ADMIN RELATIONS
   =============================================== */
export const admin_relations = relations(admin, ({ many }) => ({
  oauth_accounts: many(admin_oauth_account),
  sessions: many(admin_session),
}));

export const admin_oauth_account_relations = relations(
  admin_oauth_account,
  ({ one }) => ({
    admin: one(admin, {
      fields: [admin_oauth_account.admin_id],
      references: [admin.id],
    }),
  }),
);

export const admin_session_relations = relations(admin_session, ({ one }) => ({
  admin: one(admin, {
    fields: [admin_session.admin_id],
    references: [admin.id],
  }),
}));

/* ===============================================
   WORKSPACE RELATIONS
   =============================================== */
export const workspace_relations = relations(workspace, ({ one, many }) => ({
  owner: one(user, {
    fields: [workspace.owner_id],
    references: [user.id],
  }),
  members: many(workspace_members),
  databases: many(database),
  jobs: many(job),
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

/* ===============================================
   DATABASE RELATIONS
   =============================================== */
export const database_relations = relations(database, ({ one, many }) => ({
  workspace: one(workspace, {
    fields: [database.workspace_id],
    references: [workspace.id],
  }),
  backups: many(database_backup),
  logs: many(database_logs),
  jobs: many(job),
}));

export const database_backup_relations = relations(
  database_backup,
  ({ one }) => ({
    database: one(database, {
      fields: [database_backup.database_id],
      references: [database.id],
    }),
  }),
);

export const database_logs_relations = relations(database_logs, ({ one }) => ({
  database: one(database, {
    fields: [database_logs.database_id],
    references: [database.id],
  }),
}));

/* ===============================================
   JOB RELATIONS
   =============================================== */
export const job_relations = relations(job, ({ one }) => ({
  workspace: one(workspace, {
    fields: [job.workspace_id],
    references: [workspace.id],
  }),
  database: one(database, {
    fields: [job.database_id],
    references: [database.id],
  }),
}));
