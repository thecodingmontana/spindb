// src/lib/database-helpers.ts
import { db } from "@/database/db";
import { database, workspace_members } from "@/database/schema";
import { eq, and } from "drizzle-orm";
import Dockerode from "dockerode";

// Shared Docker instance
export const docker = new Dockerode();

// Helper function to verify user has access to the database
export async function verifyDatabaseAccess(
  workspaceId: string,
  databaseId: string,
  userId: string,
) {
  const dbRecord = await db.query.database.findFirst({
    where: and(
      eq(database.workspace_id, workspaceId),
      eq(database.id, databaseId),
    ),
  });

  if (!dbRecord) {
    return null;
  }

  // Check if user is a member of the workspace
  const membership = await db.query.workspace_members.findFirst({
    where: and(
      eq(workspace_members.workspace_id, workspaceId),
      eq(workspace_members.user_id, userId),
    ),
  });

  if (!membership) {
    return null;
  }

  return dbRecord;
}

// Helper to handle Docker errors and return appropriate status code
export function isDockerNotFoundError(error: unknown): boolean {
  if (error instanceof Error && "statusCode" in error) {
    const dockerError = error as Error & { statusCode: number };
    return dockerError.statusCode === 404;
  }
  return false;
}

// Helper to extract error message
export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error occurred";
}
