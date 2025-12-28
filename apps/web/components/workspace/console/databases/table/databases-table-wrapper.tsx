"use client";

import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { useEffect, useState } from "react";
import DatabasesTable from "./databases-table";

interface Props {
  databases: WorkspaceDatabase[];
}

export default function DatabasesTableWrapper({ databases }: Props) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }
  return <DatabasesTable databases={databases} />;
}
