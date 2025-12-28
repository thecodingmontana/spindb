"use client";

import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/ui/tabs";
import { IconDatabase } from "@repo/ui/svgs/icons/database";
import { IconGridView } from "@repo/ui/svgs/icons/grid-view";
import { IconGridTable } from "@repo/ui/svgs/icons/table";
import { useRouter, useSearchParams } from "next/navigation";
import CreateDatabaseButton from "@/components/workspace/console/databases/create-database-button";
import DatabasesGridView from "@/components/workspace/console/databases/databases-grid-view";
import DatabasesTableView from "@/components/workspace/console/databases/databases-table-view";

interface DatabasesListClientProps {
  databases: WorkspaceDatabase[];
  initialTab?: string;
}

export default function DatabasesListClient({
  databases,
  initialTab,
}: DatabasesListClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get current tab from URL or default to "grid"
  const currentTab = searchParams.get("tab") || initialTab || "grid";
  const hasDatabases = databases && databases.length > 0;

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.push(`?${params.toString()}`, { scroll: false });
  };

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
        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="text-sm text-muted-foreground"
        >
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
