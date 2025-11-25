import { createRouter } from "@/lib/create-app";
import createDatabaseRouter from "./create.routes";
import allDatabaseRouter from "./all.routes";
import actionDatabaseRouter from "./action.routes";
import testDatabaseRouter from "./test.routes";
import statusDatabaseRouter from "./status.routes";

const databaseRouter = createRouter();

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
  databaseRouter.route(`/database${route.path}`, route.router);
}

export default databaseRouter;
