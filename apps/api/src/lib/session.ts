/* eslint-disable @typescript-eslint/no-explicit-any */
import { sha256 } from "@oslojs/crypto/sha2";
import { encodeBase32, encodeHexLowerCase } from "@oslojs/encoding";
import { eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import { env } from "@/env";
import { db, tables } from "../database/db";
import type {
  Session,
  SessionFlags,
  SessionMetadata,
  User,
  UserId,
} from "@repo/shared/types/index";

type SESSION_COOKIE_NAME = "session";

const SESSION_REFRESH_INTERVAL_MS = 1000 * 60 * 60 * 24 * 15; // 15 days
const SESSION_MAX_DURATION_MS = SESSION_REFRESH_INTERVAL_MS * 2; // 30 days
const MAX_COOKIE_AGE_MS = 400 * 24 * 60 * 60 * 1000; // 400 days in milliseconds

async function fetchUserFromDatabase(
  sessionId: string,
  now: number,
): Promise<{ session: Session | null; user: User | null }> {
  try {
    const result = await db
      .select({
        sessionId: tables.session.id,
        user_id: tables.session.user_id,
        expires_at: tables.session.expires_at,
        email: tables.user.email,
        username: tables.user.username,
        avatar: tables.user.avatar,
        registered_2fa: tables.user.registered_2fa,
        email_verified: tables.user.email_verified,
        created_at: tables.user.created_at,
        updated_at: tables.user.updated_at,
      })
      .from(tables.session)
      .innerJoin(tables.user, eq(tables.session.user_id, tables.user.id))
      .where(eq(tables.session.id, sessionId));

    const row = result?.[0];
    if (!row) {
      return { session: null, user: null };
    }

    const session: Session = {
      id: row.sessionId,
      user_id: row.user_id,
      expires_at: new Date(row.expires_at),
      two_factor_verified: false,
    };

    const user: User = {
      id: row.user_id,
      email: row.email,
      username: row.username,
      avatar: row.avatar,
      email_verified: row.email_verified,
      registered_2fa: row.registered_2fa,
      created_at: new Date(row.created_at),
      updated_at: new Date(row.updated_at),
      registered_passkey: false,
      registered_totp: false,
    };

    // Check if session is expired
    if (now >= session.expires_at.getTime()) {
      await db.delete(tables.session).where(eq(tables.session.id, sessionId));
      return { session: null, user: null };
    }

    // Refresh session if within refresh interval
    if (now >= session.expires_at.getTime() - SESSION_REFRESH_INTERVAL_MS) {
      const newExpiresAt = new Date(now + SESSION_MAX_DURATION_MS);
      session.expires_at = newExpiresAt;

      // Update session expiration in database (don't block response)
      void db
        .update(tables.session)
        .set({ expires_at: sql`${Math.floor(newExpiresAt.getTime() / 1000)}` })
        .where(eq(tables.session.id, sessionId))
        .catch((err) => {
          console.error(
            "[fetchUserFromDatabase] Failed to refresh session",
            err,
          );
          return null;
        });
    }

    return { session, user };
  } catch (error) {
    console.error("[fetchUserFromDatabase] Error fetching session", error);
    throw error;
  }
}

export async function validateSessionToken(
  token: string,
): Promise<{ session: Session | null; user: User | null }> {
  const sessionId = encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
  const now = Date.now();
  return fetchUserFromDatabase(sessionId, now);
}

export function generateSessionToken(): string {
  const tokenBytes = new Uint8Array(20);
  globalThis.crypto.getRandomValues(tokenBytes);
  const token = encodeBase32(tokenBytes).toLowerCase();
  return token;
}

export async function createSession(
  token: string,
  userId: string,
  metadata: SessionMetadata,
  flags: SessionFlags,
): Promise<Session> {
  const sessionId = encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
  const expiresAt = new Date(Date.now() + SESSION_MAX_DURATION_MS);

  console.log("[createSession] Session details", {
    sessionId,
    expiresAt: expiresAt.toISOString(),
  });

  const session: Session = {
    id: sessionId,
    user_id: userId,
    expires_at: expiresAt,
    two_factor_verified: flags.two_factor_verified,
  };

  try {
    await db.insert(tables.session).values({
      id: sessionId,
      user_id: userId,
      expires_at: expiresAt,
      location: metadata.location,
      browser: metadata.browser,
      device: metadata.device,
      os: metadata.os,
    });

    console.log("[createSession] Session inserted into database successfully");
  } catch (error) {
    console.error("[createSession] Failed to insert session", error);
    throw error;
  }

  return session;
}

export function setSessionTokenCookie(
  c: Context,
  token: string,
  expiresAt: Date,
  sessionCookieName: SESSION_COOKIE_NAME,
): void {
  const now = Date.now();
  const expiresAtTime = expiresAt.getTime();

  if (expiresAtTime <= now) {
    throw new Error("Session expiration date must be in the future");
  }

  // Cap the cookie expiration to Hono's 400-day limit
  const maxAllowedExpires = now + MAX_COOKIE_AGE_MS;
  const cookieExpiresTime = Math.min(expiresAtTime, maxAllowedExpires);
  const cookieExpires = new Date(cookieExpiresTime);

  // Cookie strategy:
  // - In development: Each frontend proxies API calls, so cookies are set on the frontend's port
  // - In production: Use domain attribute for subdomain sharing
  const cookieOptions: any = {
    httpOnly: true,
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
    secure: env.NODE_ENV === "production",
    expires: cookieExpires,
    path: "/",
  };

  // Only set domain in production for subdomain cookie sharing
  if (env.NODE_ENV === "production" && env.COOKIE_DOMAIN) {
    cookieOptions.domain = env.COOKIE_DOMAIN;
  }

  setCookie(c, sessionCookieName, token, cookieOptions);
}

export function deleteSessionTokenCookie(
  c: Context,
  sessionCookieName: SESSION_COOKIE_NAME,
): void {
  const cookieOptions: any = {
    httpOnly: true,
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
    secure: env.NODE_ENV === "production",
    maxAge: 0,
    path: "/",
  };

  // Only set domain in production for subdomain cookie sharing
  if (env.NODE_ENV === "production" && env.COOKIE_DOMAIN) {
    cookieOptions.domain = env.COOKIE_DOMAIN;
  }

  setCookie(c, sessionCookieName, "", cookieOptions);
}

export async function setSession(
  c: Context,
  userId: UserId,
  metadata: SessionMetadata,
): Promise<void> {
  console.log("[setSession] Starting session creation", {
    userId,
    metadata,
    nodeEnv: env.NODE_ENV,
  });

  try {
    const token = generateSessionToken();
    console.log("[setSession] Token generated");

    const sessionFlags: SessionFlags = {
      two_factor_verified: false,
    };

    const session = await createSession(token, userId, metadata, sessionFlags);
    console.log("[setSession] Session created in database", {
      sessionId: session.id,
      expiresAt: session.expires_at.toISOString(),
    });

    setSessionTokenCookie(c, token, session.expires_at, "session");
    console.log("[setSession] Session cookie set successfully");
  } catch (error) {
    console.error("[setSession] Failed to set session", error);
    throw error;
  }
}

export async function invalidateSession(sessionId: string): Promise<void> {
  console.log("[invalidateSession] Invalidating session", { sessionId });
  await db.delete(tables.session).where(eq(tables.session.id, sessionId));
}

export async function invalidateCustomerSession(
  sessionId: string,
): Promise<void> {
  console.log("[invalidateCustomerSession] Invalidating customer session", {
    sessionId,
  });
  await db
    .delete(tables.customer_session)
    .where(eq(tables.customer_session.id, sessionId));
}

export async function invalidateUserSessions(userId: string): Promise<void> {
  console.log("[invalidateUserSessions] Invalidating all sessions for user", {
    userId,
  });

  try {
    await db.delete(tables.session).where(eq(tables.session.user_id, userId));
    console.log("[invalidateUserSessions] All user sessions invalidated");
  } catch (error) {
    console.error(
      "[invalidateUserSessions] Failed to invalidate user sessions",
      error,
    );
    throw error;
  }
}
