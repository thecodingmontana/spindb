import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";

interface Props {
  databases: WorkspaceDatabase[];
}

export default function DatabasesTableView({ databases }: Props) {
  return <div>Databases Table {databases.length}</div>;
}
