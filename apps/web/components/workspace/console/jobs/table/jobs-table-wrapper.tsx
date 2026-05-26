"use client";

import type { WorkspaceJob } from "@repo/shared/zod-schema/jobs";
import { useSyncExternalStore } from "react";
import JobsTable from "./jobs-table";

interface Props {
  jobs: WorkspaceJob[];
}

const emptySubscribe = () => () => {};

export default function JobsTableWrapper({ jobs }: Props) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!isMounted) {
    return null;
  }

  return <JobsTable jobs={jobs} />;
}
