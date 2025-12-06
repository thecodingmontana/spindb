import type { InferSelectModel, InferInsertModel } from "drizzle-orm";
import type { admin, session, unique_code, user } from "./user";
import type { workspace, workspace_members } from "./workspace";

/* ===============================================
   USER & AUTH TYPES
   =============================================== */
export type User = InferSelectModel<typeof user>;
export type Admin = InferSelectModel<typeof admin>;
export type NewUser = InferInsertModel<typeof user>;
export type Session = InferSelectModel<typeof session>;
export type NewSession = InferInsertModel<typeof session>;
export type UniqueCode = InferSelectModel<typeof unique_code>;
export type NewUniqueCode = InferInsertModel<typeof unique_code>;

/* ===============================================
   WORKSPACE TYPES
   =============================================== */
export type Workspace = InferSelectModel<typeof workspace>;
export type NewWorkspace = InferInsertModel<typeof workspace>;
export type WorkspaceMember = InferSelectModel<typeof workspace_members>;
export type NewWorkspaceMember = InferInsertModel<typeof workspace_members>;
