import ConsoleLayoutWrapper from "@/components/workspace/console/console-layout-wrapper";

export default async function WorkspaceConsoleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ workspaceId: string }>;
}>) {
  const { workspaceId } = await params;
  console.log("WorkspaceConsoleLayout", workspaceId);
  return <ConsoleLayoutWrapper>{children}</ConsoleLayoutWrapper>;
}
