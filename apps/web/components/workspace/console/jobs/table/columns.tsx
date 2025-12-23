import type { WorkspaceJob } from "@repo/shared/zod-schema/jobs";
import { Badge } from "@repo/ui/components/ui/badge";
import { DataGridColumnHeader } from "@repo/ui/components/ui/data-grid-column-header";
import {
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from "@repo/ui/components/ui/data-grid-table";
import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconRedis } from "@repo/ui/svgs/icons/redis";
import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import ActionsCell from "./action-cell";

const getDatabaseIcon = (dbType: string) => {
  switch (dbType?.toLowerCase()) {
    case "mysql":
      return <IconMysql className="h-8 w-8" />;
    case "postgres":
    case "postgresql":
      return <IconPostgresql className="h-8 w-8" />;
    case "redis":
      return <IconRedis className="h-8 w-8" />;
    case "mongo":
      return <IconMongodb className="h-8 w-8" />;
    default:
      return null;
  }
};

export function useProductColumns() {
  const columns = useMemo<ColumnDef<WorkspaceJob>[]>(
    () => [
      {
        accessorKey: "id",
        id: "id",
        header: () => <DataGridTableRowSelectAll />,
        cell: ({ row }) => <DataGridTableRowSelect row={row} />,
        enableSorting: false,
        size: 35,
        meta: {
          headerClassName: "",
          cellClassName: "",
        },
        enableResizing: false,
      },
      {
        accessorKey: "metadata.name",
        id: "name",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Database"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const job = row.original;
          const dbType = job.metadata?.databaseType;
          const dbName = job.metadata?.name;
          const version = job.metadata?.version;

          return (
            <div className="flex items-center gap-3">
              <div className="bg-muted relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border">
                {dbType ? (
                  getDatabaseIcon(dbType)
                ) : (
                  <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
                    No icon
                  </div>
                )}
              </div>
              <div className="space-y-px">
                <div className="text-foreground font-medium">
                  {dbName || "Unknown Database"}
                </div>
                <div className="text-muted-foreground text-sm">
                  {dbType || "Unknown"} {version && `v${version}`}
                </div>
              </div>
            </div>
          );
        },
        size: 350,
        enableSorting: true,
        enableHiding: false,
        enableResizing: true,
      },
      {
        accessorKey: "type",
        id: "type",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Job Type"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const type = row.original.type;
          const formatted = type
            ?.split("_")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
          return (
            <Badge variant="secondary" appearance="outline">
              {formatted || "Unknown"}
            </Badge>
          );
        },
        size: 150,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "status",
        id: "status",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Status"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const status = row.original.status;
          const getVariant = () => {
            switch (status) {
              case "completed":
                return "success";
              case "failed":
                return "destructive";
              case "running":
              case "pending":
                return "secondary";
              default:
                return "secondary";
            }
          };
          return (
            <Badge variant={getVariant()} appearance="outline">
              {status}
            </Badge>
          );
        },
        size: 120,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "metadata.databaseType",
        id: "databaseType",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Database Type"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const dbType = row.original.metadata?.databaseType;
          return (
            <div className="text-foreground font-medium uppercase">
              {dbType || "—"}
            </div>
          );
        },
        size: 130,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "databaseId",
        id: "databaseId",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Database ID"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const dbId = row.original.databaseId;
          return (
            <div className="text-muted-foreground font-mono text-sm">
              {dbId || "—"}
            </div>
          );
        },
        size: 180,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "errorMessage",
        id: "errorMessage",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Error"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const error = row.original.errorMessage;
          return error ? (
            <div className="text-destructive text-sm">{error}</div>
          ) : (
            <span className="text-muted-foreground text-sm">—</span>
          );
        },
        size: 200,
        enableSorting: false,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "createdAt",
        id: "createdAt",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Created"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const date = new Date(row.original.createdAt);
          return (
            <div className="text-muted-foreground">
              {date.toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </div>
          );
        },
        size: 130,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "startedAt",
        id: "startedAt",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Started"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const date = row.original.startedAt;
          if (!date) {
            return <span className="text-muted-foreground text-sm">—</span>;
          }
          return (
            <div className="text-muted-foreground">
              {new Date(date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </div>
          );
        },
        size: 130,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "completedAt",
        id: "completedAt",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Completed"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const date = row.original.completedAt;
          if (!date) {
            return <span className="text-muted-foreground text-sm">—</span>;
          }
          return (
            <div className="text-muted-foreground">
              {new Date(date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </div>
          );
        },
        size: 130,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => <ActionsCell row={row} />,
        size: 60,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
    ],
    [],
  );

  return columns;
}
