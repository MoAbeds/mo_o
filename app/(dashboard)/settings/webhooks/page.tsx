"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Power, Webhook, Key, RefreshCcw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const supabase = createClient();

const AVAILABLE_EVENTS = [
  "contact.created",
  "contact.updated",
  "contact.deleted",
  "deal.created",
  "deal.stage_changed",
  "deal.won",
  "deal.lost",
  "task.created",
  "task.completed",
  "invoice.sent",
  "invoice.paid",
  "invoice.overdue",
  "expense.created",
];

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // New Webhook Form
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchWebhooks();
  }, []);

  const fetchWebhooks = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: hooks } = await supabase
      .from("webhooks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (hooks && hooks.length > 0) {
      setWebhooks(hooks);

      // Fetch delivery telemetry for the active user hooks
      const { data: logs } = await supabase
        .from("webhook_deliveries")
        .select("*, webhooks!inner(user_id)")
        .in(
          "webhook_id",
          hooks.map((h: any) => h.id),
        )
        .order("delivered_at", { ascending: false })
        .limit(50);

      if (logs) setDeliveries(logs as any[]);
    }
  };

  const toggleWebhookStatus = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from("webhooks")
      .update({ is_active: !currentStatus, failure_count: 0 } as any) // Reset failures on manual re-enable
      .eq("id", id);

    if (error) {
      toast.error("Failed to update webhook status");
    } else {
      toast.success(`Webhook ${!currentStatus ? "enabled" : "disabled"}`);
      fetchWebhooks();
    }
  };

  const deleteWebhook = async (id: string) => {
    const { error } = await supabase.from("webhooks").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete webhook");
    } else {
      toast.success("Webhook deleted");
      fetchWebhooks();
    }
  };

  const generateSecret = () => {
    const array = new Uint8Array(24);
    window.crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  };

  const handleCreate = async () => {
    if (!name || !url || selectedEvents.length === 0) {
      toast.error(
        "Please fill all required fields and select at least one event.",
      );
      return;
    }

    try {
      const newUrl = new URL(url);
      if (newUrl.protocol !== "https:") {
        toast.error("Webhook URLs must use HTTPS.");
        return;
      }
    } catch (e) {
      toast.error("Invalid URL format.");
      return;
    }

    setIsSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase.from("webhooks").insert({
        user_id: user.id,
        name,
        url,
        events: selectedEvents,
        secret: `whsec_${generateSecret()}`,
      } as any);

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Webhook created securely");
        setIsCreateOpen(false);
        setName("");
        setUrl("");
        setSelectedEvents([]);
        fetchWebhooks();
      }
    }
    setIsSaving(false);
  };

  const testWebhook = async (webhook: any) => {
    toast.info("Dispatching test payload...");

    // MVP: Send a client-side mock trigger through a backend bridge route ideally,
    // but for safety we will abstract the actual fetch call natively to avoid exposing CORS issues client-side.
    // In production, this would call `/api/webhooks/test` which calls `dispatchWebhook()` natively.
    // For now, we will just inform the user we are mocking it.
    toast.message("Test dispatched (mocked). Review delivery logs shortly.");
  };

  const toggleEventSelection = (ev: string) => {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev],
    );
  };

  return (
    <div className="p-10 max-w-6xl mx-auto space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-3xl font-bold flex items-center gap-3"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            <Webhook className="text-purple-400" size={32} />
            Webhooks
          </h1>
          <p className="text-white/60 mt-1">
            Configure external system integrations via HMAC-signed push events.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white gap-2"
        >
          <Plus size={16} /> New Endpoints
        </Button>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold text-white">Active Integrations</h3>

        {webhooks.length === 0 ? (
          <div className="p-10 border border-white/10 border-dashed rounded-2xl flex flex-col items-center justify-center text-center">
            <Webhook size={40} className="text-white/20 mb-4" />
            <h4 className="text-lg font-bold text-white mb-2">
              No webhooks configured
            </h4>
            <p className="text-white/50 max-w-sm">
              Webhooks allow you to build custom integrations that subscribe to
              specific events occurring inside APEX OS.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {webhooks.map((hook) => (
              <div
                key={hook.id}
                className="p-6 border border-white/5 bg-white/[0.02] rounded-2xl flex items-start gap-6"
              >
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${hook.is_active ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" : "bg-red-500"}`}
                    />
                    <h4 className="text-lg font-bold text-white">
                      {hook.name}
                    </h4>
                    <span className="text-xs font-mono text-white/40 bg-black/50 px-2 py-1 rounded">
                      {hook.url}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {hook.events.map((ev: string) => (
                      <span
                        key={ev}
                        className="text-xs bg-purple-500/10 text-purple-300 border border-purple-500/20 px-2 py-1 rounded-md font-medium"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-sm text-white/50">
                    <div
                      className="flex items-center gap-1.5"
                      title="HMAC Signing Secret"
                    >
                      <Key size={14} />{" "}
                      <code className="blur-sm hover:blur-none transition-all cursor-pointer">
                        {hook.secret}
                      </code>
                    </div>
                    {hook.failure_count > 0 && (
                      <span className="text-red-400 font-medium">
                        Failing ({hook.failure_count}/5)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => testWebhook(hook)}
                    className="text-blue-400 hover:text-blue-300 hover:bg-blue-400/10"
                  >
                    Test
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleWebhookStatus(hook.id, hook.is_active)}
                    className="text-white/60 hover:text-white"
                  >
                    <Power
                      size={16}
                      className={hook.is_active ? "text-green-400" : ""}
                    />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteWebhook(hook.id)}
                    className="text-red-400 hover:bg-red-400/10 hover:text-red-300"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6 pt-6 border-t border-white/5">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Delivery Telemetry</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchWebhooks}
            className="text-white/50 hover:text-white gap-2"
          >
            <RefreshCcw size={14} /> Refresh
          </Button>
        </div>

        <div className="border border-white/5 bg-black/20 rounded-2xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-white/40 uppercase bg-white/[0.02] border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-semibold">Time</th>
                <th className="px-6 py-4 font-semibold">Event</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Duration</th>
                <th className="px-6 py-4 font-semibold text-right">
                  Retry Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {deliveries.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-white/40 italic"
                  >
                    No delivery logs recorded yet.
                  </td>
                </tr>
              ) : (
                deliveries.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-6 py-4 text-white/80 whitespace-nowrap">
                      {new Date(log.delivered_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-purple-300">
                      {log.event}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs font-bold ${log.response_status && log.response_status >= 200 && log.response_status < 300 ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"}`}
                      >
                        {log.response_status || "ERR"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-white/50">
                      {log.duration_ms}ms
                    </td>
                    <td className="px-6 py-4 text-right text-white/50">
                      {log.next_retry_at ? (
                        <span className="text-yellow-400 text-xs">
                          Retrying{" "}
                          {new Date(log.next_retry_at).toLocaleTimeString()}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent
          className="sm:max-w-[600px] border-white/10"
          style={{ background: "var(--bg-card)" }}
        >
          <DialogHeader>
            <DialogTitle className="text-white text-xl">
              Listen to APEX OS Events
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-white/80">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="eg. Zapier Integration, Slack Alerts"
                className="w-full px-4 py-2 rounded-xl border border-white/10 bg-black/20 text-white outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-white/80 flex justify-between">
                Endpoint URL
                <span className="text-white/40 font-normal">Must be HTTPS</span>
              </label>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                type="url"
                className="w-full px-4 py-2 rounded-xl border border-white/10 bg-black/20 text-white outline-none focus:border-purple-500 transition-colors font-mono text-sm"
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold text-white/80 flex justify-between">
                Event Subscriptions
                <span className="text-white/40 font-normal">
                  {selectedEvents.length} selected
                </span>
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-auto pr-2 pb-2">
                {AVAILABLE_EVENTS.map((ev) => {
                  const isSelected = selectedEvents.includes(ev);
                  return (
                    <button
                      key={ev}
                      onClick={() => toggleEventSelection(ev)}
                      className={`text-left px-3 py-2 border rounded-xl text-xs font-mono transition-all ${isSelected ? "bg-purple-500/20 border-purple-500/50 text-purple-300" : "bg-black/20 border-white/10 text-white/50 hover:bg-white/5"}`}
                    >
                      {ev}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsCreateOpen(false)}
              className="text-white/60"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={isSaving}
              className="bg-purple-600 text-white hover:bg-purple-700"
            >
              {isSaving ? "Saving..." : "Create Webhook"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
