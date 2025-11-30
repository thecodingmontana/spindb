import createApp from "@/lib/create-app";
import databaseRouter from "./routes/databases/index.routes";
import { configureOpenAPI } from "./lib/configure-open-api";

const app = createApp();
const apiV1 = createApp();

apiV1.route("/databases", databaseRouter);

app.route("/api/v1", apiV1);

configureOpenAPI(app);

export default app;
