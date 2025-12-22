import { z } from "zod";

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
