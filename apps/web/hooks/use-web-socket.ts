/* eslint-disable @typescript-eslint/no-explicit-any */
/** biome-ignore-all lint/suspicious/noExplicitAny: ignore all*/
import { useCallback, useEffect, useRef, useState } from "react";

type WebSocketStatus = "connecting" | "connected" | "disconnected" | "error";

interface UseWebSocketOptions {
  workspaceId: string;
  channels?: string[];
  enabled?: boolean;
  reconnectAttempts?: number;
  reconnectInterval?: number;
  onMessage?: (data: any) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
}

interface WebSocketMessage {
  type: string;
  data?: any;
  timestamp: number;
}

export function useWebSocket({
  workspaceId,
  channels = [],
  enabled = true,
  reconnectAttempts = 5,
  reconnectInterval = 3000,
  onMessage,
  onConnect,
  onDisconnect,
  onError,
}: UseWebSocketOptions) {
  const [status, setStatus] = useState<WebSocketStatus>("disconnected");
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const channelsRef = useRef<Set<string>>(new Set(channels));
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isCleaningUpRef = useRef(false);
  const mountedRef = useRef(true);

  // Keep a ref for workspaceId so callbacks don't need to include it in deps
  const workspaceIdRef = useRef(workspaceId);
  useEffect(() => {
    workspaceIdRef.current = workspaceId;
  }, [workspaceId]);

  // Store callbacks in refs to avoid dependency issues
  const onMessageRef = useRef(onMessage);
  const onConnectRef = useRef(onConnect);
  const onDisconnectRef = useRef(onDisconnect);
  const onErrorRef = useRef(onError);

  // Update refs when callbacks change
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    onConnectRef.current = onConnect;
  }, [onConnect]);

  useEffect(() => {
    onDisconnectRef.current = onDisconnect;
  }, [onDisconnect]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Update channels ref
  useEffect(() => {
    channelsRef.current = new Set(channels);
  }, [channels]);

  // Get WebSocket URL. Use a ref for workspaceId so this callback can be stable.
  const getWebSocketUrl = useCallback((wid?: string) => {
    const id = wid ?? workspaceIdRef.current;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

    if (process.env.NEXT_PUBLIC_API_URL) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL.replace(
        /^https?:\/\//,
        "",
      );
      return `${protocol}//${apiUrl}/ws/${id}`;
    }

    const host = window.location.host;
    return `${protocol}//${host}/api/v1/ws/${id}`;
  }, []);

  const connectRef = useRef<() => void>();

  const subscribe = useCallback((newChannels: string | string[]) => {
    const channelArray = Array.isArray(newChannels)
      ? newChannels
      : [newChannels];

    channelArray.forEach((channel) => {
      channelsRef.current.add(channel);
    });

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "subscribe",
          channels: channelArray,
        }),
      );
    }
  }, []);

  const unsubscribe = useCallback((channelsToRemove: string | string[]) => {
    const channelArray = Array.isArray(channelsToRemove)
      ? channelsToRemove
      : [channelsToRemove];

    channelArray.forEach((channel) => {
      channelsRef.current.delete(channel);
    });

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "unsubscribe",
          channels: channelArray,
        }),
      );
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  const disconnect = useCallback(() => {
    isCleaningUpRef.current = true;

    clearTimers();

    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      wsRef.current.onmessage = null;
      wsRef.current.onopen = null;

      if (
        wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING
      ) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }

    setStatus("disconnected");
    setIsConnected(false);
    reconnectCountRef.current = 0;

    isCleaningUpRef.current = false;
  }, [clearTimers]);

  const connect = useCallback(() => {
    if (
      !enabled ||
      isCleaningUpRef.current ||
      !mountedRef.current ||
      wsRef.current?.readyState === WebSocket.OPEN ||
      wsRef.current?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    try {
      setStatus("connecting");
      const wsUrl = getWebSocketUrl(); // uses workspaceIdRef internally
      console.log("🔌 Connecting to WebSocket:", wsUrl);

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) {
          ws.close();
          return;
        }

        console.log("✅ WebSocket connected");
        setStatus("connected");
        setIsConnected(true);
        reconnectCountRef.current = 0;

        // Subscribe to initial channels
        if (channelsRef.current.size > 0) {
          ws.send(
            JSON.stringify({
              type: "subscribe",
              channels: Array.from(channelsRef.current),
            }),
          );
        }

        // Start ping interval
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 30000);

        onConnectRef.current?.();
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);

          if (message.type === "connected" || message.type === "pong") {
            return;
          }

          onMessageRef.current?.(message);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("❌ WebSocket error:", error);
        setStatus("error");
        onErrorRef.current?.(error);
      };

      ws.onclose = (event) => {
        if (!mountedRef.current || isCleaningUpRef.current) {
          return;
        }

        console.log("❌ WebSocket disconnected", event.code, event.reason);
        setStatus("disconnected");
        setIsConnected(false);
        wsRef.current = null;

        clearTimers();

        onDisconnectRef.current?.();

        if (
          enabled &&
          reconnectCountRef.current < reconnectAttempts &&
          !isCleaningUpRef.current
        ) {
          reconnectCountRef.current++;
          console.log(
            `🔄 Reconnecting... (${reconnectCountRef.current}/${reconnectAttempts})`,
          );

          reconnectTimeoutRef.current = setTimeout(() => {
            if (mountedRef.current && !isCleaningUpRef.current) {
              connectRef.current?.();
            }
          }, reconnectInterval);
        } else if (reconnectCountRef.current >= reconnectAttempts) {
          console.log("❌ Max reconnection attempts reached");
        }
      };
    } catch (error) {
      console.error("Error creating WebSocket:", error);
      setStatus("error");
    }
  }, [
    enabled,
    reconnectAttempts,
    reconnectInterval,
    getWebSocketUrl,
    clearTimers,
  ]);

  // Keep connectRef in sync with the current connect function
  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  // Connect on mount - depend on enabled, workspaceId (to reconnect when it changes), and stable connect/disconnect
  useEffect(() => {
    mountedRef.current = true;

    if (enabled && workspaceId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      connect();
    }

    return () => {
      mountedRef.current = false;
      disconnect();
    };
    // Include connect and disconnect to satisfy hook lint rules and also trigger when workspaceId changes
  }, [enabled, workspaceId, connect, disconnect]);

  return {
    status,
    isConnected,
    subscribe,
    unsubscribe,
    connect,
    disconnect,
  };
}
