import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import JobsWrapper from "@/components/workspace/console/jobs/jobs-wrapper";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceJobsServerQuery } from "@/lib/queries/jobs";

const getSessionData = cache(async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const serverSessionData = await getServerSession(cookieHeader);
  return { ...serverSessionData, cookieHeader };
});

const getWorkspaceJobsData = cache(async (workspaceId: string) => {
  const { session, cookieHeader } = await getSessionData();

  if (!session) {
    return {
      session: null,
      jobs: null,
      queryClient: null,
    };
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  });

  const jobs = await queryClient.fetchQuery(
    getWorkspaceJobsServerQuery(workspaceId, cookieHeader, {
      limit: 0,
    }),
  );

  return {
    session,
    jobs,
    queryClient,
    cookieHeader,
  };
});

export default async function JobsLayout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ workspaceId: string }>;
  }>,
) {
  const params = await props.params;
  const workspaceId = params.workspaceId;

  const data = await getWorkspaceJobsData(workspaceId);

  if (!data.session) {
    redirect("/auth/signin");
  }

  const { queryClient, jobs } = data;

  return (
    <HydrationBoundary state={dehydrate(queryClient!)}>
      <JobsWrapper jobs={jobs}>{props.children}</JobsWrapper>
    </HydrationBoundary>
  );
}
