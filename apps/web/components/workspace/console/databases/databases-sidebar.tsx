import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { cn } from "@repo/ui/lib/utils";
import { IconCancel } from "@repo/ui/svgs/icons/cancel";
import { IconDatabase } from "@repo/ui/svgs/icons/database";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import { memo, useMemo } from "react";
import { getWorkspaceDatabaseQuery } from "@/lib/queries/databases";
import {
  headerVariants,
  itemVariants,
  sidebarVariants,
} from "@/types/sidebar/mini-sidebar";

interface Props {
  pathname: string;
  onClose?: () => void;
  initialDatabases?: WorkspaceDatabase[];
}

const navigationItems = [
  {
    icon: <IconDatabase className="size-5 shrink-0" />,
    label: "List",
    id: "list",
  },
];

const DatabaseSkeleton = memo(() => (
  <div className="flex w-full items-center gap-x-3 rounded-md p-2">
    <div className="size-5 shrink-0 animate-pulse rounded bg-muted" />
    <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
  </div>
));
DatabaseSkeleton.displayName = "DatabaseSkeleton";

const DatabaseItem = memo(
  ({
    database,
    isActive,
    onNavigate,
  }: {
    database: WorkspaceDatabase;
    isActive: boolean;
    onNavigate: (id: string) => void;
  }) => (
    <motion.button
      className={cn(
        "text-muted-foreground hover:text-primary flex w-full cursor-pointer items-center gap-x-3 rounded-md p-2 transition-all duration-300 ease-out",
        "dark:hover:from-accent/60 dark:hover:to-accent/20",
        "group relative overflow-hidden",
        isActive
          ? "bg-accent text-primary font-semibold"
          : "hover:from-accent/80 hover:to-accent/40 hover:bg-linear-to-r",
      )}
      type="button"
      variants={itemVariants}
      whileHover={{
        scale: 1.02,
        x: 4,
        transition: { duration: 0.2 },
      }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onNavigate(database.id)}
    >
      <motion.div
        className="absolute inset-0 -skew-x-12 bg-linear-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100"
        initial={{ x: "-100%" }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        whileHover={{ x: "200%" }}
      />

      <motion.div
        className="relative z-10"
        transition={{ duration: 0.2 }}
        whileHover={{ rotate: 5, scale: 1.1 }}
      >
        <IconDatabase className="size-5 shrink-0" />
      </motion.div>
      <motion.p
        className="relative z-10 truncate text-left text-sm font-medium"
        initial={{ opacity: 0.8 }}
        whileHover={{ opacity: 1 }}
      >
        {database.name}
      </motion.p>
    </motion.button>
  ),
);
DatabaseItem.displayName = "DatabaseItem";

function JobsSidebar({ pathname, onClose, initialDatabases = [] }: Props) {
  const router = useRouter();
  const params = useParams() as { workspaceId: string };

  // Fetch jobs with React Query, using initialDatabases as initial data
  const { data: databases = initialDatabases, isLoading } = useQuery({
    ...getWorkspaceDatabaseQuery(params.workspaceId, { limit: 0 }),
    initialData: initialDatabases,
  });

  const onNavigateToPath = useMemo(
    () => (pathId: string, isListPath: boolean) => {
      if (onClose) onClose();
      if (isListPath) {
        router.push(
          `/workspaces/${params.workspaceId}/console/databases/${pathId}`,
        );
      } else {
        router.push(
          `/workspaces/${params.workspaceId}/console/databases/${pathId}/info`,
        );
      }
    },
    [onClose, params.workspaceId, router],
  );

  const isDatabaseActive = useMemo(
    () => (databaseId: string) =>
      pathname ===
      `/workspaces/${params.workspaceId}/console/databases/${databaseId}/info`,
    [pathname, params.workspaceId],
  );

  return (
    <motion.div
      animate={{ scale: 1, opacity: 1 }}
      className="border-border bg-background flex h-full w-56 shrink-0 flex-col border-r shadow-xl md:shadow-none"
      initial={{ scale: 0.95, opacity: 0 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 30,
        duration: 0.4,
      }}
    >
      {onClose && (
        <motion.div
          animate="visible"
          className="bg-background/80 flex items-center justify-between border-b p-4 backdrop-blur-sm md:hidden"
          initial="hidden"
          variants={headerVariants}
        >
          <h3 className="text-foreground text-xs font-semibold tracking-wider uppercase">
            Databases
          </h3>
          <motion.button
            aria-label="Close sidebar"
            className="cursor-pointer rounded-md p-1.5 transition-all duration-200"
            onClick={onClose}
            whileHover={{
              scale: 1.1,
              backgroundColor: "hsl(var(--accent))",
            }}
            whileTap={{ scale: 0.9 }}
          >
            <IconCancel className="text-muted-foreground hover:text-foreground size-4 transition-colors" />
          </motion.button>
        </motion.div>
      )}

      <motion.div
        animate="visible"
        className="flex-1 overflow-y-auto p-4"
        initial="hidden"
        variants={sidebarVariants}
      >
        <div className="h-full space-y-3">
          {!onClose && (
            <motion.h3
              className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
              variants={itemVariants}
            >
              Databases
            </motion.h3>
          )}

          <motion.div className="space-y-1" variants={itemVariants}>
            {isLoading ? (
              <>
                <DatabaseSkeleton />
                {Array.from({ length: 5 }).map((_, i) => (
                  <DatabaseSkeleton key={i} />
                ))}
              </>
            ) : (
              <>
                {navigationItems.map((item) => (
                  <motion.button
                    className={cn(
                      "text-muted-foreground hover:text-primary flex w-full cursor-pointer items-center gap-x-3 rounded-md p-2 transition-all duration-300 ease-out",
                      "dark:hover:from-accent/60 dark:hover:to-accent/20",
                      "group relative overflow-hidden",
                      pathname ===
                        `/workspaces/${params.workspaceId}/console/databases/${item.id}`
                        ? "bg-accent text-primary font-semibold"
                        : "hover:from-accent/80 hover:to-accent/40 hover:bg-linear-to-r",
                    )}
                    key={item.id}
                    type="button"
                    variants={itemVariants}
                    whileHover={{
                      scale: 1.02,
                      x: 4,
                      transition: { duration: 0.2 },
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigateToPath(item.id, true)}
                  >
                    <motion.div
                      className="absolute inset-0 -skew-x-12 bg-linear-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100"
                      initial={{ x: "-100%" }}
                      transition={{ duration: 0.6, ease: "easeInOut" }}
                      whileHover={{ x: "200%" }}
                    />

                    <motion.div
                      className="relative z-10"
                      transition={{ duration: 0.2 }}
                      whileHover={{ rotate: 5, scale: 1.1 }}
                    >
                      {item.icon}
                    </motion.div>
                    <motion.p
                      className="relative z-10 text-sm font-medium"
                      initial={{ opacity: 0.8 }}
                      whileHover={{ opacity: 1 }}
                    >
                      {item.label}
                    </motion.p>
                  </motion.button>
                ))}

                {databases.length > 0 &&
                  databases.map((database) => (
                    <DatabaseItem
                      key={database.id}
                      database={database}
                      isActive={isDatabaseActive(database.id)}
                      onNavigate={() => onNavigateToPath(database.id, false)}
                    />
                  ))}
              </>
            )}
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default memo(JobsSidebar);
