export default async function DatabaseBackupsPage(props: {
  params: Promise<{ workspaceId: string; databaseId: string }>;
}) {
  const params = await props.params;
  return <div>Params {JSON.stringify(params)}</div>;
}
