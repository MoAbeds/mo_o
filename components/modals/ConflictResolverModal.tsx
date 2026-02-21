"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle, Server, Smartphone } from "lucide-react";

interface ConflictResolverModalProps {
  open: boolean;
  serverItem: any;
  localItem: any;
  onResolve: (decision: "client" | "server") => void;
}

export function ConflictResolverModal({
  open,
  serverItem,
  localItem,
  onResolve,
}: ConflictResolverModalProps) {
  if (!open || !serverItem || !localItem) return null;

  // Helper to format diffs (very basic JSON visualizer for now)
  const renderDiff = (item: any) => {
    return (
      <div className="text-xs bg-muted p-2 rounded-md font-mono mt-2 overflow-auto max-h-[150px]">
        {Object.entries(item).map(([key, val]) => {
          // Skip massive arrays or unchanged standard keys if needed
          if (key === "search_vector" || key === "id") return null;
          return (
            <div key={key} className="break-all">
              <span className="font-semibold text-muted-foreground">
                {key}:
              </span>{" "}
              {String(val)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-[600px] border-border bg-background">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Sync Conflict Detected
          </DialogTitle>
          <DialogDescription>
            While you were offline, this record was modified on the server. Your
            local changes are conflicting with the newer server version. Please
            choose which version to keep.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 my-4">
          {/* Server Version */}
          <div className="border border-border rounded-lg p-4">
            <div className="flex items-center gap-2 border-b border-border pb-2 mb-2">
              <Server className="h-4 w-4 text-blue-500" />
              <h4 className="font-medium">Server Version</h4>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Updated: {new Date(serverItem.updated_at).toLocaleString()}
            </p>
            {renderDiff(serverItem)}
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onResolve("server")}
            >
              Keep Server Version
            </Button>
          </div>

          {/* Local Version */}
          <div className="border border-primary/20 bg-primary/5 rounded-lg p-4">
            <div className="flex items-center gap-2 border-b border-border pb-2 mb-2">
              <Smartphone className="h-4 w-4 text-primary" />
              <h4 className="font-medium">Your Local Edit</h4>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Updated: {new Date(localItem.updated_at).toLocaleString()}
            </p>
            {renderDiff(localItem)}
            <Button className="w-full mt-4" onClick={() => onResolve("client")}>
              Force Override (Keep Mine)
            </Button>
          </div>
        </div>

        <DialogFooter className="sm:justify-start">
          <p className="text-xs text-muted-foreground">
            Note: Forcing an override will permanently delete the server's
            changes.
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
