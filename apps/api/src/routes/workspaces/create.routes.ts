import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { createWorkspace } from "@/data-access/workspaces";
import { createWorkspaceResponseSchema } from "@repo/shared/zod-schema/workspaces";

const router = createRouter();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Workspaces"],
    summary: "Create new workspace",
    description:
      "Create a new workspace for the authenticated user. The user is automatically added as the workspace owner.",
    responses: {
      [HttpStatusCodes.CREATED]: jsonContent(
        createWorkspaceResponseSchema,
        "Successfully created workspace",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Bad Request",
      ),
      [HttpStatusCodes.UNAUTHORIZED]: jsonContent(
        errorResponseSchema,
        "Unauthorized",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal Server Error",
      ),
    },
    request: {
      body: jsonContentRequired(
        z.object({
          name: z
            .string()
            .min(1, "Workspace name is required")
            .max(200, "Workspace name must be 200 characters or less"),
          image_url: z.url("Please provide a valid image URL"),
        }),
        "Workspace creation parameters",
      ),
    },
  }),
  async (c) => {
    try {
      const { name, image_url } = c.req.valid("json");
      const user = c.get("user")!; // Non-null assertion safe - requireAuth middleware guarantees user exists

      const workspace = await createWorkspace({
        name,
        image_url,
        user_id: user.id,
      });

      return c.json(
        {
          message: "Workspace created successfully.",
          data: workspace,
        },
        HttpStatusCodes.CREATED,
      );
    } catch (err) {
      if (err instanceof Error) {
        return c.json(
          {
            error: err.message,
          },
          HttpStatusCodes.INTERNAL_SERVER_ERROR,
        );
      }
      return c.json(
        {
          error: "An error occurred while creating the workspace.",
        },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
