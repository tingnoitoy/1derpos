// Custom Hook for Kitchen Display WebSocket Connection
import { useEffect, useRef, useState, useCallback } from "react";

export type WebSocketMessage =
  | {
      type: "connected";
      data: {
        clientId: string;
        message: string;
        timestamp: string;
      };
    }
  | {
      type: "new_order";
      data: {
        order_item_id: string;
        order_number: string;
        table_name: string | null;
        menu_item_name: string;
        category_name: string;
        quantity: number;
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
      data: Record<string, never>;
    }
  | {
      type: "subscribed";
      data: {
        message: string;
      };
    }
  | {
      type: "pong";
      timestamp: string;
    };

export type WebSocketStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

export interface NewOrderData {
  order_item_id: string;
  order_number: string;
  table_name: string | null;
  menu_item_name: string;
  category_name: string;
  quantity: number;
}

interface UseKitchenWebSocketOptions {
  onMessage?: (message: WebSocketMessage) => void;
  onNewOrder?: (data: NewOrderData) => void;
  onOrderStarted?: (data: { order_item_id: string }) => void;
  onOrderCompleted?: (data: { order_item_id: string }) => void;
  onOrderUpdated?: (data: {
    order_item_id: string;
    kitchen_status: string;
  }) => void;
  onRefresh?: () => void;
  autoReconnect?: boolean;
  reconnectInterval?: number;
  pingInterval?: number;
}

export const useKitchenWebSocket = (
  options: UseKitchenWebSocketOptions = {},
) => {
  const {
    onMessage,
    onNewOrder,
    onOrderStarted,
    onOrderCompleted,
    onOrderUpdated,
    onRefresh,
    autoReconnect = true,
    reconnectInterval = 3000,
    pingInterval = 30000,
  } = options;

  const [status, setStatus] = useState<WebSocketStatus>("connecting");
  const [clientId, setClientId] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 10;

  // Get WebSocket URL based on current location
  const getWebSocketUrl = useCallback(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    return `${protocol}//${host}/api/ws/kitchen`;
  }, []);

  // Send ping to keep connection alive
  const sendPing = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ type: "ping" }));
      } catch (error) {
        console.error("Failed to send ping:", error);
      }
    }
  }, []);

  // Connect to WebSocket
  const connect = useCallback(() => {
    try {
      const wsUrl = getWebSocketUrl();
      console.log("🔌 Connecting to WebSocket:", wsUrl);

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("✅ WebSocket connected");
        setStatus("connected");
        reconnectAttemptsRef.current = 0;

        // Send subscribe message
        ws.send(JSON.stringify({ type: "subscribe" }));

        // Start ping interval
        if (pingInterval > 0) {
          pingIntervalRef.current = setInterval(sendPing, pingInterval);
        }
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);

          // Handle specific message types
          switch (message.type) {
            case "connected":
              setClientId(message.data.clientId);
              console.log("📱 Client ID:", message.data.clientId);
              break;

            case "new_order":
              console.log("🆕 New order:", message.data);
              onNewOrder?.(message.data);
              break;

            case "order_started":
              console.log("▶️ Order started:", message.data);
              onOrderStarted?.(message.data);
              break;

            case "order_completed":
              console.log("✅ Order completed:", message.data);
              onOrderCompleted?.(message.data);
              break;

            case "order_updated":
              console.log("🔄 Order updated:", message.data);
              onOrderUpdated?.(message.data);
              break;

            case "refresh":
              console.log("🔃 Refresh requested");
              onRefresh?.();
              break;

            case "subscribed":
              console.log("✅ Subscribed to kitchen updates");
              break;

            case "pong":
              // Pong received, connection is alive
              break;

            default:
              console.log("📨 Unknown message type:", message);
          }

          // Call general message handler
          onMessage?.(message);
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("❌ WebSocket error:", error);
        setStatus("error");
      };

      ws.onclose = (event) => {
        console.log("🔌 WebSocket closed:", event.code, event.reason);
        setStatus("disconnected");
        setClientId(null);

        // Clear ping interval
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }

        // Attempt to reconnect
        if (
          autoReconnect &&
          reconnectAttemptsRef.current < maxReconnectAttempts
        ) {
          reconnectAttemptsRef.current++;
          console.log(
            `🔄 Reconnecting... (Attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts})`,
          );

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectInterval);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          console.error("❌ Max reconnection attempts reached");
        }
      };
    } catch (error) {
      console.error("Failed to create WebSocket connection:", error);
      setStatus("error");
    }
  }, [
    getWebSocketUrl,
    autoReconnect,
    reconnectInterval,
    pingInterval,
    sendPing,
    onMessage,
    onNewOrder,
    onOrderStarted,
    onOrderCompleted,
    onOrderUpdated,
    onRefresh,
  ]);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    console.log("🔌 Disconnecting WebSocket...");

    // Clear reconnect timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // Clear ping interval
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }

    // Close WebSocket connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setStatus("disconnected");
    setClientId(null);
    reconnectAttemptsRef.current = 0;
  }, []);

  // Send message to WebSocket
  const send = useCallback((message: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(message));
      } catch (error) {
        console.error("Failed to send WebSocket message:", error);
      }
    } else {
      console.warn("WebSocket is not connected. Message not sent:", message);
    }
  }, []);

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array - only run on mount/unmount

  return {
    status,
    clientId,
    isConnected: status === "connected",
    connect,
    disconnect,
    send,
  };
};

export default useKitchenWebSocket;
