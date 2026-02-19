// WebSocket Routes for Real-time Kitchen Updates (Native Bun WebSocket)
import { Elysia } from "elysia";
import { wsService } from "../lib/websocket";
import { nanoid } from "nanoid";

export const websocketRoutes = new Elysia().get(
  "/ws/kitchen",
  ({ request, server }) => {
    // Upgrade HTTP connection to WebSocket
    const success = server?.upgrade(request, {
      data: {
        clientId: nanoid(10),
        connectedAt: new Date(),
      },
    });

    if (!success) {
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    return undefined; // Connection upgraded to WebSocket
  },
  {
    detail: {
      summary: "Kitchen WebSocket Connection",
      tags: ["Kitchen", "WebSocket"],
      description: "WebSocket endpoint for real-time kitchen display updates",
    },
  },
);

// WebSocket handlers are configured in the main server
export const websocketHandlers = {
  open(ws: any) {
    // Register client
    wsService.addClient(ws);

    // Send welcome message
    ws.send(
      JSON.stringify({
        type: "connected",
        data: {
          clientId: ws.data.clientId,
          message: "Connected to Kitchen Display WebSocket",
          timestamp: new Date().toISOString(),
        },
      }),
    );

    // Send subscribe confirmation
    ws.send(
      JSON.stringify({
        type: "subscribed",
        data: { message: "Subscribed to kitchen updates" },
      }),
    );
  },

  message(ws: any, message: string | Buffer) {
    try {
      const data = JSON.parse(message.toString());

      switch (data.type) {
        case "ping":
          // Respond to ping with pong
          ws.send(
            JSON.stringify({
              type: "pong",
              timestamp: new Date().toISOString(),
            }),
          );
          break;

        case "subscribe":
          // Client wants to subscribe to updates
          console.log(
            `Client ${ws.data.clientId} subscribed to kitchen updates`,
          );
          ws.send(
            JSON.stringify({
              type: "subscribed",
              data: { message: "Subscribed to kitchen updates" },
            }),
          );
          break;

        default:
          console.log(
            `Unknown message type from ${ws.data.clientId}:`,
            data.type,
          );
      }
    } catch (error) {
      console.error(`Error parsing message from ${ws.data.clientId}:`, error);
    }
  },

  close(ws: any) {
    // Unregister client
    wsService.removeClient(ws);
  },

  error(ws: any, error: Error) {
    console.error(`WebSocket error for client ${ws.data.clientId}:`, error);
    wsService.removeClient(ws);
  },
};
