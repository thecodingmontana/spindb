import { queryOptions } from "@tanstack/react-query";
import api from "../api";
import { WorkspaceInfoSuccessResponse } from "@repo/shared/zod-schema/workspaces";
import { WorkspaceDatabaseListResponseSchema } from "@repo/shared/zod-schema/databases";
import { WorkspaceWithRole } from "@repo/shared/types/index";

export interface WorkspacesResponse {
  workspaces: WorkspaceWithRole[];
  message: string;
}

export const getWorkspacesQuery = (userId: string) =>
  queryOptions({
    queryKey: ["workspaces", userId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspacesResponse>(
          `/workspaces/${userId}/all`,
        );

        if (!res.data?.workspaces) {
          return [];
        }

        return res.data.workspaces;
      } catch (error) {
        console.error("Error fetching workspaces:", error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspacesServerQuery = (
  userId: string,
  cookieHeader: string,
) =>
  queryOptions({
    queryKey: ["workspaces", userId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspacesResponse>(
          `/workspaces/${userId}/all`,
          {
            headers: { Cookie: cookieHeader },
          },
        );

        if (!res.data?.workspaces) {
          return [];
        }

        return res.data?.workspaces;
      } catch (error) {
        console.error("Error fetching workspaces (server):", error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspaceDatabasesServerQuery = (
  workspaceId: string,
  cookieHeader: string,
) =>
  queryOptions({
    queryKey: ["workspace-databases", workspaceId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceDatabaseListResponseSchema>(
          `/workspaces/${workspaceId}/databases/all`,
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

export const getWorkspaceQuery = (storeId: string) =>
  queryOptions({
    queryKey: ["workspace", storeId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceInfoSuccessResponse>(
          `/workspaces/${storeId}/info`,
        );

        if (!res.data?.workspace) {
          return null;
        }

        return res.data.workspace;
      } catch (error) {
        console.error("Error fetching workspace:", error);
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });

export const getWorkspaceServerQuery = (
  storeId: string,
  cookieHeader: string,
) =>
  queryOptions({
    queryKey: ["workspace", storeId] as const,
    queryFn: async () => {
      try {
        const res = await api.get<WorkspaceInfoSuccessResponse>(
          `/workspaces/${storeId}/info`,
          {
            headers: { Cookie: cookieHeader },
          },
        );

        if (!res.data?.workspace) {
          return null;
        }

        return res.data.workspace;
      } catch (error) {
        console.error("Error fetching workspace (server):", error);
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
