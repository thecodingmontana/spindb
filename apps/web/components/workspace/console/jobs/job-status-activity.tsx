"use client";

import RadialProgress from "@repo/ui/components/common/radial-progress";
import { IconActivity } from "@repo/ui/svgs/icons/activity";
import { IconInformationCircle } from "@repo/ui/svgs/icons/information-circle";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getWorkspaceJobStatusQuery } from "@/lib/queries/jobs";

export default function JobStatusActivity() {
  const params = useParams<{ workspaceId: string; jobId: string }>();
  const workspaceId = params.workspaceId;
  const jobId = params.jobId;

  // Live duration counter
  const [liveDuration, setLiveDuration] = useState(0);

  // Determine if job is in a terminal state
  const isTerminalState = useCallback((status: string | undefined) => {
    return status === "completed" || status === "failed";
  }, []);

  const { data: job, isLoading } = useQuery({
    ...getWorkspaceJobStatusQuery(workspaceId, jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      // Stop polling if job is completed or failed
      if (isTerminalState(status)) {
        return false;
      }
      // Poll every 2 seconds for active jobs
      return 2000;
    },
    refetchIntervalInBackground: true,
    staleTime: 0, // Always consider data stale to enable refetching
  });

  // capture startedAt separately to make type-narrowing obvious to TS
  const startedAt = job?.startedAt ?? null;

  // Update live duration counter
  useEffect(() => {
    if (!startedAt) return;

    const updateDuration = () => {
      const start = new Date(startedAt).getTime();
      const end = job?.completedAt
        ? new Date(job.completedAt).getTime()
        : Date.now();
      const durationInSeconds = Math.floor((end - start) / 1000);
      setLiveDuration(durationInSeconds);
    };

    // Initial update
    updateDuration();

    // Only set interval if job is still running
    if (!isTerminalState(job?.status)) {
      const interval = setInterval(updateDuration, 1000);
      return () => clearInterval(interval);
    }
  }, [startedAt, job?.completedAt, job?.status, isTerminalState]);

  // Calculate progress with memoization
  const progress = useMemo(() => {
    if (!job) return 0;
    if (job.status === "completed") return 100;
    if (job.status === "failed") return job.progress || 0;
    return job.progress || 0;
  }, [job]);

  // Format timestamp for logs (MMM dd HH:mm:ss.SS format)
  const formatLogTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const month = format(date, "MMM").toUpperCase();
    const day = format(date, "dd");
    const time = format(date, "HH:mm:ss");
    const milliseconds = format(date, "SS");
    return `${month} ${day} ${time}.${milliseconds}`;
  };

  // Format timestamp for job details
  const formatTimestamp = (timestamp: string | null) => {
    if (!timestamp) return "N/A";
    return format(new Date(timestamp), "PPpp");
  };

  // Format duration dynamically
  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (minutes < 60) return `${minutes}m ${secs}s`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m ${secs}s`;
  };

  // Get status badge text
  const getStatusText = (status: string) => {
    switch (status) {
      case "completed":
        return "Completed";
      case "failed":
        return "Failed";
      case "running":
        return "Running";
      case "pending":
        return "Pending";
      default:
        return status;
    }
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600 bg-green-50 border-green-200";
      case "failed":
        return "text-red-600 bg-red-50 border-red-200";
      case "running":
        return "text-blue-600 bg-blue-50 border-blue-200";
      case "pending":
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  // Get log level color
  const getLogLevelColor = (level: string) => {
    switch (level) {
      case "error":
        return "text-red-400";
      case "warn":
        return "text-yellow-400";
      case "info":
        return "text-brand";
      default:
        return "text-gray-400";
    }
  };

  if (isLoading || !job) {
    return (
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-x-3">
          <IconActivity className="w-7 h-auto" />
          <h2 className="text-xl font-semibold">Job Activity</h2>
          {!isTerminalState(job.status) && (
            <span className="flex items-center gap-x-1.5 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-medium">Updating</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-x-4">
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Duration</div>
            <div className="text-sm font-semibold tabular-nums">
              {formatDuration(liveDuration)}
            </div>
          </div>
          <RadialProgress progress={progress} className="w-10 h-auto" />
        </div>
      </div>

      {/* Job Details */}
      <div className="bg-card border border-border shadow-sm p-5 rounded-lg space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Job Details
          </h3>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(
              job.status,
            )}`}
          >
            {getStatusText(job.status)}
          </span>
        </div>

        <div className="space-y-4">
          {/* Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-x-1 text-muted-foreground">
                <IconInformationCircle className="w-4 h-4" />
                <h4 className="text-xs font-medium">Job ID</h4>
              </div>
              <p className="text-sm font-mono truncate" title={job.jobId}>
                {job.jobId}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-x-1 text-muted-foreground">
                <IconInformationCircle className="w-4 h-4" />
                <h4 className="text-xs font-medium">Database ID</h4>
              </div>
              <p
                className="text-sm font-mono truncate"
                title={job.databaseId || "N/A"}
              >
                {job.databaseId || "N/A"}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-x-1 text-muted-foreground">
                <IconInformationCircle className="w-4 h-4" />
                <h4 className="text-xs font-medium">Type</h4>
              </div>
              <p className="text-sm">{job.type}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-x-1 text-muted-foreground">
                <IconInformationCircle className="w-4 h-4" />
                <h4 className="text-xs font-medium">Started At</h4>
              </div>
              <p className="text-sm">{formatTimestamp(job.startedAt)}</p>
            </div>
          </div>

          {/* Row 2 - Metadata */}
          {job.metadata && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {job.metadata.databaseType && (
                <div className="space-y-1">
                  <div className="flex items-center gap-x-1 text-muted-foreground">
                    <IconInformationCircle className="w-4 h-4" />
                    <h4 className="text-xs font-medium">Database Type</h4>
                  </div>
                  <p className="text-sm capitalize">
                    {job.metadata.databaseType}
                  </p>
                </div>
              )}
              {job.metadata.name && (
                <div className="space-y-1">
                  <div className="flex items-center gap-x-1 text-muted-foreground">
                    <IconInformationCircle className="w-4 h-4" />
                    <h4 className="text-xs font-medium">Name</h4>
                  </div>
                  <p className="text-sm">{job.metadata.name}</p>
                </div>
              )}
              {job.metadata.version && (
                <div className="space-y-1">
                  <div className="flex items-center gap-x-1 text-muted-foreground">
                    <IconInformationCircle className="w-4 h-4" />
                    <h4 className="text-xs font-medium">Version</h4>
                  </div>
                  <p className="text-sm">{job.metadata.version}</p>
                </div>
              )}
              {job.metadata.queueJobId && (
                <div className="space-y-1">
                  <div className="flex items-center gap-x-1 text-muted-foreground">
                    <IconInformationCircle className="w-4 h-4" />
                    <h4 className="text-xs font-medium">Queue Job ID</h4>
                  </div>
                  <p className="font-mono text-xs">{job.metadata.queueJobId}</p>
                </div>
              )}
            </div>
          )}

          {/* Completed At */}
          {job.completedAt && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-x-1 text-muted-foreground">
                  <IconInformationCircle className="w-4 h-4" />
                  <h4 className="text-xs font-medium">Completed At</h4>
                </div>
                <p className="text-sm">{formatTimestamp(job.completedAt)}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Error Message */}
      {job.error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg">
          <div className="flex items-start gap-x-2">
            <IconInformationCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium mb-1">Error</h4>
              <p className="text-sm">{job.error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Logs */}
      <div className="bg-[#0a0e1a] border border-gray-800 shadow-sm rounded-lg overflow-hidden">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
            Logs
          </h3>
        </div>
        <div
          className="max-h-125 scrollbar-thin overflow-y-auto font-mono [&::-webkit-scrollbar]:w-1
          [&::-webkit-scrollbar-track]:rounded-full
          [&::-webkit-scrollbar-track]:bg-gray-transparent
          [&::-webkit-scrollbar-thumb]:rounded-full
          [&::-webkit-scrollbar-thumb]:bg-gray-300
          dark:[&::-webkit-scrollbar-track]:bg-neutral-700
          dark:[&::-webkit-scrollbar-thumb]:bg-neutral-500 text-[13px]"
        >
          {job.logs.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No logs available yet
            </div>
          ) : (
            <div className="p-4 space-y-1">
              {job.logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-x-3 py-0.5 hover:bg-white/5 transition-colors px-2 -mx-2 rounded leading-tight"
                >
                  <span className="text-gray-500 tabular-nums shrink-0 min-w-35">
                    {formatLogTimestamp(log.timestamp)}
                  </span>
                  <span
                    className={`font-semibold uppercase shrink-0 min-w-11.25 ${getLogLevelColor(
                      log.level,
                    )}`}
                  >
                    {log.level}
                  </span>
                  <p className="text-gray-300 flex-1 wrap-break-word">
                    {log.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
