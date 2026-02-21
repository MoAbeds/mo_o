"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { format } from "date-fns";
import {
  Search,
  Folder,
  File,
  Image as ImageIcon,
  FileText,
  Film,
  Upload,
  Download,
  Trash,
  Eye,
  Grid as GridIcon,
  List as ListIcon,
  Loader2,
  Link as LinkIcon,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatBytes } from "@/lib/utils";

export default function FileManagerPage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch Files
  const { data: files = [], isLoading } = useQuery({
    queryKey: ["files", selectedModule],
    queryFn: async () => {
      const url = new URL("/api/files", window.location.origin);
      if (selectedModule !== "all")
        url.searchParams.set("module", selectedModule);
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load files");
      const data = await res.json();
      return data.files as any[];
    },
  });

  const filteredFiles = files.filter(
    (f) =>
      f.file_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.ocr_merchant &&
        f.ocr_merchant.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const totalUsage = files.reduce((acc, f) => acc + (f.file_size || 0), 0);
  const quota = 50 * 1024 * 1024 * 1024; // 50GB
  const usagePercent = Math.min((totalUsage / quota) * 100, 100);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setUploading(true);
    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const formData = new FormData();
        formData.append("file", selectedFiles[i]);
        // Attach generic module label if we are filtered
        if (selectedModule !== "all") formData.append("module", selectedModule);

        const res = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) throw new Error("Upload failed");
      }
      toast.success(`${selectedFiles.length} file(s) uploaded successfully`);
      queryClient.invalidateQueries({ queryKey: ["files"] });
    } catch (error) {
      toast.error("Failed to upload files");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownload = async (id: string, fileName: string) => {
    try {
      toast.loading("Getting download link...", { id: "download" });
      const res = await fetch(`/api/files/${id}`);
      if (!res.ok) throw new Error();
      const { url } = await res.json();
      // Trigger download
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success("Ready", { id: "download" });
    } catch (e) {
      toast.error("Download failed", { id: "download" });
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !confirm("Delete this file? This will remove it from all linked modules.")
    )
      return;
    try {
      const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      queryClient.invalidateQueries({ queryKey: ["files"] });
      toast.success("File deleted");
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const getFileIcon = (type: string, isReceipt: boolean) => {
    if (isReceipt) return <FileText className="text-emerald-500" />;
    if (type?.includes("image/"))
      return <ImageIcon className="text-blue-500" />;
    if (type?.includes("video/")) return <Film className="text-purple-500" />;
    if (type?.includes("pdf")) return <FileText className="text-red-500" />;
    return <File className="text-gray-400" />;
  };

  return (
    <div className="flex h-full bg-white text-gray-900 font-sans">
      {/* Sidebar */}
      <div className="w-64 border-r border-gray-200 bg-gray-50/50 flex flex-col hidden md:flex shrink-0">
        <div className="p-6">
          <h2 className="text-lg font-bold font-syne mb-6">File Manager</h2>
          <input
            type="file"
            multiple
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <button
            onClick={handleUploadClick}
            disabled={uploading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Upload Files
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 space-y-1">
          <p className="px-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 mt-4">
            Locations
          </p>

          {[
            { id: "all", label: "All Files", icon: <Folder size={16} /> },
            {
              id: "expense",
              label: "Expenses & Receipts",
              icon: <FileText size={16} />,
            },
            { id: "contact", label: "Contacts", icon: <Folder size={16} /> },
            { id: "deal", label: "Deals", icon: <Folder size={16} /> },
            { id: "invoice", label: "Invoices", icon: <Folder size={16} /> },
            { id: "note", label: "Notes", icon: <Folder size={16} /> },
          ].map((mod) => (
            <button
              key={mod.id}
              onClick={() => setSelectedModule(mod.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${selectedModule === mod.id ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {mod.icon} {mod.label}
            </button>
          ))}
        </div>

        <div className="p-6 border-t border-gray-200">
          <p className="text-xs font-semibold text-gray-500 mb-2">
            Storage Usage
          </p>
          <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden mb-1.5">
            <div
              className="h-full bg-blue-500 rounded-full"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          <p className="text-[10px] text-gray-400 font-medium">
            {formatBytes(totalUsage)} of 50 GB used
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-4 border-b border-gray-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 w-full max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search files by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-1 focus:ring-blue-500 transition"
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-lg ml-4 shrink-0">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition ${viewMode === "grid" ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}
            >
              <GridIcon size={16} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-md transition ${viewMode === "list" ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}
            >
              <ListIcon size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-gray-300" />
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-gray-400">
                <Folder size={32} />
              </div>
              <h3 className="text-gray-900 font-bold mb-1">No files found</h3>
              <p className="text-sm text-gray-500 mb-6 max-w-sm">
                Drag and drop files here, or use the Upload button to add files
                to your digital cabinet.
              </p>
              <button
                onClick={handleUploadClick}
                className="px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm text-sm font-semibold hover:bg-gray-50 transition"
              >
                Select Files
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  className="group relative bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 transition shadow-sm flex flex-col"
                >
                  <div className="h-32 bg-gray-50 border-b border-gray-100 flex flex-col items-center justify-center p-4 relative">
                    {/* Top right badges */}
                    <div className="absolute top-2 right-2 flex gap-1">
                      {file.is_receipt && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold tracking-wider">
                          RECEIPT
                        </span>
                      )}
                    </div>

                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center border border-gray-100 mt-2">
                      {getFileIcon(file.file_type, file.is_receipt)}
                    </div>
                    {file.ocr_merchant && (
                      <p className="text-xs font-bold text-gray-700 mt-3 truncate w-full text-center">
                        {file.ocr_merchant}
                      </p>
                    )}
                  </div>
                  <div className="p-3 flex-1">
                    <p
                      className="text-xs font-medium text-gray-900 truncate"
                      title={file.file_name}
                    >
                      {file.file_name}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-gray-500">
                        {formatBytes(file.file_size)}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {format(new Date(file.created_at), "MMM d")}
                      </span>
                    </div>
                  </div>

                  {/* Hover Actions */}
                  <div className="absolute inset-0 bg-gray-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[1px]">
                    <button
                      onClick={() => handleDownload(file.id, file.file_name)}
                      className="p-2 bg-white hover:bg-gray-100 rounded-lg text-gray-900 transition"
                      title="Download"
                    >
                      <Download size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(file.id)}
                      className="p-2 bg-white hover:bg-red-50 hover:text-red-600 rounded-lg text-gray-900 transition"
                      title="Delete"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-gray-500 text-xs">
                      Name
                    </th>
                    <th className="px-4 py-3 font-semibold text-gray-500 text-xs text-right">
                      Size
                    </th>
                    <th className="px-4 py-3 font-semibold text-gray-500 text-xs">
                      Module
                    </th>
                    <th className="px-4 py-3 font-semibold text-gray-500 text-xs">
                      Date Added
                    </th>
                    <th className="px-4 py-3 font-semibold text-gray-500 text-xs text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredFiles.map((file) => (
                    <tr key={file.id} className="hover:bg-gray-50/50 group">
                      <td className="px-4 py-3 max-w-sm">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="w-8 h-8 rounded shrink-0 bg-gray-100 flex items-center justify-center">
                            {getFileIcon(file.file_type, file.is_receipt)}
                          </div>
                          <div className="truncate">
                            <p className="font-medium text-gray-900 truncate">
                              {file.ocr_merchant
                                ? `${file.ocr_merchant} Receipt`
                                : file.file_name}
                            </p>
                            {file.ocr_merchant && (
                              <p className="text-[10px] text-gray-500 truncate">
                                {file.file_name}
                              </p>
                            )}
                          </div>
                          {file.is_receipt && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                              RECEIPT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 text-xs">
                        {formatBytes(file.file_size)}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 capitalize flex items-center gap-1.5 mt-2">
                        {file.linked_module ? (
                          <>
                            <LinkIcon size={12} /> {file.linked_module}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {format(new Date(file.created_at), "MMM d, yyyy")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() =>
                              handleDownload(file.id, file.file_name)
                            }
                            className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition"
                          >
                            <Download size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(file.id)}
                            className="p-1.5 hover:bg-red-100 hover:text-red-600 rounded text-gray-600 transition"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
