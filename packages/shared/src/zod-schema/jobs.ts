import { z } from "zod";

export interface DatabaseLog {
  id: string;
  message: string;
  level: string;
  timestamp: string;
}

export const JobStatusResponseSchema = z.object({
  jobId: z.string(),
  databaseId: z.string().nullable(),
  type: z.string(),
  status: z.string(),
  progress: z.number().optional(),
  error: z.string().optional().nullable(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  logs: z.array(
    z.object({
      id: z.string(),
      message: z.string(),
      level: z.string(),
      timestamp: z.string(),
    }),
  ),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const JobSchema = z.object({
  id: z.string(),
  databaseId: z.string().nullable(),
  type: z.string(),
  status: z.string(),
  errorMessage: z.string().nullable(),
  createdAt: z.string(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const JobsListResponse = z.object({
  jobs: z.array(JobSchema),
});

export type WorkspaceJobsListResponse = z.infer<typeof JobsListResponse>;
export type WorkspaceJob = z.infer<typeof JobSchema>;
export type JobStatusResponse = z.infer<typeof JobStatusResponseSchema>;
