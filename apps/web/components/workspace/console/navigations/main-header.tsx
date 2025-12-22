"use client";
import type { User, WorkspaceWithRole } from "@repo/shared/types/index";
import type { WorkspaceWithMembers } from "@repo/shared/zod-schema/workspaces";
import { Button } from "@repo/ui/components/ui/button";
import { useSearchCommand } from "@repo/ui/hooks/use-search-command";
import { IconLayoutRight } from "@repo/ui/svgs/icons/layout-right";
import { useStore } from "@tanstack/react-store";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { spindbStore } from "@/hooks/use-spindb-store";
import HeaderUser from "./header-user";
import { WorkspaceSwitcher } from "./workspace-switcher";

interface Props {
  user: User;
  workspaces: WorkspaceWithRole[];
  workspace: WorkspaceWithMembers;
  onToggleSidebar?: () => void;
}

export default function MainHeader({
  user,
  // workspace,
  workspaces,
  onToggleSidebar,
}: Props) {
  const { setOpen } = useSearchCommand();
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // Extract and update current route from URL path
  useEffect(() => {
    const pathSegments = pathname.split("/").filter(Boolean);
    if (
      pathSegments.length >= 4 &&
      pathSegments[0] === "workspaces" &&
      pathSegments[2] === "console"
    ) {
      const route = pathSegments[3];
      if (route) {
        const formattedRoute = route.charAt(0).toUpperCase() + route.slice(1);
        spindbStore.setState((state) => ({
          ...state,
          currentRoute: formattedRoute,
        }));
      }
    } else if (pathSegments.length >= 3 && pathSegments[0] === "workspaces") {
      const route = pathSegments[2];
      if (route) {
        const formattedRoute = route.charAt(0).toUpperCase() + route.slice(1);
        spindbStore.setState((state) => ({
          ...state,
          currentRoute: formattedRoute,
        }));
      }
    } else {
      spindbStore.setState((state) => ({
        ...state,
        currentRoute: "Dashboard",
      }));
    }
  }, [pathname]);

  const currentRoute = useStore(spindbStore, (state) => state.currentRoute);

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);
    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  return (
    <header className="border-border flex shrink-0 items-center justify-between border-b bg-[#f3f4f8] px-4 py-2 dark:bg-[#171717]">
      {isMobile && (
        <Button
          className="md:hidden"
          onClick={onToggleSidebar}
          size={"icon"}
          variant={"ghost"}
        >
          <IconLayoutRight className="size-6" />
        </Button>
      )}
      <div
        className={`flex items-center gap-x-2.5 ${isMobile ? "flex-1 justify-center" : ""}`}
      >
        <WorkspaceSwitcher workspaces={workspaces} />
        <span className="text-muted-foreground -ml-3 hidden sm:block">/</span>
        <p className="hidden sm:block">{currentRoute}</p>
      </div>
      {!isMobile && (
        <div className="flex flex-1 items-center justify-center sm:px-4"></div>
      )}
      <div className="flex items-center gap-x-2.5">
        {isMobile && (
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              onClick={() => setOpen(true)}
              size={"icon"}
              variant={"ghost"}
            >
              <motion.svg
                className="size-5"
                fill="none"
                stroke="currentColor"
                transition={{ duration: 0.2 }}
                viewBox="0 0 24 24"
                whileHover={{ rotate: 15 }}
              >
                <title>Menu icon</title>
                <path
                  d="m21 21-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                />
              </motion.svg>
            </Button>
          </motion.div>
        )}
        <HeaderUser user={user} />
      </div>
    </header>
  );
}
