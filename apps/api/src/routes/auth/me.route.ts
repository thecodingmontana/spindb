import { createRouter } from "@/lib/create-app";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { UserSchemaWithNoPassword } from "@repo/shared/zod-schema/user";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { requireAuth } from "@/middlewares/auth";

const router = createRouter();

router.use("*", requireAuth);

const SessionSchema = z.object({
  id: z.string(),
  expires_at: z.date(),
  user_id: z.string(),
  two_factor_verified: z.boolean(),
});

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Auth"],
    summary: "Get authenticated user",
    description:
      "Retrieve the currently authenticated user details along with their active session information. Requires a valid authentication token.",
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          message: z.string(),
          user: UserSchemaWithNoPassword,
          session: SessionSchema.nullable(),
        }),
        "Active user",
      ),
      [HttpStatusCodes.UNAUTHORIZED]: jsonContent(
        errorResponseSchema,
        "Unauthorized",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Server error",
      ),
    },
  }),
  (c) => {
    try {
      const user = c.get("user");
      const session = c.get("session");

      if (!user) {
        return c.json({ error: "Unauthorized" }, HttpStatusCodes.UNAUTHORIZED);
      }

      return c.json(
        { message: "Successfully retrieved authenticated user", user, session },
        HttpStatusCodes.OK,
      );
    } catch {
      return c.json(
        { error: "Failed to retrieve authenticated user. Please try again." },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
