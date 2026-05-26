"use client";

import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { useSyncExternalStore } from "react";
import DatabasesTable from "./databases-table";

interface Props {
  databases: WorkspaceDatabase[];
}

const emptySubscribe = () => () => {};

export default function DatabasesTableWrapper({ databases }: Props) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!isMounted) {
    return null;
  }
  return <DatabasesTable databases={databases} />;
}
