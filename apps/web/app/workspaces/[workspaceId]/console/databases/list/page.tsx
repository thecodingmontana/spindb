import { QueryClient } from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DatabasesListClient from "@/components/workspace/console/databases/databases-list-client";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceDatabasesServerQuery } from "@/lib/queries/databases";

export default async function DatabasesListPage(props: {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { workspaceId } = await props.params;
  const searchParams = await props.searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const data = await getServerSession(cookieHeader);
  if (!data?.session) {
    return redirect("/auth/signin");
  }

  const queryClient = new QueryClient();
  const databases = await queryClient.fetchQuery(
    getWorkspaceDatabasesServerQuery(workspaceId, cookieHeader, {
      limit: 0,
    }),
  );

  return (
    <DatabasesListClient databases={databases} initialTab={searchParams.tab} />
  );
}
