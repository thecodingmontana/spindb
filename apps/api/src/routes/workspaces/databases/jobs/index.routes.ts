import { createRouter } from "@/lib/create-app";
import jobStatusRouter from "./status.routes";
import jobAllRouter from "./all.routes";
import jobRemoveRouter from "./remove.routes";

const router = createRouter();

router.route("all", jobAllRouter);
router.route(":jobId/status", jobStatusRouter);
router.route(":jobId/remove", jobRemoveRouter);

export default router;
