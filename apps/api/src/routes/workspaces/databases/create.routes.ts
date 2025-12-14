// src/routes/databases/create.routes.ts
import { createRouter } from "@/lib/create-app";
import { createRoute } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent, jsonContentRequired } from "stoker/openapi/helpers";
import { databaseQueue } from "@/lib/queue";
import { eq, and } from "drizzle-orm";
import { db } from "@/database/db";
import {
  database,
  workspace_members,
  job,
  DATABASE_STATUS,
  DATABASE_TYPE,
  JOB_STATUS,
  JOB_TYPE,
} from "@/database/schema";
import { errorResponseSchema } from "@repo/shared/zod-schema/index";
import {
  CreateDatabaseBodyWithNameSchema,
  DatabaseCreateResponseSchema,
} from "@repo/shared/zod-schema/databases";
import { WorkspaceIdParamSchema } from "@repo/shared/zod-schema/workspaces";

const router = createRouter();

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

// Cleanup function to update database status, job status, and cancel queue job on failure
async function cleanupOnError(
  databaseId: string,
  jobRecordId: string,
  queueJobId?: string,
) {
  try {
    // Update database status to failed
    await db
      .update(database)
      .set({ status: DATABASE_STATUS.FAILED })
      .where(eq(database.id, databaseId));

    // Update job record status to failed
    await db
      .update(job)
      .set({
        status: JOB_STATUS.FAILED,
        completed_at: new Date(),
        error_message: "Job initialization failed",
      })
      .where(eq(job.id, jobRecordId));

    // Try to remove the job from queue if it exists
    if (queueJobId) {
      try {
        const queueJob = await databaseQueue.getJob(queueJobId);
        if (queueJob) {
          await queueJob.remove();
          console.log(`[Cleanup] Removed queue job ${queueJobId}`);
        }
      } catch (jobError) {
        console.error(
          `[Cleanup] Failed to remove queue job ${queueJobId}:`,
          jobError,
        );
      }
    }

    console.log(
      `[Cleanup] Marked database ${databaseId} and job ${jobRecordId} as failed`,
    );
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
    let jobRecord: { id: string } | null = null;
    let queueJobId: string | null = null;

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

      // Create job record
      const [createdJobRecord] = await db
        .insert(job)
        .values({
          workspace_id: workspaceId,
          database_id: dbRecord.id,
          type: JOB_TYPE.DATABASE_CREATE,
          status: JOB_STATUS.PENDING,
          metadata: {
            databaseType: body.type,
            version: body.version || "latest",
            name: body.name,
          },
        })
        .returning();

      jobRecord = createdJobRecord;

      // Generate queue job ID
      queueJobId = `db-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

      // Add job to queue with database ID and job record ID
      await databaseQueue.add(
        "create-database",
        {
          ...body,
          workspaceId,
          databaseId: dbRecord.id,
          jobRecordId: jobRecord.id,
          config: {
            database: body.name,
          },
        },
        {
          jobId: queueJobId,
          attempts: 4,
          backoff: {
            type: "exponential",
            delay: 2000,
          },
        },
      );

      // Update job record with queue job ID and mark as running
      await db
        .update(job)
        .set({
          status: JOB_STATUS.RUNNING,
          started_at: new Date(),
          metadata: {
            ...createdJobRecord.metadata,
            queueJobId,
          },
        })
        .where(eq(job.id, jobRecord.id));

      return c.json(
        {
          id: dbRecord.id,
          jobId: jobRecord.id,
          status: "creating",
          message: "Database creation started",
          statusUrl: `/api/jobs/${jobRecord.id}`,
        },
        HttpStatusCodes.ACCEPTED,
      );
    } catch (error) {
      console.error("[CreateDatabase] Error:", error);

      // Cleanup if we created a database record and job record
      if (dbRecord?.id && jobRecord?.id) {
        await cleanupOnError(
          dbRecord.id,
          jobRecord.id,
          queueJobId ?? undefined,
        );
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
