import type { WorkspaceJobsListResponse } from "@repo/shared/zod-schema/jobs";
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
