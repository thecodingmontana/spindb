import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { Badge } from "@repo/ui/components/ui/badge";
import { DataGridColumnHeader } from "@repo/ui/components/ui/data-grid-column-header";
import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import ActionsCell from "./action-cell";
import DatabaseTypeColumn from "./database-type-column";

export function useDatabaseColumns() {
  const columns = useMemo<ColumnDef<WorkspaceDatabase>[]>(
    () => [
      {
        accessorKey: "name",
        id: "name",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Database"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          return <DatabaseTypeColumn database={row.original} />;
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
            title="Type"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const type = row.original.type;
          return (
            <Badge variant="secondary" appearance="outline">
              {type?.toUpperCase() || "Unknown"}
            </Badge>
          );
        },
        size: 120,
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
              case "running":
                return "success";
              case "failed":
                return "destructive";
              case "stopped":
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
        accessorKey: "port",
        id: "port",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Port"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const port = row.original.port;
          return (
            <div className="text-muted-foreground font-mono text-sm">
              {port || "—"}
            </div>
          );
        },
        size: 100,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "containerMetrics.memory.percent",
        id: "memory",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Memory"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const metrics = row.original.containerMetrics;
          if (!metrics?.memory) {
            return <span className="text-muted-foreground text-sm">—</span>;
          }
          const percent = metrics.memory.percent.toFixed(1);
          return <div className="text-muted-foreground">{percent}%</div>;
        },
        size: 100,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "containerMetrics.cpu",
        id: "cpu",
        header: ({ column }) => (
          <DataGridColumnHeader title="CPU" visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const metrics = row.original.containerMetrics;
          if (!metrics?.cpu) {
            return <span className="text-muted-foreground text-sm">—</span>;
          }
          return (
            <div className="text-muted-foreground">
              {metrics.cpu.toFixed(2)}%
            </div>
          );
        },
        size: 100,
        enableSorting: true,
        enableHiding: true,
        enableResizing: true,
      },
      {
        accessorKey: "created_at",
        id: "createdAt",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Created"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const date = new Date(row.original.created_at);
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
        accessorKey: "updated_at",
        id: "updatedAt",
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Updated"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const date = row.original.updated_at;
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
