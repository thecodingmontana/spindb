import type { WorkspaceDatabase } from "@repo/shared/zod-schema/databases";
import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconRedis } from "@repo/ui/svgs/icons/redis";

interface Props {
  database: WorkspaceDatabase;
}

const getDatabaseIcon = (dbType: string) => {
  switch (dbType?.toLowerCase()) {
    case "mysql":
      return <IconMysql className="h-8 w-8" />;
    case "postgres":
    case "postgresql":
      return <IconPostgresql className="h-8 w-8" />;
    case "redis":
      return <IconRedis className="h-8 w-8" />;
    case "mongodb":
      return <IconMongodb className="h-8 w-8" />;
    default:
      return null;
  }
};

export default function DatabaseTypeColumn({ database: db }: Props) {
  return (
    <div className="flex items-center gap-3">
      <div className="bg-muted relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border">
        {db.type ? (
          getDatabaseIcon(db.type)
        ) : (
          <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
            No icon
          </div>
        )}
      </div>
      <div className="space-y-px">
        <div className="text-foreground font-medium">
          {db.name || "Unknown Database"}
        </div>
        <div className="text-muted-foreground text-sm">
          {db.type || "Unknown"} {db.version && `v${db.version}`}
        </div>
      </div>
    </div>
  );
}
