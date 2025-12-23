import { IconActivity } from "@repo/ui/svgs/icons/activity";
import { QueryClient } from "@tanstack/react-query";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import JobsTableWrapper from "@/components/workspace/console/jobs/table/jobs-table-wrapper";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceJobsServerQuery } from "@/lib/queries/jobs";

export default async function JobsListPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const data = await getServerSession(cookieHeader);

  if (!data?.session) {
    return redirect("/auth/signin");
  }

  const queryClient = new QueryClient();

  const jobs = await queryClient.fetchQuery(
    getWorkspaceJobsServerQuery(workspaceId, cookieHeader, {
      limit: 0,
    }),
  );

  const hasJobs = jobs && jobs.length > 0;

  return (
    <div className="space-y-5 p-5">
      <div>
        <h2 className="text-2xl font-semibold">Jobs List</h2>
        <p className="text-muted-foreground text-sm">
          Manage all jobs in the workspace.
        </p>
      </div>

      {!hasJobs ? (
        <div className="my-16 flex items-center justify-center">
          <div className="mx-auto max-w-xs space-y-3">
            <div className="text-brand bg-brand/10 mx-auto grid size-32 place-content-center rounded-full">
              <IconActivity className="h-auto w-20" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold">No Records</h3>
              <p className="text-muted-foreground text-sm">
                There haven&apos;t been any created jobs yet. All jobs will be
                listed here.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <JobsTableWrapper jobs={jobs} />
      )}
    </div>
  );
}
