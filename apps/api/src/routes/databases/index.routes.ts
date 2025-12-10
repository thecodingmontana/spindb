// src/routes/databases/index.routes.ts
import { createRouter } from "@/lib/create-app";
import { authMiddleware, requireAuth } from "@/middlewares/auth";

import createDatabaseRouter from "./create.routes";
import allDatabaseRouter from "./all.routes";
import actionDatabaseRouter from "./action.routes";
import testDatabaseRouter from "./test.routes";
import statusDatabaseRouter from "./status.routes";
import backupDatabaseRouter from "./backup.routes";
import infoDatabaseRouter from "./info.routes";
import logsDatabaseRouter from "./logs.routes";
import metricsDatabaseRouter from "./metrics.routes";

const databaseRouter = createRouter();

// Apply auth middleware to populate user/session from cookies
databaseRouter.use("*", authMiddleware);

// Require authentication for all database routes
databaseRouter.use("*", requireAuth);

// Mount each sub-router at the root so their internal paths are used directly.
// Each router already declares its own internal path segments (e.g. "/{database_id}/backups")
// Mounting at "/" preserves those internal paths.
const routers = [
  createDatabaseRouter,
  allDatabaseRouter,
  actionDatabaseRouter,
  testDatabaseRouter,
  statusDatabaseRouter,
  backupDatabaseRouter,
  infoDatabaseRouter,
  logsDatabaseRouter,
  metricsDatabaseRouter,
];

for (const r of routers) {
  // Mount at root so the child router's declared paths are used as-is.
  databaseRouter.route("/", r);
}

export default databaseRouter;
