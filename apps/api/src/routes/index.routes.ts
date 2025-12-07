import { createRouter } from "@/lib/create-app";
import databaseRouter from "./databases/index.routes";
import authRouter from "./auth/index.route";
import workspaceRouter from "./workspaces/index.routes";

const router = createRouter();

const routes = [
  {
    path: "/databases",
    router: databaseRouter,
  },
  {
    path: "/auth",
    router: authRouter,
  },
  {
    path: "/workspaces",
    router: workspaceRouter,
  },
];

for (const route of routes) {
  router.route(route.path, route.router);
}

export default router;
