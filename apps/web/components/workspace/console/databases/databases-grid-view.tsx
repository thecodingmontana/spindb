"use client";

import { onPerformWorkspaceDatabaseActionApiCase } from "@/lib/api-clients/database";
import { DATABASE_STATUS } from "@repo/db/schema/enums";
import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { Badge } from "@repo/ui/components/ui/badge";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/ui/select";
import { Separator } from "@repo/ui/components/ui/separator";
import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconRedis } from "@repo/ui/svgs/icons/redis";
import { formatDuration, intervalToDuration } from "date-fns";
import {
  Copy,
  Eye,
  Play,
  RotateCw,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

interface Props {
  databases: WorkspaceDatabase[];
  onStart?: (id: string) => void;
  onStop?: (id: string) => void;
  onRestart?: (id: string) => void;
}

const getDatabaseIcon = (dbType: string) => {
  switch (dbType?.toLowerCase()) {
    case "mysql":
      return <IconMysql className="size-6" />;
    case "postgres":
    case "postgresql":
      return <IconPostgresql className="size-6" />;
    case "redis":
      return <IconRedis className="size-6" />;
    case "mongodb":
      return <IconMongodb className="size-6" />;
    default:
      return null;
  }
};

const getVariant = (status: string) => {
  switch (status) {
    case "running":
      return "success";
    case "failed":
      return "destructive";
    case "pending":
    case "creating":
      return "secondary";
    default:
      return "secondary";
  }
};

const formatUptime = (uptimeSeconds: number | undefined) => {
  if (!uptimeSeconds) return "N/A";

  const duration = intervalToDuration({
    start: 0,
    end: uptimeSeconds * 1000,
  });

  return (
    formatDuration(duration, {
      format: ["hours", "minutes", "seconds"],
      delimiter: " ",
    })
      .replace("hours", "h")
      .replace("hour", "h")
      .replace("minutes", "m")
      .replace("minute", "m")
      .replace("seconds", "s")
      .replace("second", "s")
      .trim() || "0s"
  );
};

const formatCpu = (cpu: number | undefined) => {
  if (cpu === undefined || cpu === null) return "N/A";
  return `${cpu.toFixed(1)}%`;
};

const formatMemory = (memoryBytes: number | undefined) => {
  if (!memoryBytes) return "N/A";

  const kb = memoryBytes / 1024;
  const mb = kb / 1024;
  const gb = mb / 1024;

  if (gb >= 1) {
    return `${gb.toFixed(2)} GB`;
  } else if (mb >= 1) {
    return `${mb.toFixed(2)} MB`;
  } else {
    return `${kb.toFixed(2)} KB`;
  }
};

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text);
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 25,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    transition: {
      duration: 0.2,
    },
  },
};

const pulseVariants: Variants = {
  initial: { scale: 1 },
  pulse: {
    scale: [1, 1.05, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

const filterBarVariants: Variants = {
  hidden: { opacity: 0, y: -20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: "easeOut",
    },
  },
};

export default function DatabasesGridView({ databases }: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const params = useParams() as { workspaceId: string };
  const router = useRouter();

  // Get unique database types
  const databaseTypes = useMemo(() => {
    const types = new Set(databases.map((db) => db.type).filter(Boolean));
    return Array.from(types);
  }, [databases]);

  const onView = (dbId: string) => {
    return router.push(
      `/workspaces/${params.workspaceId}/console/databases/${dbId}/info`,
    );
  };

  const onDelete = (db: WorkspaceDatabase) => {
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        action: "delete",
        workspaceId: params.workspaceId,
        databaseId: db.id,
      }),
      {
        loading: `Deleting database ${db.name}...`,
        success: (data) => {
          router.refresh();
          return data.message;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onStart = (db: WorkspaceDatabase) => {
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        action: "start",
        workspaceId: params.workspaceId,
        databaseId: db.id,
      }),
      {
        loading: `Starting database ${db.name}...`,
        success: (data) => {
          router.refresh();
          return data.message;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onStop = (db: WorkspaceDatabase) => {
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        action: "stop",
        workspaceId: params.workspaceId,
        databaseId: db.id,
      }),
      {
        loading: `Stopping database ${db.name}...`,
        success: (data) => {
          router.refresh();
          return data.message;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  const onRestart = (db: WorkspaceDatabase) => {
    toast.promise(
      onPerformWorkspaceDatabaseActionApiCase({
        action: "restart",
        workspaceId: params.workspaceId,
        databaseId: db.id,
      }),
      {
        loading: `Restarting database ${db.name}...`,
        success: (data) => {
          router.refresh();
          return data.message;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        position: "top-center",
      },
    );
  };

  // Filter databases
  const filteredDatabases = useMemo(() => {
    return databases.filter((db) => {
      const matchesSearch =
        db.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        db.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        db.type?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || db.status === statusFilter;

      const matchesType = typeFilter === "all" || db.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [databases, searchQuery, statusFilter, typeFilter]);

  const hasActiveFilters =
    searchQuery || statusFilter !== "all" || typeFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setTypeFilter("all");
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <motion.div
        variants={filterBarVariants}
        initial="hidden"
        animate="visible"
        className="bg-card border border-border rounded-lg p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <motion.div
            className="relative flex-1"
            whileHover={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
          >
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search databases by name, ID, or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchQuery && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </motion.button>
            )}
          </motion.div>

          {/* Status Filter */}
          <motion.div
            whileHover={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
          >
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-45">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value={DATABASE_STATUS.RUNNING}>Running</SelectItem>
                <SelectItem value={DATABASE_STATUS.STOPPED}>Stopped</SelectItem>
                <SelectItem value={DATABASE_STATUS.FAILED}>Failed</SelectItem>
                <SelectItem value={DATABASE_STATUS.CREATING}>
                  Creating
                </SelectItem>
              </SelectContent>
            </Select>
          </motion.div>

          {/* Type Filter */}
          <motion.div
            whileHover={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
          >
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-45">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {databaseTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </motion.div>
        </div>

        {/* Active Filters & Clear */}
        <AnimatePresence>
          {hasActiveFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground">
                  {filteredDatabases.length} of {databases.length} databases
                </span>
                {searchQuery && (
                  <Badge variant="secondary" className="text-xs">
                    Search: &quot;{searchQuery}&quot;
                  </Badge>
                )}
                {statusFilter !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    Status: {statusFilter}
                  </Badge>
                )}
                {typeFilter !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    Type: {typeFilter}
                  </Badge>
                )}
              </div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-xs"
                >
                  <X className="w-3 h-3 mr-1" />
                  Clear filters
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Database Grid */}
      {filteredDatabases.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-card border border-border rounded-lg p-12 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: "spring" }}
          >
            <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          </motion.div>
          <h3 className="text-lg font-semibold mb-2">No databases found</h3>
          <p className="text-muted-foreground mb-4">
            {hasActiveFilters
              ? "Try adjusting your filters or search query"
              : "Get started by creating your first database"}
          </p>
          {hasActiveFilters && (
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button onClick={clearFilters} variant="outline">
                Clear all filters
              </Button>
            </motion.div>
          )}
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <AnimatePresence mode="popLayout">
            {filteredDatabases.map((db) => {
              const isRunning = db.status === "running";
              const isStopped =
                db.status === "stopped" || db.status === "failed";

              return (
                <motion.div
                  key={db.id}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  layout
                  whileHover={{
                    y: -4,
                    transition: { duration: 0.2 },
                  }}
                  className="bg-card border border-border shadow-xs p-3 rounded-md space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-x-2">
                      <motion.div
                        className="bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border"
                        initial="initial"
                        animate={isRunning ? "animate" : "initial"}
                      >
                        {db.type ? (
                          getDatabaseIcon(db.type)
                        ) : (
                          <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
                            No icon
                          </div>
                        )}
                      </motion.div>
                      <div>
                        <h2 className="text-sm font-semibold">{db.name}</h2>
                        <p className="text-xs text-muted-foreground">
                          {db.type}:{db.version}
                        </p>
                      </div>
                    </div>

                    <motion.div
                      variants={isRunning ? pulseVariants : {}}
                      initial="initial"
                      animate={isRunning ? "pulse" : "initial"}
                    >
                      <Badge
                        variant={getVariant(db.status)}
                        appearance="outline"
                      >
                        {db.status}
                      </Badge>
                    </motion.div>
                  </div>

                  <motion.div
                    className="text-xs space-y-1"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-muted-foreground">Port</h3>
                      <p className="text-brand font-medium">{db.port}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-muted-foreground">PID</h3>
                      <p className="text-brand font-medium">
                        {db.containerMetrics?.pid || "N/A"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-muted-foreground">ID</h3>
                      <div className="flex items-center gap-x-1.5">
                        <p
                          className="text-brand font-medium truncate max-w-25"
                          title={db.id}
                        >
                          {db.id.substring(0, 8)}...
                        </p>
                        <motion.button
                          onClick={() => copyToClipboard(db.id)}
                          className="hover:bg-muted p-0.5 rounded transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>

                  <Separator className="my-2 bg-border/40" />

                  <motion.div
                    className="space-y-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-muted-foreground text-xs">Uptime</h3>
                      <p className="text-sm font-medium">
                        {formatUptime(db.containerMetrics?.uptime)}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 items-center">
                      <motion.div
                        className="flex flex-col items-center"
                        whileHover={{ scale: 1.05 }}
                      >
                        <h4 className="text-muted-foreground text-xs">CPU</h4>
                        <p className="text-sm font-medium">
                          {formatCpu(db.containerMetrics?.cpu)}
                        </p>
                      </motion.div>
                      <motion.div
                        className="flex flex-col items-center"
                        whileHover={{ scale: 1.05 }}
                      >
                        <h4 className="text-muted-foreground text-xs">
                          Memory
                        </h4>
                        <p className="text-sm font-medium">
                          {formatMemory(db.containerMetrics?.memory?.usage)}
                        </p>
                      </motion.div>
                      <motion.div
                        className="flex flex-col items-center"
                        whileHover={{ scale: 1.05 }}
                      >
                        <h4 className="text-muted-foreground text-xs">
                          Connections
                        </h4>
                        <p className="text-sm font-medium">
                          {db.containerMetrics?.connections || "0"}
                        </p>
                      </motion.div>
                    </div>
                  </motion.div>

                  <Separator className="my-2 bg-border/40" />

                  <motion.div
                    className="flex items-center gap-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <AnimatePresence mode="wait">
                      {isRunning ? (
                        <motion.div
                          key="running-buttons"
                          className="flex items-center gap-2 flex-1"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.2 }}
                        >
                          <motion.button
                            onClick={() => onStop(db)}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-destructive/10 cursor-pointer text-destructive hover:bg-destructive/20 rounded-md transition-colors"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                          >
                            <Square className="w-3.5 h-3.5" />
                            Stop
                          </motion.button>
                          <motion.button
                            onClick={() => onRestart(db)}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-secondary hover:bg-secondary/80 rounded-md transition-colors cursor-pointer"
                            whileHover={{ scale: 1.02 }}
                            type="button"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            Restart
                          </motion.button>
                        </motion.div>
                      ) : isStopped ? (
                        <motion.div
                          key="stopped-buttons"
                          className="flex items-center gap-2 flex-1"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.2 }}
                        >
                          <motion.button
                            onClick={() => onStart(db)}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-secondary hover:bg-secondary/80 rounded-md transition-colors cursor-pointer"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Start
                          </motion.button>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="pending-button"
                          className="flex-1"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                        >
                          <button
                            disabled
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-secondary/50 text-muted-foreground rounded-md cursor-not-allowed"
                            type="button"
                          >
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{
                                duration: 1,
                                repeat: Infinity,
                                ease: "linear",
                              }}
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </motion.div>
                            Pending...
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Delete button - always available */}
                    <motion.button
                      onClick={() => onDelete(db)}
                      className="px-3 py-1.5 text-xs font-medium bg-destructive/10 cursor-pointer text-destructive hover:bg-destructive/20 rounded-md transition-colors"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      title="Delete database"
                      type="button"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>

                    {/* View button - always available */}
                    <motion.button
                      onClick={() => onView?.(db.id)}
                      className="px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 rounded-md transition-colors cursor-pointer"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      title="View database details"
                      type="button"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </motion.button>
                  </motion.div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
