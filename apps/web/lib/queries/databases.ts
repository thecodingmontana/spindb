import type { WorkspaceDatabaseListResponseSchema } from "@repo/shared/zod-schema/databases";
import { queryOptions } from "@tanstack/react-query";
import api from "../api";

export const getWorkspaceDatabasesServerQuery = (
  workspaceId: string,
  cookieHeader: string,
  query: {
    limit: number;
  },
) =>
  queryOptions({
    queryKey: ["workspace-databases", workspaceId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceDatabaseListResponseSchema>(
          `/workspaces/${workspaceId}/databases/all?limit=${query.limit}`,
          {
            headers: { Cookie: cookieHeader },
          },
        );

        if (!res.data?.databases) {
          return [];
        }

        return res.data?.databases;
      } catch (error) {
        console.error("Error fetching workspace databases (server):", error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspaceDatabaseQuery = (
  workspaceId: string,
  query: {
    limit: number;
  },
) =>
  queryOptions({
    queryKey: ["workspace-databases", workspaceId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceDatabaseListResponseSchema>(
          `/workspaces/${workspaceId}/databases/all?limit=${query.limit}`,
        );

        if (!res.data?.databases) {
          return [];
        }

        return res.data?.databases;
      } catch (error) {
        console.error("Error fetching workspace databases (client):", error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });
