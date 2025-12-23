import { createRouter } from "@/lib/create-app";
import jobAllRouter from "./all.routes";
import jobsBulkRemoveRouter from "./bulk-remove.routes";
import jobRemoveRouter from "./remove.routes";
import jobStatusRouter from "./status.routes";

const router = createRouter();

router.route("all", jobAllRouter);
router.route(":jobId/status", jobStatusRouter);
router.route(":jobId/remove", jobRemoveRouter);
router.route("/remove/bulk", jobsBulkRemoveRouter);

export default router;
