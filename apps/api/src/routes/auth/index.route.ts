import { createRouter } from "@/lib/create-app";
import signinRouter from "./signin/index.route";
import signoutRouter from "./signout.route";
import signupRouter from "./signup/index.route";
import meRouter from "./me.route";
import resendVerificationCodeRouter from "./resend-verification-code.route";
import oauthRouter from "./oauth/index.route";

export const authRouter = createRouter();

const routes = [
  { path: "/signin", router: signinRouter },
  { path: "/signup", router: signupRouter },
  { path: "/resend-verification-code", router: resendVerificationCodeRouter },
  { path: "/oauth", router: oauthRouter },
  { path: "/signout", router: signoutRouter },
  { path: "/me", router: meRouter },
];

for (const route of routes) {
  authRouter.route(`${route.path}`, route.router);
}

authRouter.get("/csrf", (c) => {
  const csrfToken = c.get("csrfToken");
  return c.json({ csrfToken });
});

export default authRouter;
