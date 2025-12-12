import { env } from "@/env";
import { createRouter } from "@/lib/create-app";
import { googleAuth } from "@/utils/auth";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { createRoute, z } from "@hono/zod-openapi";
import { generateCodeVerifier, generateState } from "arctic";
import { setCookie } from "hono/cookie";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";

const router = createRouter();

const MAX_COOKIE_AGE_SECONDS = 60 * 10;

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Auth"],
    summary: "Initialize Google OAuth",
    description:
      "Initialize Google OAuth authentication flow. Generates OAuth state and code verifier, sets secure cookies, and redirects to Google's authorization page. Supports optional redirect URI for post-authentication navigation.",
    request: {
      query: z.object({
        redirect_uri: z.string().optional(),
      }),
    },
    responses: {
      [HttpStatusCodes.MOVED_TEMPORARILY]: {
        description: "Redirect to Google OAuth",
      },
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal Server Error",
      ),
    },
  }),
  async (c) => {
    try {
      const { redirect_uri } = c.req.valid("query");
      const redirectUri = redirect_uri || "/";

      const state = generateState();
      const codeVerifier = generateCodeVerifier();

      const authorizationInfo = googleAuth.createAuthorizationURL(
        state,
        codeVerifier,
        ["profile", "email"],
      );

      setCookie(c, "google_oauth_state", state, {
        path: "/",
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: MAX_COOKIE_AGE_SECONDS,
      });

      setCookie(c, "google_code_verifier", codeVerifier, {
        path: "/",
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: MAX_COOKIE_AGE_SECONDS,
      });

      setCookie(c, "google_redirect_uri", redirectUri, {
        path: "/",
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: MAX_COOKIE_AGE_SECONDS,
      });

      return c.redirect(authorizationInfo.toString());
    } catch {
      return c.json(
        {
          error: "Failed to initialize OAuth flow",
        },
        500,
      );
    }
  },
);

export default router;
