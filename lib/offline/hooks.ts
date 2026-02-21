"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "../supabase/client";
import { cacheEntity, getCachedEntity, getAllCachedEntities } from "./db";
import {
  enqueueMutation as queueAction,
  SyncAction,
  SyncTable,
} from "./sync-queue";
import { useEffect, useState } from "react";

/**
 * Hook to manage global online/offline state across layouts
 */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return isOnline;
}

/**
 * A wrapper for fetching lists that aggressively caches to IDB and falls back when offline.
 */
export function useOfflineQuery<T>(
  queryKey: string[],
  table: SyncTable,
  fetchFn: () => Promise<T[]>,
  options?: any,
) {
  const isOnline = useNetworkStatus();

  return useQuery({
    queryKey,
    queryFn: async () => {
      if (!isOnline) {
        // Return cached version if offline
        console.log(`[Offline Mode] Falling back to IDB cache for ${table}`);
        const cached = await getAllCachedEntities(table as any);
        return cached as T[];
      }

      try {
        // Try to fetch from server
        const data = await fetchFn();
        // Cache successful results
        await cacheEntity(table as any, data);
        return data;
      } catch (error) {
        console.warn(
          `[Offline Mode] Fetch failed, falling back to IDB cache for ${table}`,
        );
        const cached = await getAllCachedEntities(table as any);
        return cached as T[];
      }
    },
    ...options,
  });
}

/**
 * A wrapper for mutations that pushes to the Sync Queue if offline.
 */
export function useOfflineMutation(
  table: SyncTable,
  action: SyncAction,
  mutationFn: (payload: any, id?: string) => Promise<any>,
) {
  const isOnline = useNetworkStatus();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (vars: { payload: any; id?: string }) => {
      const tempId = vars.id || vars.payload.id || crypto.randomUUID();

      // Set an updated_at to track offline edits vs server edits
      const payloadWithDate = {
        ...vars.payload,
        updated_at: new Date().toISOString(),
      };

      if (!isOnline) {
        console.log(`[Offline Mode] Enqueuing ${action} to ${table}:${tempId}`);

        // 1. Enqueue the mutation
        await queueAction({
          table,
          action,
          payload: payloadWithDate,
          entity_id: tempId,
        });

        // 2. Cache it immediately for optimistic UI
        if (action !== "DELETE") {
          await cacheEntity(table as any, { ...payloadWithDate, id: tempId });
        }

        return payloadWithDate;
      }

      // If online, execute normally
      const result = await mutationFn(payloadWithDate, vars.id);

      // Update cache unconditionally
      if (action !== "DELETE") {
        await cacheEntity(table as any, {
          ...payloadWithDate,
          id: vars.id || tempId,
        });
      }
      return result;
    },
    onSuccess: () => {
      // Invalidate the collection query so it refetches or re-reads from cache
      queryClient.invalidateQueries({ queryKey: [table] });
    },
  });
}
