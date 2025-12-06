import { index, text, unique, varchar } from "drizzle-orm/pg-core";
import * as enums from "./enums";
import { user } from "./user";
import { generateNanoId, pgTable, timestamps } from "./utils";

// workspace
export const workspace = pgTable(
  "workspace",
  {
    id: varchar("id", { length: 16 })
      .primaryKey()
      .$defaultFn(() => generateNanoId()),
    owner_id: varchar("owner_id", { length: 16 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    image_url: text("image_url").notNull(),
    invite_code: text("invite_code").notNull().unique(),
    ...timestamps,
  },
  (t) => ({ ownerIdx: index("workspace_owner_idx").on(t.owner_id) }),
);

// workspace members
export const workspace_members = pgTable(
  "workspace_members",
  {
    id: varchar("id", { length: 16 })
      .primaryKey()
      .$defaultFn(() => generateNanoId()),
    user_id: varchar("user_id", { length: 16 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    workspace_id: varchar("workspace_id", { length: 16 })
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    role: enums.user_role_enum("role").default(enums.UserRole.COLLABORATOR),
    ...timestamps,
  },
  (t) => ({
    uniqueWorkspaceUser: unique("workspace_members_user_workspace_unique").on(
      t.user_id,
      t.workspace_id,
    ),
  }),
);
