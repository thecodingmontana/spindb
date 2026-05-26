"use client";

import type { WorkspaceJob } from "@repo/shared/zod-schema/jobs";
import { Button } from "@repo/ui/components/ui/button";
import {
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
  CardToolbar,
} from "@repo/ui/components/ui/card";
import { DataGrid } from "@repo/ui/components/ui/data-grid";
import { DataGridPagination } from "@repo/ui/components/ui/data-grid-pagination";
import { DataGridTable } from "@repo/ui/components/ui/data-grid-table";
import { Input } from "@repo/ui/components/ui/input";
import { ScrollArea, ScrollBar } from "@repo/ui/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/ui/select";
import { IconTrash } from "@repo/ui/svgs/icons/trash";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Loader2, Search, X } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { onWorkspaceJobBulkRemoveApiCase } from "@/lib/api-clients/jobs";
import { useProductColumns } from "./columns";

interface JobsTableProps {
  jobs: WorkspaceJob[];
}

export default function JobsTable({ jobs }: JobsTableProps) {
  const router = useRouter();
  const params = useParams() as { workspaceId: string };
  const isMounted = useRef(false);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [databaseTypeFilter, setDatabaseTypeFilter] = useState<string>("all");

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const filteredData = useMemo(() => {
    if (!jobs || jobs.length === 0) return [];

    return jobs.filter((item) => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        item.id.toLowerCase().includes(searchLower) ||
        item.metadata?.name?.toLowerCase().includes(searchLower) ||
        item.metadata?.databaseType?.toLowerCase().includes(searchLower) ||
        item.databaseId?.toLowerCase().includes(searchLower) ||
        item.type?.toLowerCase().includes(searchLower);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const matchesType = typeFilter === "all" || item.type === typeFilter;

      const matchesDatabaseType =
        databaseTypeFilter === "all" ||
        item.metadata?.databaseType === databaseTypeFilter;

      return (
        matchesSearch && matchesStatus && matchesType && matchesDatabaseType
      );
    });
  }, [searchQuery, statusFilter, typeFilter, databaseTypeFilter, jobs]);

  const columns = useProductColumns();

  const [columnOrder, setColumnOrder] = useState<string[]>(
    columns.map((column) => column.id as string),
  );

  const [isDeleteJobs, setIsDeleteJobs] = useState(false);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    columns,
    data: filteredData,
    pageCount: Math.ceil((filteredData?.length || 0) / pagination.pageSize),
    getRowId: (row: WorkspaceJob) => row.id,
    state: {
      pagination,
      sorting,
      columnOrder,
    },
    columnResizeMode: "onChange",
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const onBulkDeleteJobs = async () => {
    if (!isMounted.current) return;

    setIsDeleteJobs(true);

    const rows = table.getFilteredSelectedRowModel().rows;
    let jobIds: string[] = [];
    if (rows.length > 0) {
      jobIds = rows.map((row) => row.original.id);
    }

    toast.promise(
      onWorkspaceJobBulkRemoveApiCase({
        workspaceId: params.workspaceId,
        jobIds,
      }),
      {
        loading: "Deleting jobs...",
        success: (data) => {
          if (isMounted.current) {
            setIsDeleteJobs(false);
            router.refresh();
          }
          return data.message;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          if (isMounted.current) {
            setIsDeleteJobs(false);
          }
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const uniqueJobTypes = useMemo(() => {
    const types = new Set(jobs.map((job) => job.type).filter(Boolean));
    return Array.from(types);
  }, [jobs]);

  const uniqueDatabaseTypes = useMemo(() => {
    const types = new Set(
      jobs.map((job) => job.metadata?.databaseType).filter(Boolean) as string[],
    );
    return Array.from(types);
  }, [jobs]);

  return (
    <DataGrid
      table={table}
      recordCount={filteredData?.length || 0}
      tableLayout={{
        columnsPinnable: true,
        columnsResizable: true,
        columnsMovable: true,
        columnsVisibility: true,
        headerSticky: true,
      }}
    >
      <Card>
        <CardHeader className="py-4">
          <CardHeading>
            <div className="flex w-full flex-col items-center gap-2.5 lg:flex-row lg:items-center">
              <div className="relative w-full">
                <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
                <Input
                  placeholder="Search jobs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full ps-9 lg:w-64"
                />
                {searchQuery.length > 0 && (
                  <Button
                    mode="icon"
                    variant="ghost"
                    className="absolute end-1.5 top-1/2 h-6 w-6 -translate-y-1/2"
                    onClick={() => setSearchQuery("")}
                  >
                    <X />
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-35">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Job Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {uniqueJobTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type
                          .split("_")
                          .map(
                            (word) =>
                              word.charAt(0).toUpperCase() + word.slice(1),
                          )
                          .join(" ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={databaseTypeFilter}
                  onValueChange={setDatabaseTypeFilter}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Database" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Databases</SelectItem>
                    {uniqueDatabaseTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeading>
          <CardToolbar>
            {table.getFilteredSelectedRowModel().rows.length > 0 && (
              <Button
                aria-label="Delete Jobs"
                variant={"destructive"}
                className="h-8 text-white lg:flex"
                disabled={isDeleteJobs}
                onClick={() => onBulkDeleteJobs()}
              >
                {isDeleteJobs ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <IconTrash />
                )}
                Delete ({table.getFilteredSelectedRowModel().rows.length})
              </Button>
            )}
            <div className="text-muted-foreground text-sm">
              {filteredData.length} job
              {filteredData.length !== 1 ? "s" : ""}
            </div>
          </CardToolbar>
        </CardHeader>
        <CardTable>
          <ScrollArea className="max-h-150">
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  );
}
