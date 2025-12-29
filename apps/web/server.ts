import { createServer } from "node:http";
import next from "next";
import { env } from "./env";

const dev = env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    handle(req, res);
  }).listen(env.PORT, () => {
    console.log(
      `> Server listening at http://localhost:${env.PORT} as ${
        dev ? "development" : process.env.NODE_ENV
      }`,
    );
  });
});
