import createApp from "@/lib/create-app";
import { configureOpenAPI } from "./lib/configure-open-api";
import router from "./routes/index.routes";

const app = createApp();

app.route("/api/v1", router);

configureOpenAPI(app);

export default app;
