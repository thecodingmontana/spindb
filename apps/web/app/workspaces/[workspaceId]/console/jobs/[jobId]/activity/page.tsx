import RadialProgress from "@repo/ui/components/common/radial-progress";
import { IconActivity } from "@repo/ui/svgs/icons/activity";
import { IconInformationCircle } from "@repo/ui/svgs/icons/information-circle";

export default async function WorkspaceSingleJobActivityPage(props: {
  params: Promise<{ workspaceId: string; jobId: string }>;
}) {
  const params = await props.params;

  console.log(params);
  return (
    <div className="space-y-5 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-x-1">
          <IconActivity className="w-7 h-auto" />
          <h2 className="text-xl font-semibold">Activity</h2>
        </div>
        <RadialProgress progress={110} className="w-10 h-auto" />
      </div>

      <div className="bg-card border border-border shadow-xs black/5 p-4 rounded-md space-y-3">
        <h3 className="text-sm text-muted-foreground uppercase">Job Details</h3>

        <div className="space-y-5">
          <div className="grid grid-cols-4 gap-5">
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Job ID</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Database ID</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Type</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Status</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-5">
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Database Type</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Name</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Version</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
            <div>
              <div className="flex items-center gap-x-1">
                <IconInformationCircle />
                <h4>Queued Job ID</h4>
              </div>
              <p className="text-sm">database_create</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
