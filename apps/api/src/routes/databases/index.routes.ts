import { createRouter } from "@/lib/create-app";
import { authMiddleware, requireAuth } from "@/middlewares/auth";
import createDatabaseRouter from "./create.routes";
import allDatabaseRouter from "./all.routes";
import actionDatabaseRouter from "./action.routes";
import testDatabaseRouter from "./test.routes";
import statusDatabaseRouter from "./status.routes";

const databaseRouter = createRouter();

// Apply auth middleware to populate user/session from cookies
databaseRouter.use("*", authMiddleware);

// Require authentication for all database routes
databaseRouter.use("*", requireAuth);

const routes = [
  {
    path: "/create",
    router: createDatabaseRouter,
  },
  {
    path: "/all",
    router: allDatabaseRouter,
  },
  {
    path: "/:id/action",
    router: actionDatabaseRouter,
  },
  {
    path: "/:id/test",
    router: testDatabaseRouter,
  },
  {
    path: "/status/:jobId",
    router: statusDatabaseRouter,
  },
];

for (const route of routes) {
  databaseRouter.route(`${route.path}`, route.router);
}

export default databaseRouter;
