import type { Context, Next } from "hono";
import { deleteCookie, getCookie } from "hono/cookie";
import { setSessionTokenCookie, validateSessionToken } from "../lib/session";
import type { User, Session } from "@repo/shared/types/index";

export type AuthContext = {
  Variables: {
    user: User | null;
    session: Session | null;
  };
};

export async function authMiddleware(c: Context<AuthContext>, next: Next) {
  console.log("[authMiddleware] Starting authentication check");

  const token = getCookie(c, "session");
  console.log("[authMiddleware] Token:", token ? "present" : "missing");

  if (!token) {
    console.log("[authMiddleware] No token found");
    c.set("user", null);
    c.set("session", null);
    return next();
  }

  try {
    const { session, user } = await validateSessionToken(token);
    console.log("[authMiddleware] Validation result:", {
      hasSession: !!session,
      hasUser: !!user,
    });

    if (session === null) {
      console.log("[authMiddleware] Invalid session, deleting cookie");
      deleteCookie(c, "session");
      c.set("user", null);
      c.set("session", null);
      return next();
    }

    setSessionTokenCookie(c, token, session.expires_at, "session");

    c.set("user", user);
    c.set("session", session);
    console.log("[authMiddleware] Authentication successful");
    return next();
  } catch (error) {
    console.error("[authMiddleware] Error during authentication:", error);
    deleteCookie(c, "session");
    c.set("user", null);
    c.set("session", null);
    return next();
  }
}

export async function requireAuth(c: Context<AuthContext>, next: Next) {
  console.log("[requireAuth] Checking if user is authenticated");
  const user = c.get("user");

  if (!user) {
    console.log("[requireAuth] User not authenticated");
    return c.json({ error: "Unauthorized" }, 401);
  }

  console.log("[requireAuth] User authenticated:", user.id);
  await next();
}
