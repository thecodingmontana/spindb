import { createRouter } from "@/lib/create-app";
import send_verification_code from "./send-verification-code.route";
import signup from "./signup.route";
import { rateLimiter } from "@/middlewares/rate-limiter";

export const signupRouter = createRouter();

const routes = [
  { path: "/send-verification-code", router: send_verification_code },
  { path: "", router: signup },
];

signupRouter.use(
  "*",
  rateLimiter({ windowMs: 60_000, max: 5, keyPrefix: "rl-auth-signup" }),
);

for (const route of routes) {
  signupRouter.route(`${route.path}`, route.router);
}

export default signupRouter;
