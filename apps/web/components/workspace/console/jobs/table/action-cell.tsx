"use client";

import type { WorkspaceJob } from "@repo/shared/zod-schema/jobs";
import { Button } from "@repo/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";
import type { Row } from "@tanstack/react-table";
import { Ellipsis } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { onWorkspaceJobRemoveApiCase } from "@/lib/api-clients/jobs";

export default function ActionsCell({ row }: { row: Row<WorkspaceJob> }) {
  const router = useRouter();
  const params = useParams() as { workspaceId: string };
  const [isDeleteJob, setIsDeleteJob] = useState(false);

  const onDeleteJob = async () => {
    setIsDeleteJob(true);

    toast.promise(
      onWorkspaceJobRemoveApiCase({
        jobId: row.original.id,
        workspaceId: params.workspaceId,
      }),
      {
        loading: "Deleting job..",
        success: (data) => {
          setIsDeleteJob(false);
          router.refresh();
          return data.message;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          setIsDeleteJob(false);
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="size-7" mode="icon" variant="ghost">
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end">
        <DropdownMenuItem
          onClick={() => onDeleteJob()}
          disabled={isDeleteJob}
          variant="destructive"
          className="cursor-pointer"
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
