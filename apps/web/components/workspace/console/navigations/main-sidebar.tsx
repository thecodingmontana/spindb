import type { WorkspaceWithMembers } from "@repo/shared/zod-schema/workspaces";
import { TooltipProvider } from "@repo/ui/components/ui/tooltip";
import { useSidebarResponsive } from "@repo/ui/hooks/use-sidebar-responsive";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import {
  backdropVariants,
  bottomNavItems,
  navItems,
  sidebarVariants,
} from "@/types/sidebar";
import DesktopSidebar from "./desktop-sidebar";
import MobileSidebar from "./mobile-sidebar";

interface Props {
  isOpen?: boolean;
  onClose?: () => void;
  currentWorkspace: WorkspaceWithMembers;
}

export default function MainSidebar({
  isOpen = false,
  onClose,
  currentWorkspace,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { isCollapsed, isMobile, setIsCollapsed } =
    useSidebarResponsive(isOpen);

  const onNavigateToRoute = (path: string) => {
    return router.push(`/workspaces/${currentWorkspace.id}/console/${path}`);
  };

  const toggleSidebar = (): void => {
    if (isMobile && onClose) {
      onClose();
    } else {
      setIsCollapsed(!isCollapsed);
    }
  };

  const closeSidebar = (): void => {
    if (isMobile && onClose) {
      onClose();
    }
  };

  const sidebarCollapsed = isMobile ? false : isCollapsed;

  return (
    <>
      <AnimatePresence>
        {isMobile && isOpen && (
          <motion.div
            animate="open"
            className="fixed inset-0 z-40 bg-black/10 backdrop-blur md:hidden"
            exit="closed"
            initial="closed"
            onClick={closeSidebar}
            variants={backdropVariants}
          />
        )}
      </AnimatePresence>

      <TooltipProvider>
        {!isMobile && (
          <DesktopSidebar
            bottomNavItems={bottomNavItems}
            closeSidebar={closeSidebar}
            isMobile={isMobile}
            navItems={navItems}
            onNavigateToRoute={onNavigateToRoute}
            pathname={pathname}
            sidebarCollapsed={sidebarCollapsed}
            toggleSidebar={toggleSidebar}
            workspace={currentWorkspace}
          />
        )}
        {isMobile && (
          <MobileSidebar
            bottomNavItems={bottomNavItems}
            closeSidebar={closeSidebar}
            isMobile={isMobile}
            isOpen={isOpen}
            navItems={navItems}
            onNavigateToRoute={onNavigateToRoute}
            pathname={pathname}
            sidebarVariants={sidebarVariants}
            toggleSidebar={toggleSidebar}
            workspace={currentWorkspace}
          />
        )}
      </TooltipProvider>
    </>
  );
}
