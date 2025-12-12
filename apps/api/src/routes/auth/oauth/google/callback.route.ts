import { db } from "@/database/db";
import { createRouter } from "@/lib/create-app";
import { setSession } from "@/lib/session";
import { getAccountByGoogleIdUseCase } from "@/use-cases/accounts";
import type { GoogleUser } from "@repo/shared/types/index";
import {
  createGoogleUserUseCase,
  createSessionMetadata,
} from "@/use-cases/user";
import { googleAuth } from "@/utils/auth";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { createRoute, z } from "@hono/zod-openapi";
import { OAuth2RequestError } from "arctic";
import { eq } from "drizzle-orm";
import { deleteCookie, getCookie } from "hono/cookie";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { env } from "@/env";

const router = createRouter();

const FRONTEND_URL =
  env.NODE_ENV === "production"
    ? "https://spindb.thecodingmontana.com"
    : "http://localhost:3000";

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Auth"],
    summary: "Google OAuth callback",
    description:
      "Handle Google OAuth callback after user authorization. Validates OAuth state, exchanges authorization code for tokens, fetches user profile from Google, creates or updates user account, and establishes an authenticated session before redirecting to the application.",
    request: {
      query: z.object({
        code: z.string(),
        state: z.string(),
      }),
    },
    responses: {
      [HttpStatusCodes.MOVED_TEMPORARILY]: {
        description: "Redirect after successful authentication",
      },
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Bad Request",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal Server Error",
      ),
    },
  }),
  async (c) => {
    try {
      const { code, state } = c.req.valid("query");

      const storedState = getCookie(c, "google_oauth_state") ?? null;
      const codeVerifier = getCookie(c, "google_code_verifier") ?? null;

      if (!storedState || state !== storedState || !codeVerifier) {
        return c.json({ error: "Invalid state or code verifier" }, 400);
      }

      deleteCookie(c, "google_oauth_state");
      deleteCookie(c, "google_code_verifier");
      deleteCookie(c, "google_redirect_uri");

      const tokens = await googleAuth.validateAuthorizationCode(
        code,
        codeVerifier,
      );

      const response = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          headers: {
            Authorization: `Bearer ${tokens.accessToken()}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch user info from Google");
      }

      const googleUser = (await response.json()) as GoogleUser;

      const existingAccount = await getAccountByGoogleIdUseCase(googleUser.sub);

      const headers = Object.fromEntries(c.req.raw.headers.entries());
      const metadata = await createSessionMetadata(headers);

      if (existingAccount) {
        const user = await db.query.user.findFirst({
          where: (table) => eq(table.id, existingAccount.user_id),
        });

        if (!user) {
          throw new Error("User not found for existing account");
        }

        await setSession(c, user.id, metadata);
      } else {
        const newUser = await createGoogleUserUseCase(googleUser);
        await setSession(c, newUser.id, metadata);
      }

      return c.redirect(`${FRONTEND_URL}/onboarding`);
    } catch (error) {
      console.error("Google auth error:", error);

      if (error instanceof OAuth2RequestError) {
        console.log("OAuth2 error:", error.message);
        return c.redirect(`${FRONTEND_URL}/auth/error?message=invalid_code`);
      }

      return c.redirect(
        `${FRONTEND_URL}/auth/error?message=authentication_failed`,
      );
    }
  },
);

export default router;
