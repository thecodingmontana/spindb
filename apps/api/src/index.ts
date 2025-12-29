import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";
import chalk from "chalk";
import consola from "consola";
import app from "./app";
import { env } from "./env";

const PORT = env.PORT;

consola.start("Starting Server...");

// IMPORTANT: Create WebSocket setup BEFORE importing routes
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

// Import and setup WebSocket routes AFTER creating upgradeWebSocket
const { createWebSocketRouter } = await import("./routes/ws.routes");
const wsRouter = createWebSocketRouter(upgradeWebSocket);

// Now mount the WebSocket router
app.route("/api/v1/ws", wsRouter);

consola.info("✅ WebSocket routes registered");

const server = serve(
  {
    fetch: app.fetch,
    port: Number(PORT),
  },
  (info) => {
    const baseUrl = `http://localhost:${info.port}/api/v1`;
    const wsUrl = `ws://localhost:${info.port}/api/v1/ws`;

    consola.success("🚀 Server Started");
    consola.success(
      `Server running at: ${chalk.green(`http://localhost:${info.port}`)}`,
    );
    consola.info(`🌐 API Base URL: ${chalk.green(baseUrl)}`);
    consola.info(`🔌 WebSocket URL: ${chalk.green(wsUrl)}/{workspaceId}`);
  },
);

// Inject WebSocket support into the server
injectWebSocket(server);

process.on("SIGINT", () => {
  consola.warn("🛑 Server shutting down (SIGINT)...");
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  consola.warn("🛑 Server shutting down (SIGTERM)...");
  server.close((err) => {
    if (err) {
      consola.error(err);
      process.exit(1);
    }
    process.exit(0);
  });
});
