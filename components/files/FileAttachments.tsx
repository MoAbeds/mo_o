"use client";

import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Paperclip,
  Download,
  Trash,
  Loader2,
  File,
  Image as ImageIcon,
  FileText,
  Film,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/utils";

interface FileAttachmentsProps {
  moduleType: string;
  linkedId: string;
  title?: string;
  description?: string;
}

export function FileAttachments({
  moduleType,
  linkedId,
  title = "Attachments",
  description = "Upload files and documents relevant to this record.",
}: FileAttachmentsProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["files", moduleType, linkedId],
    queryFn: async () => {
      const url = new URL("/api/files", window.location.origin);
      url.searchParams.set("module", moduleType);
      url.searchParams.set("linked_id", linkedId);
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load files");
      const data = await res.json();
      return data.files as any[];
    },
    enabled: !!linkedId,
  });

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
        formData.append("module", moduleType);
        formData.append("linked_id", linkedId);

        const res = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) throw new Error("Upload failed");
      }
      toast.success("Files attached successfully");
      queryClient.invalidateQueries({
        queryKey: ["files", moduleType, linkedId],
      });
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
    if (!confirm("Remove this attachment?")) return;
    try {
      const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      queryClient.invalidateQueries({
        queryKey: ["files", moduleType, linkedId],
      });
      toast.success("Attachment removed");
    } catch (e) {
      toast.error("Failed to remove attachment");
    }
  };

  const getFileIcon = (type: string) => {
    if (type?.includes("image/"))
      return <ImageIcon className="text-blue-500" size={16} />;
    if (type?.includes("video/"))
      return <Film className="text-purple-500" size={16} />;
    if (type?.includes("pdf"))
      return <FileText className="text-red-500" size={16} />;
    return <File className="text-gray-400" size={16} />;
  };

  return (
    <div className="bg-[#0a0f1d] border border-white/5 rounded-xl overflow-hidden shadow-sm">
      <div className="p-5 border-b border-white/5 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
            <Paperclip size={14} className="text-white/40" /> {title}
          </h2>
          <p className="text-xs text-white/40">{description}</p>
        </div>
        <div>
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
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-semibold font-syne border border-white/10 transition flex items-center gap-2"
          >
            {uploading ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Paperclip size={12} />
            )}
            Attach Files
          </button>
        </div>
      </div>

      <div className="p-2">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-white/30" />
          </div>
        ) : files.length === 0 ? (
          <div className="text-center py-6 text-xs text-white/30 bg-white/5 rounded-lg border border-white/5 border-dashed m-3">
            No attachments yet. Keep all related files in one place.
          </div>
        ) : (
          <div className="space-y-1">
            {files.map((file) => (
              <div
                key={file.id}
                className="group flex items-center justify-between p-3 py-2.5 rounded-lg hover:bg-white/5 transition border border-transparent hover:border-white/5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded bg-white/5 border border-white/5 flex items-center justify-center shrink-0">
                    {getFileIcon(file.file_type)}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-xs font-medium text-white/90 truncate max-w-[200px]"
                      title={file.file_name}
                    >
                      {file.file_name}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-white/40 font-dm-mono">
                        {formatBytes(file.file_size)}
                      </span>
                      <span className="text-[10px] text-white/40">
                        {format(new Date(file.created_at), "MMM d")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleDownload(file.id, file.file_name)}
                    className="p-1.5 hover:bg-white/10 rounded text-white/60 hover:text-white transition"
                    title="Download"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(file.id)}
                    className="p-1.5 hover:bg-red-500/10 rounded text-white/60 hover:text-red-400 transition"
                    title="Delete"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
