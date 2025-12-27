import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/ui/tabs";
import { IconDatabase } from "@repo/ui/svgs/icons/database";
import { IconGridView } from "@repo/ui/svgs/icons/grid-view";
import { IconGridTable } from "@repo/ui/svgs/icons/table";
import { QueryClient } from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DatabasesGridView from "@/components/workspace/console/databases/databases-grid-view";
import DatabasesTableView from "@/components/workspace/console/databases/databases-table-view";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceDatabasesServerQuery } from "@/lib/queries/databases";
import CreateDatabaseButton from "@/components/workspace/console/databases/create-database-button";

export default async function DatabasesListPage(props: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await props.params;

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

  const hasDatabases = databases && databases.length > 0;
  return (
    <div className="space-y-5 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Databases List</h2>
          <p className="text-muted-foreground text-sm">
            Complete overview of all databases in the workspace.
          </p>
        </div>
        <CreateDatabaseButton />
      </div>
      {!hasDatabases ? (
        <div className="my-16 flex items-center justify-center">
          <div className="mx-auto max-w-xs space-y-3">
            <div className="text-brand bg-brand/10 mx-auto grid size-32 place-content-center rounded-full">
              <IconDatabase className="h-auto w-20" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold">No Records</h3>
              <p className="text-muted-foreground text-sm">
                You haven&apos;t created any databases yet. Get started by
                creating your first database.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <Tabs defaultValue="grid" className="text-sm text-muted-foreground">
          <TabsList variant="line">
            <TabsTrigger value="grid">
              <IconGridView /> Grid
            </TabsTrigger>
            <TabsTrigger value="table">
              <IconGridTable /> Table
            </TabsTrigger>
          </TabsList>
          <TabsContent value="grid">
            <DatabasesGridView databases={databases} />
          </TabsContent>
          <TabsContent value="table">
            <DatabasesTableView databases={databases} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
