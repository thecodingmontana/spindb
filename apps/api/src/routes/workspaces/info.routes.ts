import * as HttpStatusCodes from "stoker/http-status-codes";
import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import { jsonContent } from "stoker/openapi/helpers";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { getWorkspace } from "@/data-access/workspaces";
import { workspaceInfoResponseSchema } from "@repo/shared/zod-schema/workspaces";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Workspaces"],
    summary: "Get workspace information",
    description:
      "Retrieve detailed information about a specific workspace including its members. The authenticated user must be either the workspace owner or a member to access this information.",
    request: {
      params: z.object({
        workspaceId: z.string().min(16, "workspace ID is required"),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        workspaceInfoResponseSchema,
        "Successfully retrieved workspace information",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Bad Request",
      ),
      [HttpStatusCodes.UNAUTHORIZED]: jsonContent(
        errorResponseSchema,
        "Unauthorized",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        errorResponseSchema,
        "workspace Not Found",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal Server Error",
      ),
    },
  }),
  async (c) => {
    try {
      const { workspaceId } = c.req.valid("param");
      const user = c.get("user");

      if (!workspaceId) {
        return c.json(
          {
            error:
              "We need the workspace ID to fetch workspace info. Please try again.",
          },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      if (!user) {
        return c.json(
          {
            error:
              "You don't have permission to access this account. Please sign in with the correct account.",
          },
          HttpStatusCodes.UNAUTHORIZED,
        );
      }

      const workspace = await getWorkspace(workspaceId);

      // Check if user has access to this workspace (either owner or member)
      const isOwner = workspace.owner_id === user.id;
      const isMember = workspace.members.some(
        (member) => member.user_id === user.id && member.role !== null,
      );

      if (!isOwner && !isMember) {
        return c.json(
          {
            error: "You don't have permission to access this workspace.",
          },
          HttpStatusCodes.UNAUTHORIZED,
        );
      }

      return c.json(
        {
          message: "Workspace information retrieved successfully",
          workspace,
        },
        HttpStatusCodes.OK,
      );
    } catch (error) {
      console.error("Failed to fetch workspace info:", {
        error: error instanceof Error ? error.message : "Unknown error",
      });

      if (error instanceof Error && error.message.includes("couldn't find")) {
        return c.json(
          {
            error: error.message,
          },
          HttpStatusCodes.NOT_FOUND,
        );
      }

      if (error instanceof Error && error.message.includes("required")) {
        return c.json(
          {
            error: error.message,
          },
          HttpStatusCodes.BAD_REQUEST,
        );
      }

      return c.json(
        {
          error: "Failed to fetch workspace info. Please try again!",
        },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
