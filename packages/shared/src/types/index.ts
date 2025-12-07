import { UserRole } from "@repo/db/schema/enums";

export type UserId = string;

export interface SessionFlags {
  two_factor_verified: boolean;
}

export interface Session extends SessionFlags {
  id: string;
  expires_at: Date;
  user_id: string;
}

export type SessionMetadata = {
  location: string;
  browser: string;
  device: string;
  os: string;
  ipAddress: string;
};

export type IpApiResponse = {
  status: string;
  city?: string;
  country?: string;
};

export type User = {
  id: string;
  email: string;
  username: string;
  avatar: string;
  email_verified: boolean;
  registered_2fa: boolean;
  registered_totp: boolean;
  registered_passkey: boolean;
  created_at: Date;
  updated_at: Date | null;
};

export type UserWithoutSubscription = Omit<User, "subscription_id">;

export type OauthProvider = "google" | "github";

export type GoogleUser = {
  sub: string;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  email: string;
  email_verified: boolean;
  locale: string;
};

export type GithubUser = {
  id: string;
  login: string;
  avatar_url: string;
  email: string;
  email_verified: boolean;
  name: string;
  location: string;
};

export interface WorkspaceWithRole {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date | null;
  image_url: string;
  invite_code: string;
  user_id: string;
  role: UserRole;
}
