"use client";

import { useNetworkStatus } from "@/lib/offline/hooks";
import { processSyncQueue } from "@/lib/offline/sync-queue";
import { ConflictResolverModal } from "@/components/modals/ConflictResolverModal";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { WifiOff, RefreshCw } from "lucide-react";

export function OfflineSyncManager() {
  const isOnline = useNetworkStatus();
  const [isSyncing, setIsSyncing] = useState(false);

  // Conflict state
  const [conflict, setConflict] = useState<{ client: any; server: any } | null>(
    null,
  );
  const [resolvePromise, setResolvePromise] = useState<
    ((res: "client" | "server") => void) | null
  >(null);

  // 1. Process Queue on Reconnect
  useEffect(() => {
    if (isOnline) {
      let toastId: string | number | undefined = undefined;

      const handleConflict = async (clientItem: any, serverItem: any) => {
        // Pause queue processing by returning a Promise the user must resolve
        return new Promise<"client" | "server">((resolve) => {
          setConflict({ client: clientItem, server: serverItem });
          setResolvePromise(() => resolve);
        });
      };

      const triggerSync = async () => {
        setIsSyncing(true);
        await processSyncQueue((remaining, total) => {
          if (total > 0) {
            if (!toastId) {
              toastId = toast.loading(`Syncing ${total} offline changes...`, {
                icon: (
                  <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                ),
                duration: Infinity,
              });
            }
            if (remaining === 0) {
              toast.success("All offline changes synced.", {
                id: toastId,
                duration: 3000,
              });
            } else {
              toast.loading(`Syncing ${remaining} changes remaining...`, {
                id: toastId,
              });
            }
          }
        }, handleConflict);
        setIsSyncing(false);
      };

      triggerSync();
    }
  }, [isOnline]);

  const handleResolve = (decision: "client" | "server") => {
    if (resolvePromise) {
      resolvePromise(decision);
    }
    setConflict(null);
    setResolvePromise(null);
    toast.info(
      decision === "client"
        ? "Overriding server with local edits."
        : "Discarded local edit in favor of server.",
    );
  };

  return (
    <>
      {/* Global Connection Banner */}
      {!isOnline && (
        <div className="fixed top-0 left-0 w-full z-50 bg-amber-500/90 text-amber-50 shadow-md transform transition-all flex items-center justify-center p-2 text-sm font-medium">
          <WifiOff className="h-4 w-4 mr-2" />
          You are currently offline. Changes are saved locally and will sync
          when reconnected.
        </div>
      )}

      {/* Conflict Modal */}
      <ConflictResolverModal
        open={!!conflict}
        serverItem={conflict?.server}
        localItem={conflict?.client}
        onResolve={handleResolve}
      />
    </>
  );
}
