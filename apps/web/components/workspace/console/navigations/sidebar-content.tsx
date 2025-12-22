import type { WorkspaceWithMembers } from "@repo/shared/zod-schema/workspaces";
import { cn } from "@repo/ui/lib/utils";
import { IconArrowLeft } from "@repo/ui/svgs/icons/arrow-left";
import { IconArrowRight } from "@repo/ui/svgs/icons/arrow-right";
import { SpinDBLogo } from "@repo/ui/svgs/spindb-logo";
import { motion } from "motion/react";
import type { NavItem } from "@/types/sidebar";
import NavButton from "./sidebar-content-nav-button";
import { TooltipWrapper } from "./tooltip-wrapper";

export default function SidebarContent({
  sidebarCollapsed,
  navItems,
  bottomNavItems,
  pathname,
  onNavigateToRoute,
  closeSidebar,
  toggleSidebar,
  isMobile,
  workspace,
}: {
  sidebarCollapsed: boolean;
  navItems: NavItem[];
  bottomNavItems: NavItem[];
  pathname: string;
  onNavigateToRoute: (pathname: string) => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  isMobile: boolean;
  workspace: WorkspaceWithMembers;
}) {
  return (
    <>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className={`flex shrink-0 items-center gap-x-2 p-2 ${
          sidebarCollapsed ? "justify-center" : ""
        }`}
        initial={{ opacity: 0, y: -10 }}
        transition={{ delay: 0.1 }}
      >
        <SpinDBLogo className="h-auto w-6 shrink-0" />
        {!sidebarCollapsed && (
          <motion.h1
            animate={{ opacity: 1, x: 0 }}
            className="text-xl font-semibold whitespace-nowrap"
            initial={{ opacity: 0, x: -10 }}
            transition={{ delay: 0.2 }}
          >
            SpinDB
          </motion.h1>
        )}
      </motion.div>

      <div className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto">
        {navItems.map((item, index) => (
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            initial={{ opacity: 0, x: -20 }}
            key={item.label}
            transition={{ delay: 0.1 + index * 0.05 }}
          >
            <NavButton
              item={item}
              pathname={pathname}
              sidebarCollapsed={sidebarCollapsed}
              onNavigateToRoute={onNavigateToRoute}
              closeSidebar={closeSidebar}
              workspaceId={workspace.id}
            />
          </motion.div>
        ))}
      </div>

      <div className="shrink-0 space-y-2">
        {bottomNavItems.map((item, index) => (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 20 }}
            key={item.label}
            transition={{ delay: 0.7 + index * 0.05 }}
          >
            <NavButton
              item={item}
              pathname={pathname}
              sidebarCollapsed={sidebarCollapsed}
              onNavigateToRoute={onNavigateToRoute}
              closeSidebar={closeSidebar}
              workspaceId={workspace.id}
            />
          </motion.div>
        ))}

        {!isMobile && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 20 }}
            transition={{ delay: 0.8 }}
          >
            <TooltipWrapper
              content={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              disabled={false}
            >
              <motion.button
                aria-label={
                  sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                }
                className={cn(
                  "text-muted-foreground hover:bg-background hover:text-primary flex w-full cursor-pointer items-center gap-x-2 rounded-md p-2 transition-colors duration-500 ease-in-out dark:hover:bg-[#313131]",
                  sidebarCollapsed ? "justify-center" : "",
                )}
                onClick={toggleSidebar}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <motion.div
                  animate={{
                    rotate: sidebarCollapsed ? 0 : 180,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {sidebarCollapsed ? (
                    <IconArrowRight className="size-6 shrink-0" />
                  ) : (
                    <IconArrowLeft className="size-6 shrink-0" />
                  )}
                </motion.div>
                {!sidebarCollapsed && (
                  <motion.p
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    Collapse
                  </motion.p>
                )}
              </motion.button>
            </TooltipWrapper>
          </motion.div>
        )}
      </div>
    </>
  );
}
