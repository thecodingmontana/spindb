/* eslint-disable @typescript-eslint/no-explicit-any */
import { createRouter } from "@/lib/create-app";
import { createRoute, z } from "@hono/zod-openapi";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { jsonContent } from "stoker/openapi/helpers";
import Dockerode from "dockerode";

const router = createRouter();
const docker = new Dockerode();

router.openapi(
  createRoute({
    method: "post",
    path: "",
    tags: ["Databases"],
    summary: "Control database container",
    request: {
      params: z.object({
        id: z.string(),
        action: z.enum(["start", "stop", "remove"]),
      }),
    },
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        z.object({ message: z.string() }),
        "Action completed",
      ),
      [HttpStatusCodes.NOT_FOUND]: jsonContent(
        z.object({ error: z.string() }),
        "Container not found",
      ),
      [HttpStatusCodes.BAD_REQUEST]: jsonContent(
        z.object({ error: z.string() }),
        "Invalid action",
      ),
    },
  }),
  async (c) => {
    const { id, action } = c.req.valid("param");

    const container = docker.getContainer(id);

    try {
      if (action === "start") await container.start();
      else if (action === "stop") await container.stop();
      else if (action === "remove") await container.remove({ force: true });
    } catch (err: any) {
      if (err.statusCode === 404) {
        return c.json(
          { error: "Container not found" },
          HttpStatusCodes.NOT_FOUND,
        );
      }
      throw err;
    }

    return c.json(
      { message: `Container ${action}ed successfully` },
      HttpStatusCodes.OK,
    );
  },
);

export default router;
