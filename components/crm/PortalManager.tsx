"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import {
  Copy,
  ExternalLink,
  Send,
  Plus,
  Upload,
  Link as LinkIcon,
  Edit,
  Trash,
  MessageSquare,
  MonitorPlay,
  Calendar,
  Settings,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function PortalManager({
  dealId,
  contactId,
}: {
  dealId: string;
  contactId?: string;
}) {
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState<any>(null);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [deliverables, setDeliverables] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<
    "milestones" | "deliverables" | "messages" | "settings"
  >("milestones");

  const fetchPortalData = async () => {
    try {
      const res = await fetch(`/api/deals/${dealId}/portal`);
      if (!res.ok) throw new Error("Failed to load portal data");
      const data = await res.json();
      setAccess(data.access);
      setMilestones(data.milestones);
      setDeliverables(data.deliverables);
      setMessages(data.messages);
      setLoading(false);
    } catch (err) {
      toast.error("Error loading portal data");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortalData();
  }, [dealId]);

  const handleCreatePortal = async () => {
    if (!contactId) {
      toast.error("Contact is required to create a portal");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/deals/${dealId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_portal",
          contact_id: contactId,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAccess(data.access);
      toast.success("Portal created successfully!");
    } catch (err) {
      toast.error("Failed to create portal");
    }
    setLoading(false);
  };

  const handleCopyLink = () => {
    if (!access) return;
    const link = `${window.location.origin}/portal/${access.access_token}`;
    navigator.clipboard.writeText(link);
    toast.success("Portal link copied to clipboard");
  };

  // Sub-components state
  const [messageInput, setMessageInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [msTitle, setMsTitle] = useState("");
  const [msDueDate, setMsDueDate] = useState("");
  const [savingMs, setSavingMs] = useState(false);

  const [delTitle, setDelTitle] = useState("");
  const [delType, setDelType] = useState<"file" | "link">("link");
  const [delLinkUrl, setDelLinkUrl] = useState("");
  const [delFile, setDelFile] = useState<File | null>(null);
  const [savingDel, setSavingDel] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch(`/api/deals/${dealId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_message", content: messageInput }),
      });
      if (!res.ok) throw new Error();
      setMessageInput("");
      fetchPortalData();
    } catch (err) {
      toast.error("Failed to send message");
    }
    setSendingMsg(false);
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    setSavingMs(true);
    try {
      const res = await fetch(`/api/deals/${dealId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_milestone",
          payload: {
            title: msTitle,
            due_date: msDueDate || null,
            status: "upcoming",
          },
        }),
      });
      if (!res.ok) throw new Error();
      setMsTitle("");
      setMsDueDate("");
      fetchPortalData();
      toast.success("Milestone added");
    } catch (err) {
      toast.error("Failed to add milestone");
    }
    setSavingMs(false);
  };

  const handleUpdateMilestoneStatus = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/deals/${dealId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_milestone",
          milestone_id: id,
          payload: { status: newStatus },
        }),
      });
      fetchPortalData();
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleAddDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delTitle.trim()) return;
    setSavingDel(true);

    try {
      let fileUrl = null;
      let fileName = null;
      let fileSize = null;

      if (delType === "file" && delFile) {
        const supabase = createClient();
        const path = `portals/${dealId}/${Date.now()}_${delFile.name}`;
        const { data, error } = await supabase.storage
          .from("deals")
          .upload(path, delFile);
        if (error) throw error;
        const {
          data: { publicUrl },
        } = supabase.storage.from("deals").getPublicUrl(path);
        fileUrl = publicUrl;
        fileName = delFile.name;
        fileSize = delFile.size;
      }

      const res = await fetch(`/api/deals/${dealId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_deliverable",
          payload: {
            title: delTitle,
            type: delType,
            link_url: delType === "link" ? delLinkUrl : null,
            file_url: fileUrl,
            file_name: fileName,
            file_size: fileSize,
            status: "draft",
            is_visible_to_client: true,
          },
        }),
      });
      if (!res.ok) throw new Error();

      setDelTitle("");
      setDelLinkUrl("");
      setDelFile(null);
      fetchPortalData();
      toast.success("Deliverable added");
    } catch (err) {
      toast.error("Failed to add deliverable");
      console.error(err);
    }
    setSavingDel(false);
  };

  const handleDeliverStatus = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/deals/${dealId}/portal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_deliverable",
          deliverable_id: id,
          payload: { status: newStatus },
        }),
      });
      fetchPortalData();
      toast.success("Status updated");
    } catch (err) {}
  };

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );

  if (!access || access.status === "revoked") {
    return (
      <div className="bg-white border text-center p-8 rounded-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col items-center max-w-sm mx-auto">
          <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mb-4">
            <MonitorPlay className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="font-bold text-gray-900 mb-2">Engage Your Client</h3>
          <p className="text-sm text-gray-500 mb-6">
            Create a dedicated, unauthenticated portal for this client to view
            project status, approve deliverables, and communicate.
          </p>
          <button
            onClick={handleCreatePortal}
            disabled={!contactId}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center gap-2"
          >
            <Plus size={16} /> Generate Client Portal
          </button>
          {!contactId && (
            <p className="text-xs text-red-500 mt-3">
              Link a contact to this deal to create a portal.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      {/* Header / Active Status */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-5 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-bold text-lg flex items-center gap-2">
            Client Portal Active{" "}
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse border border-white" />
          </h2>
          {access.last_accessed_at && (
            <p className="text-sm text-slate-300 mt-1">
              Client last viewed:{" "}
              {format(new Date(access.last_accessed_at), "MMM d, h:mm a")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleCopyLink}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-semibold transition flex items-center gap-2 backdrop-blur-sm"
          >
            <Copy size={14} /> Copy Link
          </button>
          <a
            href={`/portal/${access.access_token}`}
            target="_blank"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition flex items-center gap-2 shadow-sm"
          >
            Open Portal <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* Manager Tabs */}
      <div className="border-b border-gray-200 bg-gray-50/50 flex">
        {(["milestones", "deliverables", "messages", "settings"] as const).map(
          (tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3.5 text-sm font-semibold capitalize transition-colors flex gap-2 items-center ${activeTab === tab ? "border-b-2 border-blue-600 text-blue-700 bg-white" : "text-gray-500 hover:text-gray-700"}`}
            >
              {tab === "milestones" && <Calendar size={16} />}
              {tab === "deliverables" && <MonitorPlay size={16} />}
              {tab === "messages" && <MessageSquare size={16} />}
              {tab === "settings" && <Settings size={16} />}
              {tab}
            </button>
          ),
        )}
      </div>

      <div className="p-6 bg-white min-h-[400px]">
        {activeTab === "milestones" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddMilestone}
              className="flex gap-3 items-end p-4 bg-gray-50 border border-gray-100 rounded-xl"
            >
              <div className="flex-1">
                <label className="text-xs text-gray-500 font-semibold mb-1 block">
                  Milestone Title
                </label>
                <input
                  required
                  value={msTitle}
                  onChange={(e) => setMsTitle(e.target.value)}
                  type="text"
                  placeholder="e.g. Design Approved"
                  className="w-full text-sm border-gray-300 rounded-lg px-3 py-2 border focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="w-40">
                <label className="text-xs text-gray-500 font-semibold mb-1 block">
                  Due Date (Opt)
                </label>
                <input
                  value={msDueDate}
                  onChange={(e) => setMsDueDate(e.target.value)}
                  type="date"
                  className="w-full text-sm border-gray-300 rounded-lg px-3 py-2 border focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              <button
                disabled={savingMs}
                type="submit"
                className="h-[38px] px-4 bg-gray-900 hover:bg-black text-white rounded-lg text-sm font-semibold transition flex items-center gap-2 disabled:opacity-50"
              >
                {savingMs ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus size={16} />
                )}{" "}
                Add
              </button>
            </form>

            <div className="space-y-2">
              {milestones.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  No milestones added yet.
                </p>
              ) : (
                milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex items-center justify-between p-3 border border-gray-100 rounded-lg group hover:border-gray-300 transition-colors"
                  >
                    <div>
                      <p className="font-semibold text-sm text-gray-800">
                        {ms.title}
                      </p>
                      {ms.due_date && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Due: {ms.due_date}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={ms.status}
                        onChange={(e) =>
                          handleUpdateMilestoneStatus(ms.id, e.target.value)
                        }
                        className={`text-xs font-semibold px-2 py-1 rounded-md border outline-none cursor-pointer ${
                          ms.status === "completed"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : ms.status === "in_progress"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-gray-100 text-gray-600 border-gray-200"
                        }`}
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "deliverables" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddDeliverable}
              className="flex flex-col gap-4 p-5 bg-gray-50 border border-gray-100 rounded-xl"
            >
              <div className="flex gap-4 items-start">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 font-semibold mb-1 block">
                    Deliverable Title
                  </label>
                  <input
                    required
                    value={delTitle}
                    onChange={(e) => setDelTitle(e.target.value)}
                    type="text"
                    placeholder="e.g. Final Video Export"
                    className="w-full text-sm border-gray-300 rounded-lg px-3 py-2 border focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-semibold mb-1 block">
                    Type
                  </label>
                  <div className="flex bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setDelType("link")}
                      className={`px-4 py-2 text-xs font-semibold flex items-center gap-1.5 transition ${delType === "link" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50"}`}
                    >
                      <LinkIcon size={14} /> Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setDelType("file")}
                      className={`px-4 py-2 text-xs font-semibold border-l flex items-center gap-1.5 transition ${delType === "file" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50 border-gray-200"}`}
                    >
                      <Upload size={14} /> File
                    </button>
                  </div>
                </div>
              </div>

              {delType === "link" ? (
                <div>
                  <label className="text-xs text-gray-500 font-semibold mb-1 block">
                    External Link URL
                  </label>
                  <input
                    required
                    type="url"
                    value={delLinkUrl}
                    onChange={(e) => setDelLinkUrl(e.target.value)}
                    placeholder="https://figma.com/..."
                    className="w-full text-sm border-gray-300 rounded-lg px-3 py-2 border focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-xs text-gray-500 font-semibold mb-1 block">
                    Upload File
                  </label>
                  <input
                    required
                    type="file"
                    onChange={(e) => setDelFile(e.target.files?.[0] || null)}
                    className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-gray-200 mt-2">
                <button
                  disabled={savingDel}
                  type="submit"
                  className="px-5 py-2.5 bg-gray-900 hover:bg-black text-white rounded-lg text-sm font-semibold transition flex items-center gap-2 disabled:opacity-50"
                >
                  {savingDel ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus size={16} />
                  )}{" "}
                  Share with Client
                </button>
              </div>
            </form>

            <div className="grid gap-3">
              {deliverables.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  No deliverables shared.
                </p>
              ) : (
                deliverables.map((del) => (
                  <div
                    key={del.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-gray-200 rounded-xl bg-white shadow-sm"
                  >
                    <div className="flex gap-3">
                      <div className="mt-0.5">
                        {del.status === "approved" ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : del.status === "delivered" ? (
                          <MonitorPlay className="w-5 h-5 text-blue-500" />
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-gray-300 border-dashed" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-gray-900">
                          {del.title}
                        </p>
                        <p className="text-xs text-gray-500 capitalize flex items-center gap-1 mt-0.5 max-w-[200px] truncate">
                          {del.type === "file" ? (
                            <Upload size={12} />
                          ) : (
                            <LinkIcon size={12} />
                          )}
                          {del.type === "file" ? del.file_name : del.link_url}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 sm:mt-0">
                      {del.status === "approved" ? (
                        <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-bold rounded-lg truncate">
                          Client Approved
                        </span>
                      ) : (
                        <button
                          onClick={() =>
                            handleDeliverStatus(del.id, "delivered")
                          }
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg shadow-sm border transition ${del.status === "delivered" ? "bg-blue-50 border-blue-200 text-blue-700" : "bg-white hover:bg-gray-50 text-gray-700 border-gray-200"}`}
                        >
                          Mark Delivered
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "messages" && (
          <div className="flex flex-col h-[500px] border border-gray-200 rounded-xl overflow-hidden bg-gray-50/50">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <p className="text-center text-sm text-gray-400 pt-8">
                  No messages yet. Send one to start.
                </p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender_type === "owner" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`px-4 py-2.5 rounded-2xl max-w-[80%] text-sm ${msg.sender_type === "owner" ? "bg-slate-800 text-white rounded-br-sm shadow-sm" : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm"}`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                    <span className="text-[10px] text-gray-400 mt-1 font-medium mx-1">
                      {msg.sender_name} ·{" "}
                      {format(new Date(msg.created_at), "h:mm a")}
                    </span>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={handleSendMessage}
              className="p-3 bg-white border-t border-gray-200 flex gap-2 items-end"
            >
              <textarea
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Reply to client..."
                className="flex-1 max-h-32 min-h-[44px] text-sm px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none resize-none"
              />
              <button
                type="submit"
                disabled={sendingMsg || !messageInput.trim()}
                className="w-[44px] h-[44px] shrink-0 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center justify-center transition disabled:opacity-50"
              >
                {sendingMsg ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </form>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-6">
            <div className="p-5 border border-red-100 bg-red-50/30 rounded-xl">
              <h3 className="font-bold text-red-800 mb-1">
                Revoke Portal Access
              </h3>
              <p className="text-sm text-red-600 mb-4 max-w-lg">
                If you revoke access, the client will immediately be locked out
                of the portal link, and all internal views will be blocked.
              </p>
              <button
                onClick={async () => {
                  if (
                    confirm("Are you sure you want to revoke portal access?")
                  ) {
                    await fetch(`/api/deals/${dealId}/portal`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "revoke_portal" }),
                    });
                    fetchPortalData();
                  }
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg shadow-sm text-sm transition"
              >
                Terminate Session
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
