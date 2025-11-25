import createApp from "@/lib/create-app";
import databaseRouter from "./routes/databases/index.routes";
import { configureOpenAPI } from "./lib/configure-open-api";

const app = createApp();

const routes = [
  {
    path: "/databases",
    router: databaseRouter,
  },
];

configureOpenAPI(app);

for (const router of routes) {
  app.route(`${router.path}`, router.router);
}

app.route("/api/v1", app);

export default app;
