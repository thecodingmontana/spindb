import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import JobStatusActivity from "@/components/workspace/console/jobs/job-status-activity";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceJobStatusServerQuery } from "@/lib/queries/jobs";

const getSessionData = cache(async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const serverSessionData = await getServerSession(cookieHeader);
  return { ...serverSessionData, cookieHeader };
});

const getWorkspaceJobStatusData = cache(
  async (workspaceId: string, jobId: string) => {
    const { session, cookieHeader } = await getSessionData();

    if (!session) {
      return {
        session: null,
        job: null,
        queryClient: null,
      };
    }

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 0, // Always refetch on mount
        },
      },
    });

    const job = await queryClient.fetchQuery(
      getWorkspaceJobStatusServerQuery(workspaceId, jobId, cookieHeader),
    );

    return {
      session,
      job,
      queryClient,
      cookieHeader,
    };
  },
);

export default async function WorkspaceSingleJobActivityPage(props: {
  params: Promise<{ workspaceId: string; jobId: string }>;
}) {
  const params = await props.params;

  const data = await getWorkspaceJobStatusData(
    params.workspaceId,
    params.jobId,
  );

  if (!data.session) {
    redirect("/auth/signin");
  }

  if (!data.job) {
    redirect(`/workspaces/${params.workspaceId}/console/jobs/list`);
  }

  const { queryClient } = data;

  return (
    <HydrationBoundary state={dehydrate(queryClient!)}>
      <JobStatusActivity />
    </HydrationBoundary>
  );
}
