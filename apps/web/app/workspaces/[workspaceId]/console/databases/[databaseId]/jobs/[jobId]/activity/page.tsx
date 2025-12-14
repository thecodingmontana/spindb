export default async function DatabaseJobActivityPage(props: {
  params: Promise<{ workspaceId: string; databaseId: string; jobId: string }>;
}) {
  const params = await props.params;
  return <div>Params {JSON.stringify(params)}</div>;
}
