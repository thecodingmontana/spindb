import type { WSContext } from "hono/ws";
import { createRouter } from "@/lib/create-app";

// Extract the type from the return value of createNodeWebSocket
type UpgradeWebSocket = ReturnType<
  typeof import("@hono/node-ws").createNodeWebSocket
>["upgradeWebSocket"];

// Store connected clients by workspace
type Client = {
  ws: WSContext;
  workspaceId: string;
  subscriptions: Set<string>;
  clientId: string;
};

const clients = new Map<string, Client>();

// Broadcast function that can be called from anywhere
export function broadcast(workspaceId: string, channel: string, data: unknown) {
  const message = JSON.stringify({
    type: channel,
    data,
    timestamp: Date.now(),
  });

  let sentCount = 0;
  clients.forEach((client) => {
    if (
      client.workspaceId === workspaceId &&
      client.subscriptions.has(channel)
    ) {
      try {
        client.ws.send(message);
        sentCount++;
      } catch (error) {
        console.error(`Error sending to client ${client.clientId}:`, error);
        clients.delete(client.clientId);
      }
    }
  });

  if (sentCount > 0) {
    console.log(
      `📡 Broadcast to ${sentCount} clients on ${channel} in workspace ${workspaceId}`,
    );
  }
}

// Helper to broadcast database updates
export function broadcastDatabaseUpdate(
  workspaceId: string,
  databaseId: string,
  data: unknown,
) {
  broadcast(workspaceId, `database:${databaseId}`, data);
  broadcast(workspaceId, "databases:list", data);
}

// Helper to broadcast job updates
export function broadcastJobUpdate(
  workspaceId: string,
  jobId: string,
  data: unknown,
) {
  broadcast(workspaceId, `job:${jobId}`, data);
  broadcast(workspaceId, "jobs:list", data);
}

// Create the WebSocket router with the upgrade function
export function createWebSocketRouter(upgradeWebSocket: UpgradeWebSocket) {
  const wsRouter = createRouter();

  console.log("🔌 Registering WebSocket route: /:workspaceId");

  wsRouter.get(
    "/:workspaceId",
    upgradeWebSocket((c) => {
      const workspaceId = c.req.param("workspaceId");
      const clientId = `${workspaceId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      console.log(`🔄 WebSocket upgrade request for workspace: ${workspaceId}`);

      return {
        onOpen(_event, ws) {
          console.log(
            `✅ WebSocket Connected: ${clientId} (workspace: ${workspaceId})`,
          );

          // Store client
          clients.set(clientId, {
            ws,
            workspaceId,
            subscriptions: new Set(),
            clientId,
          });

          // Send connection confirmation
          ws.send(
            JSON.stringify({
              type: "connected",
              data: { clientId, workspaceId },
              timestamp: Date.now(),
            }),
          );
        },

        onMessage(event, ws) {
          try {
            const message = JSON.parse(event.data.toString());
            const client = clients.get(clientId);

            if (!client) {
              console.warn(`⚠️ Client not found: ${clientId}`);
              return;
            }

            switch (message.type) {
              case "subscribe": {
                const channels = Array.isArray(message.channels)
                  ? message.channels
                  : [message.channels];

                channels.forEach((channel: string) => {
                  client.subscriptions.add(channel);
                });

                console.log(`📥 Client ${clientId} subscribed to:`, channels);

                ws.send(
                  JSON.stringify({
                    type: "subscribed",
                    data: { channels },
                    timestamp: Date.now(),
                  }),
                );
                break;
              }

              case "unsubscribe": {
                const channels = Array.isArray(message.channels)
                  ? message.channels
                  : [message.channels];

                channels.forEach((channel: string) => {
                  client.subscriptions.delete(channel);
                });

                console.log(
                  `📤 Client ${clientId} unsubscribed from:`,
                  channels,
                );

                ws.send(
                  JSON.stringify({
                    type: "unsubscribed",
                    data: { channels },
                    timestamp: Date.now(),
                  }),
                );
                break;
              }

              case "ping":
                ws.send(
                  JSON.stringify({ type: "pong", timestamp: Date.now() }),
                );
                break;

              default:
                console.log(`⚠️ Unknown message type: ${message.type}`);
            }
          } catch (error) {
            console.error("❌ Error processing WebSocket message:", error);
          }
        },

        onClose() {
          console.log(`❌ WebSocket Disconnected: ${clientId}`);
          clients.delete(clientId);
        },

        onError(event) {
          console.error(`❌ WebSocket Error on ${clientId}:`, event);
          clients.delete(clientId);
        },
      };
    }),
  );

  return wsRouter;
}
