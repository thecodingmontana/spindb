import { Scalar } from "@scalar/hono-api-reference";
import packageJSON from "../../package.json" with { type: "json" };
import type { AppOpenAPI } from "@/types";

export function configureOpenAPI(app: AppOpenAPI) {
  app.doc("/open-api.json", {
    openapi: "3.0.0",
    info: {
      version: packageJSON.version,
      title: "SpinDB API",
    },
  });

  app.get(
    "/docs",
    Scalar({
      url: "/open-api.json",
      theme: "deepSpace",
      pageTitle: "SpinDB API Reference",
    }),
  );
}
