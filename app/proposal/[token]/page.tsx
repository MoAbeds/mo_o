"use client";

import { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  AlertCircle,
  Loader2,
  Check,
} from "lucide-react";
import SignatureCanvas from "react-signature-canvas";
import { formatCurrency } from "@/lib/utils";
// @ts-ignore
import Confetti from "react-dom-confetti";

export default function PublicProposalPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [proposal, setProposal] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [signatureMode, setSignatureMode] = useState<"draw" | "type">("draw");
  const [typedSignature, setTypedSignature] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [signing, setSigning] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [showDecline, setShowDecline] = useState(false);

  const sigPad = useRef<any>(null);

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const res = await fetch(`/api/proposals/public/${token}`);
        if (!res.ok) throw new Error("Document not found");
        const data = await res.json();
        setProposal(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDoc();
  }, [token]);

  const handleSign = async () => {
    if (!agreed) {
      alert("You must agree to the terms.");
      return;
    }

    let sigData = "";
    if (signatureMode === "draw") {
      if (sigPad.current?.isEmpty()) {
        alert("Please draw your signature.");
        return;
      }
      sigData = sigPad.current.getTrimmedCanvas().toDataURL("image/png");
    } else {
      if (!typedSignature.trim()) {
        alert("Please type your signature.");
        return;
      }
      // Create a fake canvas for the typed signature to keep it image-based
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 100;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "black";
        ctx.font = '36px "Brush Script MT", cursive';
        ctx.fillText(typedSignature, 20, 60);
      }
      sigData = canvas.toDataURL("image/png");
    }

    setSigning(true);
    try {
      const res = await fetch(`/api/proposals/public/${token}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signature_data: sigData,
          agreed_to_terms: agreed,
        }),
      });
      const result = await res.json();
      if (res.ok) {
        setProposal({
          ...proposal,
          status: "signed",
          signed_at: new Date().toISOString(),
        });
      } else {
        alert(result.error);
      }
    } finally {
      setSigning(false);
    }
  };

  const handleDecline = async () => {
    if (!declineReason.trim()) {
      alert("Please provide a reason for declining.");
      return;
    }
    setDeclining(true);
    try {
      const res = await fetch(`/api/proposals/public/${token}/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: declineReason }),
      });
      if (res.ok) {
        setProposal({
          ...proposal,
          status: "declined",
          declined_at: new Date().toISOString(),
        });
        setShowDecline(false);
      } else {
        alert("Failed to decline.");
      }
    } finally {
      setDeclining(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );

  if (!proposal)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
        <AlertCircle size={48} className="text-red-400 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Document Unavailable
        </h1>
        <p className="text-gray-500">
          This document may have been deleted or the link is invalid.
        </p>
      </div>
    );

  const isSigned = proposal.status === "signed";
  const isDeclined = proposal.status === "declined";
  const isExpired =
    proposal.status === "expired" ||
    (proposal.valid_until && new Date(proposal.valid_until) < new Date());

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-gray-900 selection:bg-blue-100">
      {/* Header / Brand Bar */}
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold tracking-tight">
              {proposal.users?.raw_user_meta_data?.full_name?.[0] || "A"}
            </div>
            <span className="font-semibold">
              {proposal.users?.raw_user_meta_data?.full_name || "Apex OS User"}
            </span>
          </div>
          {isSigned && (
            <a
              href={`/api/proposals/${proposal.id}/pdf?token=${token}`}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors"
            >
              <Download size={16} /> Download PDF
            </a>
          )}
        </div>
      </div>

      {/* Document Content */}
      <div className="max-w-3xl mx-auto px-6 py-12 md:py-20">
        {/* Status Banners */}
        {isSigned && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12 bg-emerald-50 border border-emerald-100 rounded-2xl p-6 flex items-start gap-4"
          >
            <CheckCircle2 className="text-emerald-500 shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-emerald-900 text-lg">
                Document Signed & Secured
              </h3>
              <p className="text-emerald-700 mt-1">
                Thank you. This document was successfully signed on{" "}
                {new Date(proposal.signed_at).toLocaleString()}. You will
                receive a copy via email shortly.
              </p>
              <div className="mt-4">
                <Confetti
                  active={true}
                  config={{ spread: 100, elementCount: 200 }}
                />
              </div>
            </div>
          </motion.div>
        )}
        {isDeclined && (
          <div className="mb-12 bg-gray-100 border border-gray-200 rounded-2xl p-6 flex items-start gap-4">
            <AlertCircle className="text-gray-500 shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-gray-900 text-lg">
                Document Declined
              </h3>
              <p className="text-gray-600 mt-1">
                You have declined this document on{" "}
                {new Date(proposal.declined_at).toLocaleString()}. The sender
                has been notified.
              </p>
            </div>
          </div>
        )}
        {isExpired && !isSigned && !isDeclined && (
          <div className="mb-12 bg-amber-50 border border-amber-200 rounded-2xl p-6 ">
            <h3 className="font-bold text-amber-900 text-lg">
              Document Expired
            </h3>
            <p className="text-amber-800 mt-1">
              This document expired on{" "}
              {new Date(proposal.valid_until).toLocaleDateString()}. Please
              contact the sender for an updated version.
            </p>
          </div>
        )}

        {/* Blocks Rendering */}
        <div
          className={`${isSigned || isDeclined || isExpired ? "opacity-50 pointer-events-none grayscale-[0.3]" : ""}`}
        >
          {proposal.content?.map((block: any, idx: number) => (
            <PublicBlockRenderer key={idx} block={block} />
          ))}
        </div>

        {/* Action Area (Signature) */}
        {!isSigned && !isDeclined && !isExpired && (
          <div className="mt-20 pt-16 border-t border-gray-200" id="sign-area">
            {showDecline ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-50 rounded-3xl p-8 border border-gray-200"
              >
                <h3 className="font-bold text-xl text-gray-900 mb-2">
                  Decline Document
                </h3>
                <p className="text-gray-500 mb-6">
                  Please provide a reason for declining. This will be sent to
                  the document owner.
                </p>
                <textarea
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full rounded-xl bg-white border border-gray-200 p-4 min-h-[120px] outline-none focus:border-red-500 mb-6"
                  placeholder="Reason for declining..."
                />
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowDecline(false)}
                    className="px-6 py-3 font-medium text-gray-600 rounded-xl hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDecline}
                    disabled={declining}
                    className="px-6 py-3 font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors flex items-center justify-center"
                  >
                    {declining ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      "Decline Document"
                    )}
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="bg-white rounded-[2rem] p-8 md:p-12 border border-gray-200 shadow-xl shadow-gray-200/50">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="font-bold text-2xl font-syne text-gray-900">
                    Sign Document
                  </h3>
                  <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full font-medium flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />{" "}
                    Action Required
                  </div>
                </div>

                <div className="flex gap-4 border-b border-gray-100 mb-6">
                  <button
                    onClick={() => setSignatureMode("draw")}
                    className={`pb-3 text-sm font-semibold transition-colors relative ${signatureMode === "draw" ? "text-gray-900" : "text-gray-400"}`}
                  >
                    Draw Signature
                    {signatureMode === "draw" && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-900 rounded-t-full" />
                    )}
                  </button>
                  <button
                    onClick={() => setSignatureMode("type")}
                    className={`pb-3 text-sm font-semibold transition-colors relative ${signatureMode === "type" ? "text-gray-900" : "text-gray-400"}`}
                  >
                    Type Signature
                  </button>
                </div>

                <div className="bg-gray-50 rounded-2xl border border-gray-200 mb-6 overflow-hidden relative">
                  {signatureMode === "draw" ? (
                    <div className="cursor-crosshair">
                      <SignatureCanvas
                        ref={sigPad}
                        penColor="black"
                        canvasProps={{ className: "w-full h-48 block" }}
                      />
                      <button
                        onClick={() => sigPad.current?.clear()}
                        className="absolute top-3 right-3 text-xs bg-white border border-gray-200 px-2 py-1 rounded text-gray-500 hover:text-gray-900 shadow-sm"
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <div className="p-8 flex items-center justify-center h-48 bg-white">
                      <input
                        type="text"
                        value={typedSignature}
                        onChange={(e) => setTypedSignature(e.target.value)}
                        placeholder="Type your full name"
                        className="w-full text-center text-4xl outline-none border-b border-gray-200 pb-2 bg-transparent text-gray-900 placeholder:block"
                        style={{ fontFamily: '"Brush Script MT", cursive' }}
                      />
                    </div>
                  )}
                </div>

                <label className="flex gap-4 items-start cursor-pointer group mb-10">
                  <div
                    className={`mt-1 flex-shrink-0 w-6 h-6 rounded border flex items-center justify-center transition-colors ${agreed ? "bg-indigo-600 border-indigo-600" : "bg-white border-gray-300 group-hover:border-indigo-400"}`}
                  >
                    {agreed && <Check size={14} className="text-white" />}
                  </div>
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <span className="text-gray-600 leading-relaxed text-sm">
                    By checking this box, I permanently agree to the terms and
                    conditions outlined in this document. I understand that this
                    electronic signature is legally binding.
                  </span>
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-4 pt-6 border-t border-gray-100">
                  <button
                    onClick={handleSign}
                    disabled={signing || !agreed}
                    className="w-full sm:w-auto flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 rounded-xl shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center justify-center text-lg"
                  >
                    {signing ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      "Sign & Accept"
                    )}
                  </button>
                  <button
                    onClick={() => setShowDecline(true)}
                    className="w-full sm:w-auto px-6 py-4 font-semibold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// PUBLIC BLOCK RENDERER
// -------------------------------------------------------------
function PublicBlockRenderer({ block }: { block: any }) {
  const data = block.data;

  switch (block.type) {
    case "cover":
      return (
        <div className="py-24 text-center border-b border-gray-200 mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 font-syne mb-6 leading-tight">
            {data.title}
          </h1>
          {data.subtitle && (
            <p className="text-xl md:text-2xl text-gray-500 font-medium mb-12">
              {data.subtitle}
            </p>
          )}
          <div className="inline-block text-left bg-gray-50 rounded-2xl p-8 border border-gray-200 w-full max-w-sm mt-8 shadow-sm">
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">
              Prepared For
            </p>
            <p className="text-xl font-bold text-gray-900">
              {data.client_name || "Client Name"}
            </p>
            {data.date && (
              <p className="text-gray-500 mt-2 font-medium">
                {new Date(data.date).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            )}
          </div>
        </div>
      );
    case "heading":
      if (data.level === 1)
        return (
          <h1 className="text-3xl font-bold font-syne text-gray-900 mt-16 mb-8">
            {data.text}
          </h1>
        );
      if (data.level === 2)
        return (
          <h2 className="text-2xl font-bold font-syne text-gray-900 mt-12 mb-6">
            {data.text}
          </h2>
        );
      return (
        <h3 className="text-xl font-bold text-gray-800 mt-10 mb-4">
          {data.text}
        </h3>
      );
    case "text":
      return (
        <div
          className="prose prose-lg prose-gray max-w-none text-gray-700 leading-relaxed mb-8 prose-p:my-4 prose-a:text-indigo-600 hover:prose-a:text-indigo-500"
          dangerouslySetInnerHTML={{ __html: data.content }}
        />
      );
    case "pricing":
      const subtotal =
        data.items?.reduce(
          (sum: number, it: any) => sum + Number(it.price),
          0,
        ) || 0;
      return (
        <div className="my-12 rounded-[2rem] border border-gray-200 overflow-hidden bg-white shadow-xl shadow-gray-200/40">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs font-bold uppercase tracking-wider text-gray-500">
                <th className="px-8 py-5">Service Description</th>
                <th className="px-8 py-5 text-right w-48">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/80">
              {data.items?.map((item: any, i: number) => (
                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-8 py-6">
                    <p className="font-bold text-gray-900 text-lg mb-1">
                      {item.name || "Item"}
                    </p>
                    {item.description && (
                      <p className="text-gray-500 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="px-8 py-6 text-right font-mono text-gray-900 font-semibold text-lg">
                    {formatCurrency(item.price)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-900 text-white">
                <td className="px-8 py-6 text-right font-bold font-syne uppercase tracking-wider text-sm opacity-80">
                  Total Investment
                </td>
                <td className="px-8 py-6 text-right font-bold font-mono text-2xl text-emerald-400">
                  {formatCurrency(subtotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      );
    case "scope":
      return (
        <div className="my-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.items?.map((item: any, i: number) => (
            <div
              key={i}
              className="flex gap-4 items-start p-6 bg-gray-50 border border-gray-100 rounded-2xl"
            >
              <CheckCircle2 className="text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-gray-900 mb-1">{item.title}</h4>
                <p className="text-gray-600 text-sm">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      );
    case "timeline":
      return (
        <div className="my-10 space-y-6">
          {data.phases?.map((phase: any, i: number) => (
            <div
              key={i}
              className="flex gap-6 items-start relative pb-6 border-b border-gray-100 last:border-0"
            >
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg font-syne">
                {i + 1}
              </div>
              <div>
                <div className="flex items-end gap-3 mb-2">
                  <h4 className="font-bold text-xl text-gray-900">
                    {phase.name}
                  </h4>
                  <span className="text-sm font-semibold text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-full">
                    {phase.duration}
                  </span>
                </div>
                {phase.tasks?.length > 0 && (
                  <ul className="text-gray-600 space-y-2 mt-3 list-disc pl-5">
                    {phase.tasks.map((task: string, idx: number) => (
                      <li key={idx}>{task}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    case "divider":
      return <hr className="my-16 border-gray-200" />;
    case "signature":
      return null; // Publicly handled globally at the bottom
    default:
      return null;
  }
}
