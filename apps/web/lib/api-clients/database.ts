/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  CreateDatabaseBodyWithNameSchema,
  type WorkspaceDatabaseCreateResponseSchema,
} from "@repo/shared/zod-schema/databases";
import { z } from "zod";
import api from "../api";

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
