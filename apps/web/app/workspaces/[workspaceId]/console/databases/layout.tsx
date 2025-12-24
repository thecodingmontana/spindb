import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import DatabasesWrapper from "@/components/workspace/console/databases/databases-wrapper";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceDatabasesServerQuery } from "@/lib/queries/databases";

const getSessionData = cache(async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const serverSessionData = await getServerSession(cookieHeader);
  return { ...serverSessionData, cookieHeader };
});

const getWorkspaceDatabasesData = cache(async (workspaceId: string) => {
  const { session, cookieHeader } = await getSessionData();

  if (!session) {
    return {
      session: null,
      databases: null,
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

  const databases = await queryClient.fetchQuery(
    getWorkspaceDatabasesServerQuery(workspaceId, cookieHeader, {
      limit: 0,
    }),
  );

  return {
    session,
    databases,
    queryClient,
    cookieHeader,
  };
});

export default async function DatabasesLayout(
  props: Readonly<{
    children: React.ReactNode;
    params: Promise<{ workspaceId: string }>;
  }>,
) {
  const { workspaceId } = await props.params;
  const data = await getWorkspaceDatabasesData(workspaceId);

  if (!data.session) {
    redirect("/auth/signin");
  }

  const { queryClient, databases } = data;

  return (
    <HydrationBoundary state={dehydrate(queryClient!)}>
      <DatabasesWrapper databases={databases}>
        {props.children}
      </DatabasesWrapper>
    </HydrationBoundary>
  );
}
