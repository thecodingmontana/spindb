import { createRouter } from "@/lib/create-app";
import { authMiddleware, requireAuth } from "@/middlewares/auth";
import allRouter from "./all.routes";
import infoRouter from "./info.routes";
import workspaceCreateRouter from "./create.routes";
import uploadRouter from "./image/upload.routes";
import databaseRouter from "./databases/index.routes";
import statsRouter from "./stats.routes";

const workspaceRouter = createRouter();

// Apply auth middleware to populate user/session from cookies
workspaceRouter.use("*", authMiddleware);

// Require authentication for all workspace routes
workspaceRouter.use("*", requireAuth);

workspaceRouter.route(`/:userId/all`, allRouter);
workspaceRouter.route("/create", workspaceCreateRouter);
workspaceRouter.route("/:workspaceId/info", infoRouter);
workspaceRouter.route("/images/upload", uploadRouter);

workspaceRouter.route("/:workspaceId/databases", databaseRouter);
workspaceRouter.route("/:workspaceId/stats", statsRouter);

export default workspaceRouter;
