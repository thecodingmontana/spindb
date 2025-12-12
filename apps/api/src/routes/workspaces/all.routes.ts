import { db, tables } from "@/database/db";
import { createRouter } from "@/lib/create-app";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { eq } from "drizzle-orm";
import type { UserRole } from "@/database/schema";
import { WorkspaceWithRole } from "@repo/shared/types/index";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Workspaces"],
    summary: "Get user workspaces",
    description:
      "Retrieve all workspaces associated with a specific user, including workspaces they own and workspaces where they are a member. Returns unique workspaces with user role information (OWNER or member roles) and deduplicates workspaces where the user has multiple relationships.",
    request: {
      params: z.object({
        userId: z.string().min(16, "User ID is required"),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          message: z.string(),
          workspaces: z.array(
            z.object({
              id: z.string(),
              name: z.string(),
              created_at: z.string(),
              updated_at: z.string().nullable(),
              image_url: z.string(),
              invite_code: z.string(),
              user_id: z.string(),
              role: z.string(),
            }),
          ),
        }),
        "Successfully fetched workspaces",
      ),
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
      const { userId } = c.req.valid("param");

      const ownedWorkspaces = await db.query.workspace.findMany({
        where: (s, { eq }) => eq(s.owner_id, userId),
      });

      const ownedWithRole: WorkspaceWithRole[] = ownedWorkspaces.map((s) => ({
        id: s.id,
        name: s.name,
        created_at: s.created_at,
        updated_at: s.updated_at,
        user_id: userId,
        role: "OWNER" as UserRole,
        image_url: s.image_url,
        invite_code: s.invite_code,
      }));

      const memberStores = await db
        .select({
          id: tables.workspace.id,
          name: tables.workspace.name,
          created_at: tables.workspace.created_at,
          updated_at: tables.workspace.updated_at,
          user_id: tables.workspace_members.user_id,
          role: tables.workspace_members.role,
          invite_code: tables.workspace.invite_code,
          image_url: tables.workspace.image_url,
        })
        .from(tables.workspace_members)
        .innerJoin(
          tables.workspace,
          eq(tables.workspace.id, tables.workspace_members.workspace_id),
        )
        .where(eq(tables.workspace_members.user_id, userId));

      const memberWorkspacesWithRole: WorkspaceWithRole[] = memberStores
        .filter((s) => s.role !== null)
        .map((s) => ({
          ...s,
          role: s.role as UserRole,
        }));

      const allWorkspaces = [...ownedWithRole, ...memberWorkspacesWithRole];
      const uniqueWorkspaces = Array.from(
        new Map(allWorkspaces.map((s) => [s.id, s])).values(),
      );

      return c.json(
        {
          message: "Successfully fetched all users workspaces!",
          workspaces: uniqueWorkspaces,
        },
        HttpStatusCodes.OK,
      );
    } catch {
      return c.json(
        {
          error: "Failed to get all users workspaces. Please try again!",
        },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
