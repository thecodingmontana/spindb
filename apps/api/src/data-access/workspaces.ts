import { db, tables } from "@/database/db";
import { UserRole } from "@/database/schema";
import { eq } from "drizzle-orm";
import { WorkspaceWithRole } from "@repo/shared/types/index";
import { generateNanoId } from "@repo/db/schema/utils";

export const createWorkspace = async ({
  user_id,
  image_url,
  name,
}: {
  user_id: string;
  name: string;
  image_url: string;
}) => {
  try {
    const user = await db.query.user.findFirst({
      where: (table) => eq(table.id, user_id),
    });

    if (!user) {
      throw new Error(
        "We couldn't find your account. Please sign in again and try creating your workspace.",
      );
    }

    return createWorkspaceWithMember(user_id, image_url, name);
  } catch (error) {
    console.error("Store creation failed:", {
      user_id,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    if (
      error instanceof Error &&
      (error.message.includes("couldn't") || error.message.includes("don't"))
    ) {
      throw error;
    }

    if (error instanceof Error) {
      if (
        error.message.includes("duplicate") ||
        error.message.includes("unique")
      ) {
        throw new Error(
          "A workspace with this information already exists. Please try again or contact support.",
          { cause: error },
        );
      }

      if (
        error.message.includes("foreign key") ||
        error.message.includes("constraint")
      ) {
        throw new Error(
          "We couldn't link the workspace to your account. Please try again or contact support.",
          { cause: error },
        );
      }

      if (
        error.message.includes("timeout") ||
        error.message.includes("connection")
      ) {
        throw new Error(
          "We're having trouble connecting to our servers. Please check your internet connection and try again.",
          { cause: error },
        );
      }
    }

    throw new Error(
      "We couldn't create your workspace at this time. Please try again, and if the problem continues, contact our support team.",
      { cause: error },
    );
  }
};

async function createWorkspaceWithMember(
  user_id: string,
  image_url: string,
  name: string,
) {
  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .insert(tables.workspace)
      .values({
        name,
        owner_id: user_id,
        image_url,
        invite_code: generateNanoId(),
      })
      .returning();

    if (!workspace) {
      throw new Error(
        "We couldn't create your workspace. Please try again in a few moments.",
      );
    }

    const [storeMember] = await tx
      .insert(tables.workspace_members)
      .values({
        workspace_id: workspace.id,
        user_id,
        role: UserRole.OWNER,
      })
      .returning();

    if (!storeMember) {
      throw new Error(
        "Your workspace was created but we couldn't set you as the owner. Please contact support for assistance.",
      );
    }

    return workspace;
  });
}

export const getWorkspaces = async (
  userId: string,
): Promise<WorkspaceWithRole[]> => {
  try {
    const user = await db.query.user.findFirst({
      where: (table) => eq(table.id, userId),
    });

    if (!user) {
      throw new Error("We couldn't find your account. Please sign in again.");
    }

    const ownedWorkspaces = await db.query.workspace.findMany({
      where: (s, { eq }) => eq(s.owner_id, userId),
    });

    const ownedWithRole: WorkspaceWithRole[] = ownedWorkspaces.map((s) => ({
      id: s.id,
      name: s.name,
      created_at: s.created_at,
      updated_at: s.updated_at,
      user_id: userId,
      role: UserRole.OWNER,
      image_url: s.image_url,
      invite_code: s.invite_code,
    }));

    const memberWorkspaces = await db
      .select({
        id: tables.workspace.id,
        name: tables.workspace.name,
        created_at: tables.workspace.created_at,
        updated_at: tables.workspace.updated_at,
        user_id: tables.workspace_members.user_id,
        role: tables.workspace_members.role,
        image_url: tables.workspace.image_url,
        invite_code: tables.workspace.invite_code,
      })
      .from(tables.workspace_members)
      .innerJoin(
        tables.workspace,
        eq(tables.workspace.id, tables.workspace_members.workspace_id),
      )
      .where(eq(tables.workspace_members.user_id, userId));

    const memberWorkspacesWithRole: WorkspaceWithRole[] = memberWorkspaces
      .filter((s) => s.role !== null)
      .map((s) => ({
        ...s,
        role: s.role as UserRole,
      }));

    const allWorkspaces = [...ownedWithRole, ...memberWorkspacesWithRole];
    const uniqueWorkspaces = Array.from(
      new Map(allWorkspaces.map((s) => [s.id, s])).values(),
    );

    return uniqueWorkspaces;
  } catch (error) {
    if (error instanceof Error && error.message.includes("couldn't")) {
      throw error;
    }

    if (
      error instanceof Error &&
      (error.message.includes("timeout") ||
        error.message.includes("connection"))
    ) {
      throw new Error(
        "We're having trouble loading your workspaces. Please check your internet connection and try again.",
        { cause: error },
      );
    }

    throw new Error(
      "We couldn't load your stores at this time. Please refresh the page and try again.",
      { cause: error },
    );
  }
};

export const getWorkspace = async (workspaceId: string) => {
  try {
    if (!workspaceId) {
      throw new Error(
        "Workspace ID is required to retrieve workspace information.",
      );
    }

    const workspace = await db.query.workspace.findFirst({
      where: (table) => eq(table.id, workspaceId),
      with: {
        members: true,
      },
    });

    if (!workspace) {
      throw new Error(
        "We couldn't find this workspace. It may have been deleted or you may not have access to it.",
      );
    }

    return workspace;
  } catch (error) {
    if (error instanceof Error && error.message.includes("couldn't")) {
      throw error;
    }

    if (
      error instanceof Error &&
      (error.message.includes("timeout") ||
        error.message.includes("connection"))
    ) {
      throw new Error(
        "We're having trouble connecting to our servers. Please check your internet connection and try again.",
        { cause: error },
      );
    }

    throw new Error(
      "We couldn't load this workspace. Please try again or contact support if the problem continues.",
      { cause: error },
    );
  }
};
