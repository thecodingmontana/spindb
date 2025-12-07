import { createRouter } from "@/lib/create-app";
import allRouter from "./all.routes";
import infoRouter from "./info.routes";
import workspaceCreateRouter from "./create.routes";

const workspaceRouter = createRouter();

const routes = [
  {
    path: "/all",
    router: allRouter,
  },
  {
    path: "/info",
    router: infoRouter,
  },
  {
    path: "/create",
    router: workspaceCreateRouter,
  },
];

for (const route of routes) {
  workspaceRouter.route(`${route.path}`, route.router);
}

export default workspaceRouter;
