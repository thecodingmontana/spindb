import { createRouter } from "@/lib/create-app";
import googleRouter from "./google/index.route";
import googleCallbackRouter from "./google/callback.route";

const oauthRouter = createRouter();

const routes = [
  { path: "/google/callback", router: googleCallbackRouter },
  { path: "/google", router: googleRouter },
];

oauthRouter.use("*", async (c, next) => {
  console.log("[OAuth Router] Incoming request:", {
    method: c.req.method,
    path: c.req.path,
    url: c.req.url,
  });
  await next();
  console.log("[OAuth Router] Response status:", c.res.status);
});

for (const route of routes) {
  oauthRouter.route(`${route.path}`, route.router);
}

export default oauthRouter;
