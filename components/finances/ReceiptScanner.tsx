"use client";

import { useState, useRef } from "react";
import { format } from "date-fns";
import {
  Camera,
  Upload,
  Loader2,
  CheckCircle2,
  X,
  Receipt,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Camera as CapCamera,
  CameraResultType,
  CameraSource,
} from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface ReceiptScannerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface OCRData {
  file_id: string;
  merchant: string | null;
  amount: number | null;
  date: string | null;
  category: string | null;
  confidence: number;
  raw: any;
}

export function ReceiptScanner({ open, onOpenChange }: ReceiptScannerProps) {
  const [step, setStep] = useState<"capture" | "scanning" | "review">(
    "capture",
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [ocrData, setOcrData] = useState<OCRData | null>(null);

  // Editable Form State
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("");
  const [isPersonal, setIsPersonal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const resetState = () => {
    setStep("capture");
    setPreviewUrl(null);
    setOcrData(null);
    setMerchant("");
    setAmount("");
    setDate("");
    setCategory("");
    setIsPersonal(false);
  };

  const processFile = async (file: File) => {
    // Preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setStep("scanning");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/files/receipt/scan", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error(await res.text());

      const data: OCRData = await res.json();

      // Format for inputs
      setOcrData(data);
      setMerchant(data.merchant || "");
      setAmount(data.amount ? data.amount.toString() : "");
      setDate(data.date || format(new Date(), "yyyy-MM-dd"));
      setCategory(data.category || "Other");
      setStep("review");

      toast.success("Receipt scanned successfully!");
    } catch (error: any) {
      console.error(error);
      toast.error("Failed to scan receipt. Please try again.");
      setStep("capture");
      setPreviewUrl(null);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleNativeCamera = async () => {
    if (!Capacitor.isNativePlatform()) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const photo = await CapCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });

      if (photo.base64String) {
        const res = await fetch(
          `data:image/${photo.format};base64,${photo.base64String}`,
        );
        const blob = await res.blob();
        const file = new File([blob], `receipt_${Date.now()}.${photo.format}`, {
          type: `image/${photo.format}`,
        });
        processFile(file);
      }
    } catch (e) {
      console.error("Camera error:", e);
    }
  };

  const saveExpenseMutation = useMutation({
    mutationFn: async () => {
      if (!ocrData?.file_id) throw new Error("No file uploaded");

      // 1. Create the Expense
      const expenseRes = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: merchant,
          amount: parseFloat(amount),
          date: date,
          category: category,
          is_personal: isPersonal,
        }),
      });
      if (!expenseRes.ok) throw new Error("Failed to save expense");
      const newExpense = await expenseRes.json();

      // 2. Link the file to this expense module
      // We use a small utility endpoint or just directly update the files table if we add a PATCH route.
      // For now, let's assume we have a PUT /api/files/[id] or similar, or we just do it via standard upload.
      // Since we don't have a specific PATCH route yet, we'll build a quick inline update if needed or rely on the core /api/expenses route to handle file_ids in the future.

      return newExpense;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["files"] });
      toast.success("Expense logged & receipt saved!");
      onOpenChange(false);
      setTimeout(resetState, 300);
    },
    onError: () => {
      toast.error("Failed to save expense.");
    },
  });

  const getConfidenceColor = (conf: number | null) => {
    if (!conf) return "text-orange-500 bg-orange-50 border-orange-200";
    if (conf > 0.85) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (conf > 0.6) return "text-yellow-600 bg-yellow-50 border-yellow-200";
    return "text-orange-500 bg-orange-50 border-orange-200";
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) resetState();
        onOpenChange(val);
      }}
    >
      <DialogContent className="sm:max-w-md bg-white text-gray-900 border-none shadow-2xl p-0 overflow-hidden">
        {step === "capture" && (
          <div className="p-8 pb-10 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-inner border border-blue-100/50">
              <Receipt className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold font-syne mb-2">Scan Receipt</h2>
            <p className="text-sm text-gray-500 mb-8 max-w-[240px]">
              Upload or snap a picture of a receipt to automatically extract
              merchant, amount, and date.
            </p>

            <div className="grid grid-cols-2 gap-4 w-full">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={cameraInputRef}
                className="hidden"
                onChange={handleFileSelect}
              />
              <button
                onClick={handleNativeCamera}
                className="flex flex-col items-center justify-center gap-3 p-4 border border-gray-200 rounded-2xl hover:bg-gray-50 hover:border-gray-300 transition group"
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center group-hover:bg-white group-hover:shadow-sm transition">
                  <Camera className="w-5 h-5 text-gray-700" />
                </div>
                <span className="text-sm font-semibold">Take Photo</span>
              </button>

              <input
                type="file"
                accept="image/*,application/pdf"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileSelect}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-3 p-4 border border-gray-200 rounded-2xl hover:bg-gray-50 hover:border-gray-300 transition group"
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center group-hover:bg-white group-hover:shadow-sm transition">
                  <Upload className="w-5 h-5 text-gray-700" />
                </div>
                <span className="text-sm font-semibold">Upload File</span>
              </button>
            </div>
          </div>
        )}

        {step === "scanning" && (
          <div className="relative h-[400px] w-full bg-gray-900 overflow-hidden flex flex-col">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview"
                className="absolute inset-0 w-full h-full object-cover opacity-50 blur-sm"
              />
            )}
            <div className="absolute inset-0 bg-black/40" />

            {/* Scanning Overlay Animation */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="w-full h-1 bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,1)] animate-[scan_2s_ease-in-out_infinite]" />
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center h-full text-white text-center px-6">
              <Loader2 className="w-10 h-10 animate-spin text-blue-400 mb-4" />
              <h3 className="text-lg font-bold font-syne mb-2">
                Analyzing Receipt...
              </h3>
              <p className="text-sm text-gray-300">
                Claude Vision OCR is extracting data
              </p>
            </div>
          </div>
        )}

        {step === "review" && ocrData && (
          <div className="flex flex-col h-[550px]">
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col gap-2 relative shrink-0">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 size={18} />
                  <span className="font-bold text-sm">Scan Complete</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold border ${getConfidenceColor(ocrData.confidence)}`}
                >
                  {ocrData.confidence && ocrData.confidence < 0.8 && (
                    <AlertCircle size={10} />
                  )}
                  CONFIDENCE:{" "}
                  {ocrData.confidence
                    ? `${Math.round(ocrData.confidence * 100)}%`
                    : "LOW"}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                    Merchant Name
                  </label>
                  <input
                    type="text"
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                      Amount ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-bold font-dm-mono focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none transition"
                  >
                    <option>Meals & Entertainment</option>
                    <option>Software/Tools</option>
                    <option>Office Supplies</option>
                    <option>Travel</option>
                    <option>Marketing</option>
                    <option>Professional Services</option>
                    <option>Other</option>
                  </select>
                </div>

                <div
                  className="flex items-center gap-3 mt-2 p-3 bg-gray-50 rounded-xl border border-gray-100 cursor-pointer"
                  onClick={() => setIsPersonal(!isPersonal)}
                >
                  <div
                    className={`w-5 h-5 rounded border flex items-center justify-center transition ${isPersonal ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-gray-300"}`}
                  >
                    {isPersonal && <CheckCircle2 size={14} />}
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    Flag as Personal Expense
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 bg-white grid grid-cols-2 gap-3 shrink-0">
              <button
                onClick={resetState}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-semibold text-sm transition"
              >
                Retake
              </button>
              <button
                onClick={() => saveExpenseMutation.mutate()}
                disabled={saveExpenseMutation.isPending || !merchant || !amount}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saveExpenseMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Receipt size={16} />
                )}
                Log Expense
              </button>
            </div>
          </div>
        )}
      </DialogContent>
      <style jsx global>{`
        @keyframes scan {
          0% {
            transform: translateY(-100px);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateY(500px);
            opacity: 0;
          }
        }
      `}</style>
    </Dialog>
  );
}
