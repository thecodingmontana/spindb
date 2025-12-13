// src/routes/databases/index.routes.ts
import { createRouter } from "@/lib/create-app";
import { authMiddleware, requireAuth } from "@/middlewares/auth";

import createDatabaseRouter from "./create.routes";
import allDatabaseRouter from "./all.routes";
import actionDatabaseRouter from "./action.routes";
import testDatabaseRouter from "./test.routes";
import jobsDatabaseRouter from "./jobs/index.routes";
import backupDatabaseRouter from "./backups/index.routes";
import infoDatabaseRouter from "./info.routes";
import logsDatabaseRouter from "./logs.routes";
import metricsDatabaseRouter from "./metrics.routes";

const databaseRouter = createRouter();

// Apply auth middleware to populate user/session from cookies
databaseRouter.use("*", authMiddleware);

// Require authentication for all database routes
databaseRouter.use("*", requireAuth);

const routesWithDatabaseId = [
  {
    path: "/action",
    router: actionDatabaseRouter,
  },
  {
    path: "/action",
    router: actionDatabaseRouter,
  },
  {
    path: "/info",
    router: infoDatabaseRouter,
  },
  {
    path: "/logs",
    router: logsDatabaseRouter,
  },
  {
    path: "/metrics",
    router: metricsDatabaseRouter,
  },
  {
    path: "/backups",
    router: backupDatabaseRouter,
  },
];

databaseRouter.route("/create", createDatabaseRouter);
databaseRouter.route("/all", allDatabaseRouter);
databaseRouter.route("/test", testDatabaseRouter);

for (const route of routesWithDatabaseId) {
  databaseRouter.route(`:databaseId${route.path}`, route.router);
}

databaseRouter.route("/jobs", jobsDatabaseRouter);

export default databaseRouter;
