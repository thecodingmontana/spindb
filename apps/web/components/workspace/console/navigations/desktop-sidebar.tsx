import type { WorkspaceWithMembers } from "@repo/shared/zod-schema/workspaces";
import { cn } from "@repo/ui/lib/utils";
import type { NavItem } from "@/types/sidebar";
import SidebarContent from "./sidebar-content";

interface Props {
  sidebarCollapsed: boolean;
  navItems: NavItem[];
  bottomNavItems: NavItem[];
  pathname: string;
  onNavigateToRoute: (pathname: string) => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  isMobile: boolean;
  workspace: WorkspaceWithMembers;
}

export default function DesktopSidebar({
  sidebarCollapsed,
  navItems,
  bottomNavItems,
  pathname,
  onNavigateToRoute,
  closeSidebar,
  toggleSidebar,
  isMobile,
  workspace,
}: Props) {
  return (
    <nav
      className={cn(
        "border-border bg-app-sidebar flex h-screen shrink-0 flex-col space-y-2 overflow-hidden border-r p-1 transition-all duration-300 ease-in-out",
        sidebarCollapsed ? "w-16" : "w-64",
      )}
    >
      <SidebarContent
        bottomNavItems={bottomNavItems}
        closeSidebar={closeSidebar}
        isMobile={isMobile}
        navItems={navItems}
        onNavigateToRoute={onNavigateToRoute}
        pathname={pathname}
        sidebarCollapsed={sidebarCollapsed}
        toggleSidebar={toggleSidebar}
        workspace={workspace}
      />
    </nav>
  );
}
