"use client";

import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { IconMenu } from "@repo/ui/svgs/icons/menu";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { memo } from "react";
import { useMiniSidebarResponsive } from "@/hooks/use-minisidebar-responsive";
import DatabasesSidebar from "./databases-sidebar";

interface Props {
  children: React.ReactNode;
  databases: WorkspaceDatabase[];
}

function DatabasesWrapper({ children, databases }: Readonly<Props>) {
  const pathname = usePathname();
  const { isMobile, isOpen, toggleSidebar, closeSidebar } =
    useMiniSidebarResponsive();

  return (
    <div className="relative flex h-full overflow-hidden">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <motion.div
          animate={{ x: 0, opacity: 1 }}
          initial={{ x: -224, opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 30,
            duration: 0.4,
          }}
        >
          <DatabasesSidebar pathname={pathname} initialDatabases={databases} />
        </motion.div>
      )}

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobile && isOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={closeSidebar}
            transition={{ duration: 0.3 }}
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobile && isOpen && (
          <motion.div
            animate={{ x: 0, opacity: 1 }}
            className="fixed top-0 left-0 z-50 h-full w-full max-w-xs"
            exit={{ x: -300, opacity: 0 }}
            initial={{ x: -300, opacity: 0 }}
            transition={{
              type: "spring",
              stiffness: 280,
              damping: 30,
              opacity: { duration: 0.2 },
            }}
          >
            <DatabasesSidebar
              onClose={closeSidebar}
              pathname={pathname}
              initialDatabases={databases}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Header */}
        {isMobile && (
          <motion.div
            animate={{ y: 0, opacity: 1 }}
            className="bg-background/95 supports-backdrop-filter:bg-background/80 flex items-center gap-3 border-b px-4 py-2 backdrop-blur-sm"
            initial={{ y: -60, opacity: 0 }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 25,
              delay: 0.1,
            }}
          >
            <motion.button
              aria-label="Toggle sidebar"
              className="hover:bg-accent/80 active:bg-accent cursor-pointer rounded-lg p-2 transition-all duration-200"
              onClick={toggleSidebar}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                animate={{ rotate: isOpen ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <IconMenu className="text-muted-foreground size-5" />
              </motion.div>
            </motion.button>
            <motion.h3
              animate={{ opacity: 1, x: 0 }}
              className="text-sm font-semibold tracking-wide uppercase"
              initial={{ opacity: 0, x: -10 }}
              transition={{ delay: 0.2 }}
            >
              Jobs
            </motion.h3>
          </motion.div>
        )}

        {/* Content */}
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 overflow-auto"
          initial={{ opacity: 0, y: 20 }}
          transition={{
            delay: isMobile ? 0.2 : 0.3,
            duration: 0.4,
            ease: "easeOut",
          }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}

export default memo(DatabasesWrapper);
