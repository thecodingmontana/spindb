"use client";

import type { WorkspaceJob } from "@repo/shared/zod-schema/jobs";
import { useEffect, useState } from "react";
import JobsTable from "./jobs-table";

interface Props {
  jobs: WorkspaceJob[];
}

export default function JobsTableWrapper({ jobs }: Props) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  return <JobsTable jobs={jobs} />;
}
