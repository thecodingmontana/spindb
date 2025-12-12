import { createRoute } from "@hono/zod-openapi";
import { getCookie } from "hono/cookie";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { createRouter } from "@/lib/create-app";
import {
  deleteSessionTokenCookie,
  invalidateSession,
  validateSessionToken,
} from "@/lib/session";
import {
  errorResponseSchema,
  successResponseSchema,
} from "@repo/shared/zod-schema/index";

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Auth"],
    summary: "Sign out",
    description:
      "Sign out the currently authenticated user by invalidating their session and clearing the session cookie. Requires an active session token.",
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        successResponseSchema,
        "Signout successful",
      ),
      [HttpStatusCodes.UNAUTHORIZED]: jsonContent(
        errorResponseSchema,
        "No active session",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Server error",
      ),
    },
  }),
  async (c) => {
    try {
      const token = getCookie(c, "session");

      if (!token) {
        return c.json(
          { error: "No active session found" },
          HttpStatusCodes.UNAUTHORIZED,
        );
      }

      const { session } = await validateSessionToken(token);

      if (!session) {
        deleteSessionTokenCookie(c, "session");
        return c.json(
          { error: "Invalid or expired session" },
          HttpStatusCodes.UNAUTHORIZED,
        );
      }

      await invalidateSession(session.id);
      deleteSessionTokenCookie(c, "session");

      return c.json({ message: "Successfully signed out" }, HttpStatusCodes.OK);
    } catch {
      return c.json(
        { error: "Failed to sign out. Please try again." },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
