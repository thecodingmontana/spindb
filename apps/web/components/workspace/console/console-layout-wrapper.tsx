"use client";

import type { User, WorkspaceWithRole } from "@repo/shared/types/index";
import type { WorkspaceWithMembers } from "@repo/shared/zod-schema/workspaces";
import { useEffect, useState } from "react";
import MainHeader from "./navigations/main-header";
import MainSidebar from "./navigations/main-sidebar";

interface Props {
  children: React.ReactNode;
  user: User;
  workspaces: WorkspaceWithRole[];
  currentWorkspace: WorkspaceWithMembers;
}

export default function ConsoleLayoutWrapper({
  children,
  currentWorkspace,
  user,
  workspaces,
}: Props) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <main className="flex h-screen overflow-hidden">
      <MainSidebar
        isOpen={isMobile ? isSidebarOpen : true}
        onClose={closeSidebar}
        currentWorkspace={currentWorkspace}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <MainHeader
          onToggleSidebar={toggleSidebar}
          user={user}
          workspace={currentWorkspace}
          workspaces={workspaces}
        />
        <div className="flex-1 overflow-hidden">{children}</div>
      </div>
    </main>
  );
}
