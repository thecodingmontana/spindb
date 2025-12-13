// src/routes/databases/create.routes.ts
import { createRouter } from "@/lib/create-app";
import { CreateDatabaseBodySchema } from "@/types";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import { databaseQueue } from "@/lib/queue";
import { eq, and } from "drizzle-orm";
import { db } from "@/database/db";
import {
  database,
  workspace_members,
  DATABASE_STATUS,
  DATABASE_TYPE,
} from "@/database/schema";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import { DatabaseCreateResponseSchema } from "@repo/shared/zod-schema/databases";
import { WorkspaceIdParamSchema } from "@repo/shared/zod-schema/workspaces";

const router = createRouter();

// Schema for body - name is required, workspace_id comes from param
const CreateDatabaseBodyWithNameSchema = CreateDatabaseBodySchema.extend({
  name: z.string().min(1, "Database name is required").max(200),
});

// Map API type values to database enum values
function mapToDatabaseType(
  type: "mysql" | "postgres" | "mongo" | "redis",
): DATABASE_TYPE {
  const typeMap: Record<string, DATABASE_TYPE> = {
    mysql: DATABASE_TYPE.MYSQL,
    postgres: DATABASE_TYPE.POSTGRES,
    mongo: DATABASE_TYPE.MONGODB,
    redis: DATABASE_TYPE.REDIS,
  };
  return typeMap[type];
}

// Cleanup function to update database status and cancel job on failure
async function cleanupOnError(databaseId: string, jobId?: string) {
  try {
    // Update database status to failed
    await db
      .update(database)
      .set({ status: DATABASE_STATUS.FAILED })
      .where(eq(database.id, databaseId));

    // Try to remove the job from queue if it exists
    if (jobId) {
      try {
        const job = await databaseQueue.getJob(jobId);
        if (job) {
          await job.remove();
          console.log(`[Cleanup] Removed job ${jobId} from queue`);
        }
      } catch (jobError) {
        console.error(`[Cleanup] Failed to remove job ${jobId}:`, jobError);
      }
    }

    console.log(`[Cleanup] Marked database ${databaseId} as failed`);
  } catch (cleanupError) {
    console.error(
      `[Cleanup] Failed to cleanup database ${databaseId}:`,
      cleanupError,
    );
  }
}

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases", "Workspace"],
    summary: "Create a new database container in workspace",
    request: {
      params: WorkspaceIdParamSchema,
      body: jsonContentRequired(
        CreateDatabaseBodyWithNameSchema,
        "Database creation parameters",
      ),
    },
    responses: {
      [HttpStatusCodes.ACCEPTED]: jsonContent(
        DatabaseCreateResponseSchema,
        "Database creation started",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        errorResponseSchema,
        "Not authorized to create database in this workspace",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        errorResponseSchema,
        "Invalid parameters",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        errorResponseSchema,
        "Internal server error during database creation",
      ),
    },
  }),
  async (c) => {
    const { workspaceId } = c.req.valid("param");
    const body = c.req.valid("json");
    const userId = c.get("user")?.id;

    let dbRecord: { id: string } | null = null;
    let jobId: string | null = null;

    try {
      // Verify user has access to workspace
      const membership = await db.query.workspace_members.findFirst({
        where: and(
          eq(workspace_members.workspace_id, workspaceId),
          eq(workspace_members.user_id, userId!),
        ),
      });

      if (!membership) {
        return c.json(
          { error: "Not authorized to create database in this workspace" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Map the API type to database enum type
      const dbType = mapToDatabaseType(body.type);

      // Create database record first
      const [createdDbRecord] = await db
        .insert(database)
        .values({
          workspace_id: workspaceId,
          name: body.name,
          type: dbType,
          version: body.version || "latest",
          status: DATABASE_STATUS.CREATING,
        })
        .returning();

      dbRecord = createdDbRecord;

      // Generate job ID
      jobId = `db-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

      // Add job to queue with database ID
      await databaseQueue.add(
        "create-database",
        {
          ...body,
          workspaceId,
          databaseId: dbRecord.id,
          config: {
            database: body.name,
          },
        },
        {
          jobId,
          attempts: 4,
          backoff: {
            type: "exponential",
            delay: 2000,
          },
        },
      );

      // Update job_id in database record
      await db
        .update(database)
        .set({ job_id: jobId })
        .where(eq(database.id, dbRecord.id));

      return c.json(
        {
          id: dbRecord.id,
          jobId,
          status: "creating",
          message: "Database creation started",
          statusUrl: `/api/databases/status/${jobId}`,
        },
        HttpStatusCodes.ACCEPTED,
      );
    } catch (error) {
      console.error("[CreateDatabase] Error:", error);

      // Cleanup if we created a database record
      if (dbRecord?.id) {
        await cleanupOnError(dbRecord.id, jobId ?? undefined);
      }

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";

      return c.json(
        { error: `Failed to create database: ${errorMessage}` },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
