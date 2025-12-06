import { createRouter } from "@/lib/create-app";
import send_verification_code from "./send-verification-code.route";
import signin from "./signin.route";
import { rateLimiter } from "@/middlewares/rate-limiter";

export const signinRouter = createRouter();

const routes = [
  { path: "/send-verification-code", router: send_verification_code },
  { path: "", router: signin },
];

signinRouter.use(
  "*",
  rateLimiter({ windowMs: 60_000, max: 5, keyPrefix: "rl-auth-signin" }),
);

for (const route of routes) {
  signinRouter.route(`${route.path}`, route.router);
}

export default signinRouter;
