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

databaseRouter.route("/create", createDatabaseRouter);
databaseRouter.route("/all", allDatabaseRouter);
databaseRouter.route("/action", actionDatabaseRouter);
databaseRouter.route("/test", testDatabaseRouter);
databaseRouter.route("/jobs", jobsDatabaseRouter);
databaseRouter.route("/info", infoDatabaseRouter);
databaseRouter.route("/logs", logsDatabaseRouter);
databaseRouter.route("/metrics", metricsDatabaseRouter);

// Jobs

// Backups
databaseRouter.route("/backups", backupDatabaseRouter);

export default databaseRouter;
