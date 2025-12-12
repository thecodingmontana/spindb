import { createRouter } from "@/lib/create-app";
import createBackupRouter from "./create.routes";
import allBackupRouter from "./all.routes";
import downloadBackRouter from "./download.routes";
import removeBackupRouter from "./remove.routes";
import restoreBackupRouter from "./restore.routes";

const router = createRouter();

const backupRoutes = [
  {
    path: "/create",
    router: createBackupRouter,
  },
  {
    path: ":backupId/all",
    router: allBackupRouter,
  },
  {
    path: ":backupId/download",
    router: downloadBackRouter,
  },
  {
    path: ":backupId/remove",
    router: removeBackupRouter,
  },
  {
    path: ":backupId/restore",
    router: restoreBackupRouter,
  },
];

for (const route of backupRoutes) {
  router.route(route.path, route.router);
}

export default router;
