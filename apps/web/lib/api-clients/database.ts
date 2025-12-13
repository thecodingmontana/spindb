/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  CreateDatabaseBodyWithNameSchema,
  WorkspaceDatabaseCreateResponseSchema,
} from "@repo/shared/zod-schema/databases";
import api from "../api";
import { z } from "zod";

export const createWorkspaceDatabaseSchema =
  CreateDatabaseBodyWithNameSchema.extend({
    workspaceId: z.string().min(16, "Workspace ID Required!"),
  });

type CreateWorkspaceDatabase = z.infer<typeof createWorkspaceDatabaseSchema>;

export const createWorkspaceDatabaseApiCase = async ({
  workspaceId,
  name,
  version,
  config,
  type,
}: CreateWorkspaceDatabase) => {
  try {
    const res = await api.post<WorkspaceDatabaseCreateResponseSchema>(
      `/workspaces/${workspaceId}/databases/create`,
      {
        name,
        version,
        config,
        type,
      },
    );

    return res.data;
  } catch (error: any) {
    const errorMessage = error.response
      ? error.response.data.error
      : error.message;
    throw new Error(errorMessage);
  }
};
