/* eslint-disable @typescript-eslint/no-explicit-any */
/** biome-ignore-all lint/suspicious/noExplicitAny: ignore all */
import {
  type QueryKey,
  type UseQueryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useWebSocket } from "./use-web-socket";

interface UseRealtimeQueryOptions<
  TQueryFnData = unknown,
  TError = Error,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
> extends Omit<
  UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>,
  "enabled"
> {
  workspaceId: string;
  channels: string[];
  enabled?: boolean;
  enablePolling?: boolean;
  pollingInterval?: number;
  wsReconnectAttempts?: number;
  onUpdate?: (message: any) => void;
}

export function useRealtimeQuery<
  TQueryFnData = unknown,
  TError = Error,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
>({
  workspaceId,
  channels,
  enabled = true,
  enablePolling = true,
  pollingInterval = 5000,
  wsReconnectAttempts = 5,
  onUpdate,
  ...queryOptions
}: UseRealtimeQueryOptions<TQueryFnData, TError, TData, TQueryKey>) {
  const queryClient = useQueryClient();
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const [isPolling, setIsPolling] = useState(false);
  const lastInvalidateRef = useRef<number>(0);
  const mountedRef = useRef(true);

  // Store callback in ref to avoid recreating handlers
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  // Debounced invalidate to prevent excessive queries
  const invalidateQuery = useCallback(() => {
    const now = Date.now();
    if (now - lastInvalidateRef.current < 1000) {
      return;
    }

    lastInvalidateRef.current = now;

    if (queryOptions.queryKey && mountedRef.current) {
      queryClient.invalidateQueries({
        queryKey: queryOptions.queryKey,
      });
    }
  }, [queryClient, queryOptions.queryKey]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      console.log("⏹️ Stopping polling");
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = undefined;
    }
    setIsPolling(false);
  }, []);

  // Start polling fallback
  const startPolling = useCallback(() => {
    if (!enablePolling || !mountedRef.current) return;

    // Clear any existing interval first
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    console.log(`🔄 Starting polling (interval: ${pollingInterval}ms)`);
    setIsPolling(true);

    pollingIntervalRef.current = setInterval(() => {
      if (mountedRef.current) {
        console.log("📊 Polling: invalidating query");
        invalidateQuery();
      }
    }, pollingInterval);
  }, [enablePolling, pollingInterval, invalidateQuery]);

  // WebSocket message handler
  const handleMessage = useCallback(
    (message: any) => {
      console.log("📨 WebSocket message received:", message.type);
      invalidateQuery();
      onUpdateRef.current?.(message);
    },
    [invalidateQuery],
  );

  // WebSocket connect handler
  const handleConnect = useCallback(() => {
    console.log("✅ WebSocket connected, stopping polling");
    stopPolling();
    invalidateQuery();
  }, [stopPolling, invalidateQuery]);

  // WebSocket disconnect handler
  const handleDisconnect = useCallback(() => {
    console.log("❌ WebSocket disconnected");
    if (enablePolling && enabled) {
      console.log("🔄 Starting polling fallback");
      startPolling();
    }
  }, [enablePolling, enabled, startPolling]);

  // Setup WebSocket connection with stable handlers
  const { status: wsStatus, isConnected } = useWebSocket({
    workspaceId,
    channels,
    enabled,
    reconnectAttempts: wsReconnectAttempts,
    onMessage: handleMessage,
    onConnect: handleConnect,
    onDisconnect: handleDisconnect,
  });

  // Setup initial connection state and cleanup
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      stopPolling();
    };
  }, [stopPolling]); // Only run on mount/unmount; include stopPolling to satisfy lint rules

  // Track whether polling should be active
  const shouldPoll = enabled && !isConnected && enablePolling;

  // Manage polling interval based on connection state
  useEffect(() => {
    if (shouldPoll) {
      pollingIntervalRef.current = setInterval(() => {
        if (mountedRef.current) {
          invalidateQuery();
        }
      }, pollingInterval);
    }

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = undefined;
      }
    };
  }, [shouldPoll, pollingInterval, invalidateQuery]);

  // Sync isPolling state to consumer
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsPolling(shouldPoll);
  }, [shouldPoll]);

  // Use regular query
  const query = useQuery({
    ...queryOptions,
    enabled,
    refetchInterval: false,
    refetchOnWindowFocus: false,
  } as UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>);

  return {
    ...query,
    wsStatus,
    isWebSocketConnected: isConnected,
    isPolling,
  };
}
