"use client";

import type { WorkspaceWithRole } from "@repo/shared/types/index";
import type { CreateworkspaceSuccessResponse } from "@repo/shared/zod-schema/workspaces";
import { Button } from "@repo/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";
import { IconActivity } from "@repo/ui/svgs/icons/activity";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import api from "@/lib/api";

interface Props {
  workspaces: WorkspaceWithRole[];
}

export function WorkspaceSwitcher({ workspaces }: Props) {
  const params = useParams() as { workspaceId?: string };
  const router = useRouter();
  const [activeWorkspace, setActiveWorkspace] =
    useState<WorkspaceWithRole | null>(null);
  const [isAddingWorkspace, setIsAddingWorkspace] = useState(false);

  useEffect(() => {
    if (workspaces.length === 0) {
      setActiveWorkspace(null);
      return;
    }

    const found = workspaces.find(
      (workspace) => workspace.id === params.workspaceId,
    );
    const current: WorkspaceWithRole | null = found
      ? found
      : (workspaces[0] ?? null);
    setActiveWorkspace(current);
  }, [workspaces, params.workspaceId]);

  const handleSelectWorkspace = (workspace: WorkspaceWithRole) => {
    setActiveWorkspace(workspace);
    router.refresh();
    router.push(`/stores/${workspace.id}/dashboard`);
  };

  const onAddWorkspace = async () => {
    toast.promise(
      (async () => {
        setIsAddingWorkspace(true);
        const { data } =
          await api.post<CreateworkspaceSuccessResponse>("/workspaces/create");

        return data;
      })(),
      {
        loading: "Adding workspace...",
        success: (data) => {
          console.log(data);
          // if (!data.s && data.redirect_to === "BILLING") {
          //   router.refresh();
          //   router.push("/billing");
          //   return "Redirecting to billing...";
          // }

          // router.refresh();
          // router.push(`/stores/${data.store_id}/dashboard`);
          return "You've successfully added a new workspace!";
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        finally() {
          setIsAddingWorkspace(false);
        },
        position: "top-center",
      },
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="flex items-center gap-x-2 border-0 ring-0 outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
        >
          <div className="flex items-center gap-2">
            <div className="flex size-6 items-center justify-center rounded-md border">
              <IconActivity className="size-3.5 shrink-0" />
            </div>
            <div className="grid text-left text-sm leading-tight">
              <p className="truncate font-medium">
                {activeWorkspace?.name || "Select workspace"}
              </p>
            </div>
          </div>
          <ChevronsUpDown className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 space-y-1 rounded-lg dark:bg-[#1d1d1d]"
      >
        <DropdownMenuLabel className="text-muted-foreground text-xs">
          Workspaces
        </DropdownMenuLabel>

        {workspaces.map((workspace, index) => {
          const isActive = activeWorkspace?.id === workspace.id;

          return (
            <DropdownMenuItem
              key={workspace.id}
              onClick={() => handleSelectWorkspace(workspace)}
              disabled={isAddingWorkspace}
              className={`focus:bg-accent flex cursor-pointer items-center justify-between gap-2 border-0 p-2 ring-0 outline-none focus-visible:ring-0 ${
                isActive ? "bg-accent" : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="flex size-6 items-center justify-center rounded-md border">
                  <IconActivity className="size-3.5 shrink-0" />
                </div>
                <span>{workspace.name}</span>
              </div>

              <div className="flex items-center gap-1">
                {isActive ? (
                  <Check className="size-4" />
                ) : (
                  <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
                )}
              </div>
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          className="focus:bg-accent cursor-pointer gap-2 border-0 p-2 ring-0 outline-none focus-visible:ring-0"
          onClick={() => onAddWorkspace()}
        >
          <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
            <Plus className="size-4" />
          </div>
          <div className="text-muted-foreground font-medium">Add workspace</div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
