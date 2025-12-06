import createApp from "@/lib/create-app";
import databaseRouter from "./routes/databases/index.routes";
import { configureOpenAPI } from "./lib/configure-open-api";
import authRouter from "./routes/auth/index.route";

const app = createApp();
const apiV1 = createApp();

const routes = [
  {
    path: "/databases",
    router: databaseRouter,
  },
  {
    path: "/auth",
    router: authRouter,
  },
];

for (const route of routes) {
  apiV1.route(route.path, route.router);
}

app.route("/api/v1", apiV1);

configureOpenAPI(app);

export default app;
