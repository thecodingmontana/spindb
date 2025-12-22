import type { WorkspaceWithMembers } from "@repo/shared/zod-schema/workspaces";
import { AnimatePresence, motion, type Variants } from "motion/react";
import type { NavItem } from "@/types/sidebar";
import SidebarContent from "./sidebar-content";

interface Props {
  navItems: NavItem[];
  bottomNavItems: NavItem[];
  pathname: string;
  onNavigateToRoute: (pathname: string) => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  isMobile: boolean;
  isOpen: boolean;
  sidebarVariants: Variants;
  workspace: WorkspaceWithMembers;
}

export default function MobileSidebar({
  navItems,
  bottomNavItems,
  pathname,
  onNavigateToRoute,
  closeSidebar,
  toggleSidebar,
  isMobile,
  isOpen,
  sidebarVariants,
  workspace,
}: Props) {
  return (
    <AnimatePresence>
      {isMobile && (
        <motion.nav
          animate={isOpen ? "open" : "closed"}
          className="border-border bg-app-sidebar fixed top-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col space-y-2 overflow-x-hidden border-r p-1"
          exit="closed"
          initial="closed"
          variants={sidebarVariants}
        >
          <SidebarContent
            bottomNavItems={bottomNavItems}
            closeSidebar={closeSidebar}
            isMobile={isMobile}
            navItems={navItems}
            onNavigateToRoute={onNavigateToRoute}
            pathname={pathname}
            sidebarCollapsed={false}
            toggleSidebar={toggleSidebar}
            workspace={workspace}
          />
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
