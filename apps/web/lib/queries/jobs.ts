import type {
  JobStatusResponse,
  WorkspaceJobsListResponse,
} from "@repo/shared/zod-schema/jobs";
import { queryOptions } from "@tanstack/react-query";
import api from "../api";

export const getWorkspaceJobsServerQuery = (
  workspaceId: string,
  cookieHeader: string,
  query: {
    limit: number;
  },
) =>
  queryOptions({
    queryKey: ["workspace-jobs", workspaceId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceJobsListResponse>(
          `/workspaces/${workspaceId}/databases/jobs/all?limit=${query.limit}`,
          {
            headers: { Cookie: cookieHeader },
          },
        );

        if (!res.data?.jobs) {
          return [];
        }

        return res.data?.jobs;
      } catch (error) {
        console.error("Error fetching workspace jobs (server):", error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspaceJobsQuery = (
  workspaceId: string,
  query: {
    limit: number;
  },
) =>
  queryOptions({
    queryKey: ["workspace-jobs", workspaceId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceJobsListResponse>(
          `/workspaces/${workspaceId}/databases/jobs/all?limit=${query.limit}`,
        );

        if (!res.data?.jobs) {
          return [];
        }

        return res.data?.jobs;
      } catch (error) {
        console.error("Error fetching workspace jobs (client):", error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspaceJobStatusServerQuery = (
  workspaceId: string,
  jobId: string,
  cookieHeader: string,
) =>
  queryOptions({
    queryKey: ["workspace-job-status", workspaceId, jobId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<JobStatusResponse>(
          `/workspaces/${workspaceId}/databases/jobs/${jobId}/status`,
          {
            headers: { Cookie: cookieHeader },
          },
        );

        if (!res.data) {
          return null;
        }

        return res.data;
      } catch (error) {
        console.error("Error fetching workspace job status (server):", error);
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspaceJobStatusQuery = (
  workspaceId: string,
  jobId: string,
) =>
  queryOptions({
    queryKey: ["workspace-job-status", workspaceId, jobId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<JobStatusResponse>(
          `/workspaces/${workspaceId}/databases/jobs/${jobId}/status`,
        );

        if (!res.data) {
          return null;
        }

        return res.data;
      } catch (error) {
        console.error("Error fetching workspace job status (client):", error);
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
