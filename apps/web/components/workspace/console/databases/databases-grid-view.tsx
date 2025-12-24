import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { Badge } from "@repo/ui/components/ui/badge";
import { Separator } from "@repo/ui/components/ui/separator";
import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconRedis } from "@repo/ui/svgs/icons/redis";
import { Copy } from "lucide-react";

interface Props {
  databases: WorkspaceDatabase[];
}

const getDatabaseIcon = (dbType: string) => {
  switch (dbType?.toLowerCase()) {
    case "mysql":
      return <IconMysql className="size-6" />;
    case "postgres":
    case "postgresql":
      return <IconPostgresql className="size-6" />;
    case "redis":
      return <IconRedis className="size-6" />;
    case "mongo":
      return <IconMongodb className="size-6" />;
    default:
      return null;
  }
};

const getVariant = (status: string) => {
  switch (status) {
    case "running":
      return "success";
    case "failed":
      return "destructive";
    case "pending":
      return "secondary";
    default:
      return "secondary";
  }
};

export default function DatabasesGridView({ databases }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {databases.map((db) => (
        <div
          key={db.id}
          className="bg-card border border-border shadow-xs p-3 rounded-md space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-x-2">
              <div className="bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border">
                {db.type ? (
                  getDatabaseIcon(db.type)
                ) : (
                  <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
                    No icon
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-sm font-semibold">{db.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {db.type}:{db.version}
                </p>
              </div>
            </div>

            <Badge variant={getVariant(db.status)} appearance="outline">
              {db.status}
            </Badge>
          </div>
          <div className="text-xs">
            <div className="flex items-center justify-between">
              <h3>Port</h3>
              <p className="text-brand">{db.port}</p>
            </div>
            <div className="flex items-center justify-between">
              <h3>PID</h3>
              <p className="text-brand">{db.containerMetrics?.pid || "N/A"}</p>
            </div>
            <div className="flex items-center justify-between">
              <h3>ID</h3>
              <div className="flex items-center gap-x-1.5">
                <p className="text-brand">{db.id}</p>
                <Copy className="w-4 h-auto" />
              </div>
            </div>
          </div>
          <Separator className="my-2 bg-border/40" />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-muted-foreground text-xs">Uptime</h3>
              <p className="text-brand">
                {db.containerMetrics?.uptime || "N/A"}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <div className="flex flex-col items-center">
                <h4 className="text-muted-foreground text-xs">CPU</h4>
                <p className="text-sm">{db.containerMetrics?.cpu || "N/A"}</p>
              </div>
              <div className="flex flex-col items-center">
                <h4 className="text-muted-foreground text-xs">Memory</h4>
                <p className="text-sm">
                  {db.containerMetrics?.memory.usage || "N/A"}
                </p>
              </div>
              <div className="flex flex-col items-center">
                <h4 className="text-muted-foreground text-xs">Connections</h4>
                <p className="text-sm">
                  {db.containerMetrics?.connections || "N/A"}
                </p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
