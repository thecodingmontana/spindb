"use client";

import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { Button } from "@repo/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";
import type { Row } from "@tanstack/react-table";
import { Ellipsis, Eye, Play, RotateCw, Square, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { onPerformWorkspaceDatabaseActionApiCase } from "@/lib/api-clients/database";

export default function ActionsCell({ row }: { row: Row<WorkspaceDatabase> }) {
  const router = useRouter();
  const params = useParams() as { workspaceId: string };
  const database = row.original;

  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const onStartDatabase = async () => {
    setIsStarting(true);
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        databaseId: database.id,
        workspaceId: params.workspaceId,
        action: "start",
      }),
      {
        loading: "Starting database...",
        success: (data) => {
          setIsStarting(false);
          router.refresh();
          return data.message || "Database started successfully";
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          setIsStarting(false);
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onStopDatabase = async () => {
    setIsStopping(true);
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        databaseId: database.id,
        workspaceId: params.workspaceId,
        action: "stop",
      }),
      {
        loading: "Stopping database...",
        success: (data) => {
          setIsStopping(false);
          router.refresh();
          return data.message || "Database stopped successfully";
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          setIsStopping(false);
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onRestartDatabase = async () => {
    setIsRestarting(true);
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        databaseId: database.id,
        workspaceId: params.workspaceId,
        action: "restart",
      }),
      {
        loading: "Restarting database...",
        success: (data) => {
          setIsRestarting(false);
          router.refresh();
          return data.message || "Database restarted successfully";
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          setIsRestarting(false);
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onDeleteDatabase = async () => {
    setIsDeleting(true);
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        databaseId: database.id,
        workspaceId: params.workspaceId,
        action: "delete",
      }),
      {
        loading: "Deleting database...",
        success: (data) => {
          setIsDeleting(false);
          router.refresh();
          return data.message || "Database deleted successfully";
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          setIsDeleting(false);
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onViewDatabase = () => {
    router.push(
      `/workspaces/${params.workspaceId}/console/databases/${database.id}/info`,
    );
  };

  const isRunning = database.status === "running";
  const isStopped = database.status === "stopped";
  const isActionInProgress =
    isStarting || isStopping || isRestarting || isDeleting;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="size-7" mode="icon" variant="ghost">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end">
        <DropdownMenuItem onClick={onViewDatabase} className="cursor-pointer">
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {isStopped && (
          <DropdownMenuItem
            onClick={onStartDatabase}
            disabled={isActionInProgress}
            className="cursor-pointer"
          >
            <Play className="mr-2 h-4 w-4" />
            Start
          </DropdownMenuItem>
        )}

        {isRunning && (
          <>
            <DropdownMenuItem
              onClick={onStopDatabase}
              disabled={isActionInProgress}
              className="cursor-pointer"
            >
              <Square className="mr-2 h-4 w-4" />
              Stop
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={onRestartDatabase}
              disabled={isActionInProgress}
              className="cursor-pointer"
            >
              <RotateCw className="mr-2 h-4 w-4" />
              Restart
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={onDeleteDatabase}
          disabled={isActionInProgress}
          variant="destructive"
          className="cursor-pointer"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
