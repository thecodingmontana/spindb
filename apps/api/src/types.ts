import { type OpenAPIHono } from "@hono/zod-openapi";
import type { PinoLogger } from "hono-pino";
import type { User, Session } from "@repo/shared/types/index";

export type AppBindings = {
  Variables: {
    logger: PinoLogger;
    csrfToken?: string;
    user: User | null;
    session: Session | null;
  };
};

export type AppOpenAPI = OpenAPIHono<AppBindings>;
