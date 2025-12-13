import { createRouter } from "@/lib/create-app";
import jobStatusRouter from "./status.routes";

const router = createRouter();

router.route(":jobId/status", jobStatusRouter);

export default router;
