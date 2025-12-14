import ConsoleLayoutWrapper from "@/components/workspace/console/console-layout-wrapper";
import { getServerSession } from "@/lib/auth";
import {
  getWorkspaceServerQuery,
  getWorkspacesServerQuery,
} from "@/lib/queries/workspaces";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const getSessionData = cache(async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const serverSessionData = await getServerSession(cookieHeader);
  return { ...serverSessionData, cookieHeader };
});

const getWorkspaceConsoleData = cache(async (workspaceId: string) => {
  const { session, user, cookieHeader } = await getSessionData();

  if (!session) {
    return {
      session: null,
      user: null,
      workspaces: null,
      workspace: null,
      queryClient: null,
      cookieHeader: null,
    };
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  });

  const workspaces = await queryClient.fetchQuery(
    getWorkspacesServerQuery(session.user_id, cookieHeader, {
      limit: 0,
    }),
  );

  const workspace = await queryClient.fetchQuery(
    getWorkspaceServerQuery(workspaceId, cookieHeader),
  );

  // If no workspace found, return early
  if (!workspace) {
    queryClient.setQueryData(["session"], session);
    return {
      session,
      user,
      workspace: null,
      queryClient,
      cookieHeader,
      workspaces,
    };
  }

  queryClient.setQueryData(["session"], session);

  // FIX: Return workspace here!
  return {
    session,
    workspaces,
    workspace, // <-- This was missing!
    queryClient,
    user,
    cookieHeader,
  };
});

export default async function WorkspaceConsoleLayout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ workspaceId: string }>;
  }>,
) {
  const params = await props.params;
  const workspaceId = params.workspaceId;
  const data = await getWorkspaceConsoleData(workspaceId);

  if (!data.session) {
    redirect("/auth/signin");
  }

  const { workspace, workspaces, queryClient, user } = data;

  if (!workspace) {
    redirect("/onboarding");
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient!)}>
      <ConsoleLayoutWrapper
        user={user!}
        workspaces={workspaces}
        currentWorkspace={workspace}
      >
        {props.children}
      </ConsoleLayoutWrapper>
    </HydrationBoundary>
  );
}
