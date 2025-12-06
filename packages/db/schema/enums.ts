import { pgEnum } from "drizzle-orm/pg-core";

export function enumToPgEnum<T extends Record<string, string>>(
  myEnum: T,
): [T[keyof T], ...T[keyof T][]] {
  return Object.values(myEnum) as [T[keyof T], ...T[keyof T][]];
}

/* ===============================================
   USER & WORKSPACE ENUMS
   =============================================== */

export enum UserRole {
  OWNER = "owner",
  COLLABORATOR = "collaborator",
  GUEST = "guest",
}

export const user_role_enum = pgEnum("user_role", enumToPgEnum(UserRole));
