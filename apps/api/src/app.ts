import createApp from "@/lib/create-app";
import { configureOpenAPI } from "./lib/configure-open-api";
import router from "./routes/index.routes";
import { authMiddleware } from "./middlewares/auth";

const app = createApp();

router.use("*", authMiddleware);
app.route("/api/v1", router);

configureOpenAPI(app);

export default app;
