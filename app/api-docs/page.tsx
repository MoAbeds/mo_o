"use client";

import { useState } from "react";
import {
  BookOpen,
  Code,
  Terminal,
  ChevronRight,
  Shield,
  Zap,
} from "lucide-react";
import { useUIStore } from "@/lib/stores/uiStore";

export default function ApiDocsPage() {
  const { setSidebarCollapsed } = useUIStore();
  const [activeSection, setActiveSection] = useState("auth");

  // Force sidebar collapse for full width docs view
  useState(() => {
    setSidebarCollapsed(true);
    return () => setSidebarCollapsed(false);
  });

  const ENDPOINTS = [
    {
      group: "CRM",
      items: [
        {
          id: "contacts",
          method: "GET",
          path: "/api/v1/contacts",
          desc: "List contacts",
        },
        {
          id: "contacts-create",
          method: "POST",
          path: "/api/v1/contacts",
          desc: "Create contact",
        },
        {
          id: "deals",
          method: "GET",
          path: "/api/v1/deals",
          desc: "List deals",
        },
        {
          id: "deals-create",
          method: "POST",
          path: "/api/v1/deals",
          desc: "Create deal",
        },
      ],
    },
    {
      group: "Productivity",
      items: [
        {
          id: "tasks",
          method: "GET",
          path: "/api/v1/tasks",
          desc: "List tasks",
        },
        {
          id: "tasks-create",
          method: "POST",
          path: "/api/v1/tasks",
          desc: "Create task",
        },
        {
          id: "notes",
          method: "GET",
          path: "/api/v1/notes",
          desc: "List notes",
        },
      ],
    },
    {
      group: "Finance",
      items: [
        {
          id: "expenses",
          method: "GET",
          path: "/api/v1/expenses",
          desc: "List expenses",
        },
        {
          id: "invoices",
          method: "GET",
          path: "/api/v1/invoices",
          desc: "List invoices",
        },
      ],
    },
  ];

  const getMethodColor = (method: string) => {
    switch (method) {
      case "GET":
        return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      case "POST":
        return "text-green-400 bg-green-400/10 border-green-400/20";
      case "PATCH":
        return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
      case "DELETE":
        return "text-red-400 bg-red-400/10 border-red-400/20";
      default:
        return "text-gray-400 bg-gray-400/10 border-gray-400/20";
    }
  };

  return (
    <div className="flex-1 flex min-h-0 bg-base">
      {/* Sidebar Mapping */}
      <div className="w-64 border-r border-white/5 flex flex-col pt-6 shrink-0 bg-white/[0.01]">
        <div className="px-6 mb-6">
          <h1
            className="text-xl font-bold flex items-center gap-2"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            <Terminal className="text-blue-400" size={24} />
            API Docs
          </h1>
        </div>

        <div className="flex-1 overflow-auto px-3 space-y-6">
          <div className="space-y-1">
            <button
              onClick={() => setActiveSection("auth")}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSection === "auth" ? "bg-blue-500/10 text-blue-400" : "text-white/60 hover:bg-white/5 hover:text-white"}`}
            >
              Authentication
            </button>
            <button
              onClick={() => setActiveSection("rate-limits")}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSection === "rate-limits" ? "bg-blue-500/10 text-blue-400" : "text-white/60 hover:bg-white/5 hover:text-white"}`}
            >
              Rate Limits
            </button>
            <button
              onClick={() => setActiveSection("pagination")}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeSection === "pagination" ? "bg-blue-500/10 text-blue-400" : "text-white/60 hover:bg-white/5 hover:text-white"}`}
            >
              Pagination
            </button>
          </div>

          {ENDPOINTS.map((group, i) => (
            <div key={i}>
              <h3 className="px-3 text-xs font-bold text-white/30 uppercase tracking-widest mb-2">
                {group.group}
              </h3>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center gap-2 text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeSection === item.id ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5 hover:text-white"}`}
                  >
                    <span
                      className={`w-10 text-[10px] text-center py-0.5 rounded border ${getMethodColor(item.method)}`}
                    >
                      {item.method}
                    </span>
                    <span className="truncate">
                      {item.path.replace("/api/v1/", "")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto p-10 bg-[#0A0A0B]">
        <div className="max-w-4xl mx-auto space-y-12">
          {activeSection === "auth" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  Authentication
                </h2>
                <p className="text-white/60 text-lg">
                  Authenticate your API requests using API keys.
                </p>
              </div>

              <div className="p-6 border border-white/10 rounded-2xl bg-white/[0.02]">
                <h3 className="flex items-center gap-2 text-lg font-bold text-white mb-4">
                  <Shield className="text-blue-400" size={20} /> Base Mechanism
                </h3>
                <p className="text-white/60 text-sm mb-4">
                  APEX OS expects an{" "}
                  <code className="bg-white/10 px-1 py-0.5 rounded text-blue-300">
                    x-api-key
                  </code>{" "}
                  header with every request to the <code>/api/v1/*</code>{" "}
                  namespace.
                </p>
                <div className="bg-black/50 p-4 rounded-xl border border-white/5">
                  <pre className="text-sm font-mono text-green-400">
                    {`curl -X GET "https://api.apex-os.com/api/v1/contacts" \\
  -H "x-api-key: apx_8f92b7c..." \\
  -H "Content-Type: application/json"`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {activeSection === "rate-limits" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  Rate Limits
                </h2>
                <p className="text-white/60 text-lg">
                  Understanding throttling mechanisms.
                </p>
              </div>

              <div className="p-6 border border-white/10 rounded-2xl bg-white/[0.02]">
                <h3 className="flex items-center gap-2 text-lg font-bold text-white mb-4">
                  <Zap className="text-yellow-400" size={20} /> 100 Requests /
                  Minute
                </h3>
                <p className="text-white/60 text-sm mb-4">
                  Every provisioned API key is restricted to 100 requests per
                  minute by default. If you exceed this, you will receive a{" "}
                  <code className="bg-white/10 px-1 py-0.5 rounded text-red-300">
                    429 Too Many Requests
                  </code>{" "}
                  response.
                </p>
                <div className="bg-black/50 p-4 rounded-xl border border-white/5">
                  <pre className="text-sm font-mono text-blue-300">
                    {`HTTP/1.1 200 OK
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-Response-Time: 14ms`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {activeSection === "contacts" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">
                    List Contacts
                  </h2>
                  <p className="text-white/60 text-lg">
                    Retrieve a paginated list of your CRM contacts.
                  </p>
                </div>
                <span className="px-3 py-1 rounded bg-blue-500/20 text-blue-400 font-bold border border-blue-500/30">
                  GET
                </span>
              </div>

              <div className="bg-black/50 p-4 rounded-xl border border-white/5 flex items-center gap-2 font-mono text-sm text-white/50">
                <span className="text-white/30">URL</span>{" "}
                https://api.apex-os.com/api/v1/contacts
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-white text-lg border-b border-white/10 pb-2">
                  Response Example
                </h3>
                <div className="bg-[#1E1E1E] p-4 rounded-xl overflow-auto text-sm">
                  <pre className="text-white/80">
                    {`{
  "data": [
    {
      "id": "uuid",
      "first_name": "John",
      "last_name": "Doe",
      "email": "john@example.com",
      "status": "Lead",
      "created_at": "2026-02-20T..."
    }
  ],
  "meta": {
    "total": 142,
    "page": 1,
    "per_page": 20
  }
}`}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
