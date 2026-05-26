/** eslint-disable @typescript-eslint/no-explicit-any */
import {
  JobBulkRemoveBodySchema,
  type JobBulkRemoveResponse,
} from "@repo/shared/zod-schema/jobs";
import { z } from "zod";
import api from "../api";

export const workspaceJobsBulkRemoveSchema = JobBulkRemoveBodySchema.extend({
  workspaceId: z.string().min(16, "Workspace ID Required!"),
});

export type WorkspaceJobsBulkRemoveSchema = z.infer<
  typeof workspaceJobsBulkRemoveSchema
>;

export const onWorkspaceJobBulkRemoveApiCase = async ({
  workspaceId,
  jobIds,
}: WorkspaceJobsBulkRemoveSchema) => {
  try {
    const res = await api.delete<JobBulkRemoveResponse>(
      `/workspaces/${workspaceId}/databases/jobs/remove/bulk`,
      {
        data: {
          jobIds,
        },
      },
    );

    return res.data;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const errorMessage = error.response
      ? error.response.data.error
      : error.message;
    throw new Error(errorMessage, { cause: error });
  }
};

export const onWorkspaceJobRemoveApiCase = async ({
  workspaceId,
  jobId,
}: {
  workspaceId: string;
  jobId: string;
}) => {
  try {
    const res = await api.delete<JobBulkRemoveResponse>(
      `/workspaces/${workspaceId}/databases/jobs/${jobId}/remove`,
    );

    return res.data;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const errorMessage = error.response
      ? error.response.data.error
      : error.message;
    throw new Error(errorMessage, { cause: error });
  }
};
