import { getDB } from "./db";
import { createClient } from "../supabase/client";

export type SyncAction = "INSERT" | "UPDATE" | "DELETE";
export type SyncTable = "tasks" | "notes" | "contacts" | "deals";

interface QueueItem {
  table: SyncTable;
  action: SyncAction;
  payload: any;
  entity_id: string;
}

/**
 * Adds a mutation to the local IndexedDB sync queue when offline.
 */
export async function enqueueMutation(item: QueueItem) {
  const db = await getDB();
  if (!db) return;

  await db.add("sync_queue", {
    ...item,
    created_at: Date.now(),
    retry_count: 0,
  });

  console.log(
    `[Offline Sync] Queued ${item.action} for ${item.table}:${item.entity_id}`,
  );
}

/**
 * Removes an item from the sync queue after successful processing.
 */
export async function dequeueMutation(id: number) {
  const db = await getDB();
  if (!db) return;
  await db.delete("sync_queue", id);
}

/**
 * Increment retry count if a sync attempt fails (e.g., 500 error, not offline).
 */
export async function incrementRetry(id: number, errorMsg: string) {
  const db = await getDB();
  if (!db) return;

  const item = await db.get("sync_queue", id);
  if (item) {
    item.retry_count += 1;
    item.last_error = errorMsg;
    await db.put("sync_queue", item);
  }
}

/**
 * Processes all pending mutations in the queue.
 * Stops if the network drops again during processing.
 */
export async function processSyncQueue(
  onProgress?: (remaining: number, total: number) => void,
  onConflict?: (
    clientItem: any,
    serverItem: any,
  ) => Promise<"client" | "server">,
) {
  if (typeof window !== "undefined" && !navigator.onLine) {
    console.warn("[Offline Sync] Cannot process queue while offline.");
    return;
  }

  const db = await getDB();
  if (!db) return;

  const queue = await db.getAllFromIndex("sync_queue", "by-created");
  if (queue.length === 0) {
    if (onProgress) onProgress(0, 0);
    return;
  }

  console.log(`[Offline Sync] Processing ${queue.length} queued items...`);
  const supabase = createClient();
  let remaining = queue.length;

  if (onProgress) onProgress(remaining, queue.length);

  for (const item of queue) {
    // Stop processing if connection drops mid-sync
    if (!navigator.onLine) break;

    try {
      // 1. Conflict Resolution Check for UPDATEs
      if (item.action === "UPDATE" && onConflict && item.payload.updated_at) {
        // Fetch current server state
        const { data: serverState } = await supabase
          .from(item.table as any)
          .select("*")
          .eq("id", item.entity_id)
          .single();

        if (serverState) {
          const serverModified = new Date(serverState.updated_at).getTime();
          const clientModified = new Date(item.payload.updated_at).getTime();

          // If server was modified AFTER our local edit was timestamped, we have a conflict
          if (serverModified > clientModified) {
            const winner = await onConflict(item.payload, serverState);
            if (winner === "server") {
              // Discard local edit and drop from queue
              await dequeueMutation(item.id!);
              continue;
            }
            // If winner is 'client', we proceed with the update below
          }
        }
      }

      // 2. Execute the mutation
      let error;
      if (item.action === "INSERT") {
        const { error: insertErr } = await supabase
          .from(item.table as any)
          .insert(item.payload);
        error = insertErr;
      } else if (item.action === "UPDATE") {
        const { error: updateErr } = await supabase
          .from(item.table as any)
          .update(item.payload)
          .eq("id", item.entity_id);
        error = updateErr;
      } else if (item.action === "DELETE") {
        const { error: deleteErr } = await supabase
          .from(item.table as any)
          .delete()
          .eq("id", item.entity_id);
        error = deleteErr;
      }

      // 3. Handle result
      if (error) {
        console.error(
          `[Offline Sync] Failed to ${item.action} ${item.table} (Retry ${item.retry_count + 1})`,
          error,
        );

        // If it's a conflict or hard error we might want to flag it forever. For now, increment retry.
        await incrementRetry(item.id!, error.message);
      } else {
        console.log(
          `[Offline Sync] Successfully applied ${item.action} to ${item.table}:${item.entity_id}`,
        );
        await dequeueMutation(item.id!);
      }
    } catch (err: any) {
      console.error(
        `[Offline Sync] Catastrophic failure processing queue item ${item.id}`,
        err,
      );
      await incrementRetry(item.id!, err.message);
    } finally {
      remaining -= 1;
      if (onProgress) onProgress(remaining, queue.length);
    }
  }
}
