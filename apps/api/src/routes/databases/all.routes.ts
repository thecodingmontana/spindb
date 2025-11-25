import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import { ContainerSummarySchema } from "@/types";
import Dockerode from "dockerode";

const router = createRouter();
const docker = new Dockerode();

router.openapi(
  createRoute({
    method: "get",
    path: "",
    tags: ["Databases"],
    summary: "List database containers",
    description:
      "Returns a list of all MySQL, PostgreSQL, MongoDB, and Redis containers managed by this service.",
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.array(ContainerSummarySchema),
        "List of database containers",
      ),
    },
  }),
  async (c) => {
    const containers = await docker.listContainers({ all: true });
    const dbContainers = containers.filter(
      (cont) =>
        cont.Image.startsWith("mysql") ||
        cont.Image.startsWith("postgres") ||
        cont.Image.startsWith("mongo") ||
        cont.Image.startsWith("redis"),
    );

    const result = dbContainers.map((cont) => ({
      id: cont.Id,
      type:
        cont.Image.split(":")[0].split("/").pop() || cont.Image.split(":")[0],
      version: cont.Image.split(":")[1] || "latest",
      status: cont.Status,
      ports: cont.Ports,
    }));

    return c.json(result, HttpStatusCodes.OK);
  },
);

export default router;
