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
import { useParams, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import CreateDatabaseButton from "@/components/workspace/console/databases/create-database-button";
import DatabasesGridView from "@/components/workspace/console/databases/databases-grid-view";
import DatabasesTableView from "@/components/workspace/console/databases/databases-table-view";
import { useRealtimeQuery } from "@/hooks/use-realtime-query";
import { getWorkspaceDatabaseQuery } from "@/lib/queries/databases";

interface DatabasesListClientProps {
  databases: WorkspaceDatabase[];
  initialTab?: string;
}

export default function DatabasesListClient({
  databases: initialDatabases,
  initialTab,
}: DatabasesListClientProps) {
  const params = useParams();
  const searchParams = useSearchParams();
  const workspaceId = params.workspaceId as string;

  // Get current tab from URL or default to "grid"
  const currentTab = searchParams.get("tab") || initialTab || "grid";

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    window.history.replaceState(null, "", `?${params.toString()}`);
  };

  // Get the query options
  const queryOptions = getWorkspaceDatabaseQuery(workspaceId, { limit: 0 });

  // Use real-time query with WebSocket + polling fallback
  const {
    data: databases = initialDatabases,
    isWebSocketConnected,
    isPolling,
  } = useRealtimeQuery({
    queryKey: queryOptions.queryKey,
    queryFn: queryOptions.queryFn,
    staleTime: queryOptions.staleTime,
    workspaceId,
    channels: ["databases:list"],
    enablePolling: true,
    pollingInterval: 5000, // Poll every 5 seconds as fallback
    onUpdate: (message) => {
      console.log("📨 Database update received:", message);
    },
  });

  const hasDatabases = databases && databases.length > 0;

  // Connection status indicator
  const connectionStatus = useMemo(() => {
    if (isWebSocketConnected) {
      return { text: "Live", color: "bg-green-500" };
    } else if (isPolling) {
      return { text: "Polling", color: "bg-yellow-500" };
    } else {
      return { text: "Disconnected", color: "bg-red-500" };
    }
  }, [isWebSocketConnected, isPolling]);

  return (
    <div className="space-y-5 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-semibold">Databases List</h2>
            {/* Connection status indicator */}
            <div className="flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${connectionStatus.color} animate-pulse`}
              />
              <span className="text-muted-foreground">
                {connectionStatus.text}
              </span>
            </div>
          </div>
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
