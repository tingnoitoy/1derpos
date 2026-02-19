// WebSocket Service for Real-time Kitchen Updates
import type { ServerWebSocket } from "bun";

export type KitchenWebSocketData = {
  clientId: string;
  role?: string;
  connectedAt: Date;
};

export type WebSocketMessage =
  | {
    type: "new_order";
    data: {
      order_item_id: string;
      order_number: string;
      table_name: string | null;
      menu_item_name: string;
      category_name: string;
      quantity: number;
      recipe: string | null;
      modifiers?: any;
      special_instructions?: string | null;
    };
  }
  | {
    type: "order_started";
    data: {
      order_item_id: string;
      kitchen_status: "preparing";
    };
  }
  | {
    type: "order_completed";
    data: {
      order_item_id: string;
      kitchen_status: "ready";
    };
  }
  | {
    type: "order_updated";
    data: {
      order_item_id: string;
      kitchen_status: "pending" | "preparing" | "ready";
    };
  }
  | {
    type: "refresh";
    data: {};
  };

class WebSocketService {
  private clients: Set<ServerWebSocket<KitchenWebSocketData>> = new Set();

  /**
   * Register a new WebSocket client
   */
  addClient(ws: ServerWebSocket<KitchenWebSocketData>) {
    this.clients.add(ws);
    console.log(
      `✅ WebSocket client connected: ${ws.data.clientId} (Total: ${this.clients.size})`,
    );
  }

  /**
   * Remove a WebSocket client
   */
  removeClient(ws: ServerWebSocket<KitchenWebSocketData>) {
    this.clients.delete(ws);
    console.log(
      `❌ WebSocket client disconnected: ${ws.data.clientId} (Total: ${this.clients.size})`,
    );
  }

  /**
   * Broadcast a message to all connected clients
   */
  broadcast(message: WebSocketMessage) {
    const payload = JSON.stringify(message);
    let successCount = 0;
    let failCount = 0;

    for (const client of this.clients) {
      try {
        client.send(payload);
        successCount++;
      } catch (error) {
        console.error(
          `Failed to send message to client ${client.data.clientId}:`,
          error,
        );
        failCount++;
        // Remove dead clients
        this.clients.delete(client);
      }
    }

    console.log(
      `📡 Broadcast "${message.type}" to ${successCount} clients (${failCount} failed)`,
    );
  }

  /**
   * Send a message to a specific client
   */
  sendToClient(ws: ServerWebSocket<KitchenWebSocketData>, message: WebSocketMessage) {
    try {
      ws.send(JSON.stringify(message));
      console.log(`📤 Sent "${message.type}" to client ${ws.data.clientId}`);
    } catch (error) {
      console.error(`Failed to send to client ${ws.data.clientId}:`, error);
      this.clients.delete(ws);
    }
  }

  /**
   * Notify about a new order
   */
  notifyNewOrder(orderData: WebSocketMessage["data"]) {
    this.broadcast({
      type: "new_order",
      data: orderData as any,
    });
  }

  /**
   * Notify about order status update
   */
  notifyOrderStarted(orderItemId: string) {
    this.broadcast({
      type: "order_started",
      data: {
        order_item_id: orderItemId,
        kitchen_status: "preparing",
      },
    });
  }

  /**
   * Notify about order completion
   */
  notifyOrderCompleted(orderItemId: string) {
    this.broadcast({
      type: "order_completed",
      data: {
        order_item_id: orderItemId,
        kitchen_status: "ready",
      },
    });
  }

  /**
   * Notify about general order update
   */
  notifyOrderUpdated(
    orderItemId: string,
    status: "pending" | "preparing" | "ready",
  ) {
    this.broadcast({
      type: "order_updated",
      data: {
        order_item_id: orderItemId,
        kitchen_status: status,
      },
    });
  }

  /**
   * Request all clients to refresh their data
   */
  requestRefresh() {
    this.broadcast({
      type: "refresh",
      data: {},
    });
  }

  /**
   * Get number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }

  /**
   * Get list of client IDs
   */
  getClientIds(): string[] {
    return Array.from(this.clients).map((client) => client.data.clientId);
  }
}

// Export singleton instance
export const wsService = new WebSocketService();
