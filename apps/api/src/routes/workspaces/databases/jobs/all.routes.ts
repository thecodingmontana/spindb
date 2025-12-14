/* eslint-disable @typescript-eslint/no-explicit-any */

import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { db, tables } from "@/database/db";
import { eq, and, desc, count } from "drizzle-orm";
import { JOB_STATUS, JOB_TYPE } from "@/database/schema";

const router = createRouter();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Jobs", "Workspace"],
    summary: "List all jobs in workspace",
    request: {
      params: z.object({
        workspaceId: z.string().min(16, "Workspace ID is required"),
      }),
      query: z.object({
        status: z
          .enum([
            JOB_STATUS.PENDING,
            JOB_STATUS.RUNNING,
            JOB_STATUS.COMPLETED,
            JOB_STATUS.FAILED,
            JOB_STATUS.CANCELLED,
          ])
          .optional()
          .openapi({
            description: "Filter by job status",
            example: "completed",
          }),
        type: z
          .enum([
            JOB_TYPE.DATABASE_CREATE,
            JOB_TYPE.DATABASE_START,
            JOB_TYPE.DATABASE_STOP,
            JOB_TYPE.DATABASE_DELETE,
            JOB_TYPE.BACKUP_CREATE,
            JOB_TYPE.BACKUP_RESTORE,
          ])
          .optional()
          .openapi({
            description: "Filter by job type",
            example: "database_create",
          }),
        databaseId: z.string().optional().openapi({
          description: "Filter by database ID",
          example: "abc123xyz",
        }),
        limit: z.coerce.number().min(0).max(100).default(0).openapi({
          description: "Number of jobs to return (0 = all, max: 100)",
          example: 0,
        }),
        offset: z.coerce.number().min(0).default(0).openapi({
          description: "Number of jobs to skip (default: 0)",
          example: 0,
        }),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({
          jobs: z.array(
            z.object({
              id: z.string(),
              databaseId: z.string().nullable(),
              type: z.string(),
              status: z.string(),
              errorMessage: z.string().nullable(),
              createdAt: z.string(),
              startedAt: z.string().nullable(),
              completedAt: z.string().nullable(),
              metadata: z.record(z.string(), z.any()).optional(),
            }),
          ),
          pagination: z.object({
            total: z.number(),
            limit: z.number(),
            offset: z.number(),
            hasMore: z.boolean(),
          }),
        }),
        "List of jobs with pagination",
      ),
      [HttpStatusCodes.FORBIDDEN]: jsonContent(
        z.object({ error: z.string() }),
        "Not authorized to access this workspace",
      ),
      [HttpStatusCodes.INTERNAL_SERVER_ERROR]: jsonContent(
        z.object({ error: z.string() }),
        "Internal server error",
      ),
    },
  }),
  async (c) => {
    const { workspaceId } = c.req.valid("param");
    const { status, type, databaseId, limit, offset } = c.req.valid("query");
    const userId = c.get("user")?.id;

    try {
      // Verify user has access to workspace
      const membership = await db.query.workspace_members.findFirst({
        where: and(
          eq(tables.workspace_members.workspace_id, workspaceId),
          eq(tables.workspace_members.user_id, userId!),
        ),
      });

      if (!membership) {
        return c.json(
          { error: "Not authorized to access this workspace" },
          HttpStatusCodes.FORBIDDEN,
        );
      }

      // Build query conditions
      const conditions = [eq(tables.job.workspace_id, workspaceId)];

      if (status) {
        conditions.push(eq(tables.job.status, status));
      }

      if (type) {
        conditions.push(eq(tables.job.type, type));
      }

      if (databaseId) {
        conditions.push(eq(tables.job.database_id, databaseId));
      }

      // Build query - apply limit only if > 0
      const baseQuery = db
        .select({
          id: tables.job.id,
          database_id: tables.job.database_id,
          type: tables.job.type,
          status: tables.job.status,
          error_message: tables.job.error_message,
          metadata: tables.job.metadata,
          created_at: tables.job.created_at,
          started_at: tables.job.started_at,
          completed_at: tables.job.completed_at,
        })
        .from(tables.job)
        .where(and(...conditions))
        .orderBy(desc(tables.job.created_at));

      // Apply pagination only if limit > 0
      const jobsQuery =
        limit > 0
          ? baseQuery.limit(limit).offset(offset)
          : baseQuery.offset(offset);

      // Fetch jobs and total count in parallel
      const [jobs, [{ total }]] = await Promise.all([
        jobsQuery,
        db
          .select({ total: count() })
          .from(tables.job)
          .where(and(...conditions)),
      ]);

      return c.json(
        {
          jobs: jobs.map((job) => ({
            id: job.id,
            databaseId: job.database_id,
            type: job.type,
            status: job.status,
            errorMessage: job.error_message,
            createdAt: job.created_at.toISOString(),
            startedAt: job.started_at?.toISOString() ?? null,
            completedAt: job.completed_at?.toISOString() ?? null,
            metadata: job.metadata as Record<string, any> | undefined,
          })),
          pagination: {
            total,
            limit,
            offset,
            hasMore: limit > 0 ? offset + limit < total : false,
          },
        },
        HttpStatusCodes.OK,
      );
    } catch (err) {
      console.error(
        `Error fetching jobs for workspace ${workspaceId}:`,
        (err as Error).message ?? err,
      );
      return c.json(
        { error: "Internal server error" },
        HttpStatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  },
);

export default router;
