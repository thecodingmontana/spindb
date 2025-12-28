import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import DatabasesTableWrapper from "./table/databases-table-wrapper";

interface Props {
  databases: WorkspaceDatabase[];
}

export default function DatabasesTableView({ databases }: Props) {
  return <DatabasesTableWrapper databases={databases} />;
}
