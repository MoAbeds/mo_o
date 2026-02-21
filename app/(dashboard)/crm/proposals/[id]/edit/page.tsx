"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, Reorder } from "framer-motion";
import {
  ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  GripVertical,
  Type,
  GripHorizontal,
  FileText,
  CheckSquare,
  Calendar,
  DollarSign,
  Users,
  HelpCircle,
  Quote,
  PenTool,
  LayoutTemplate,
  Loader2,
  Play,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";

// --- Types ---
type BlockType =
  | "cover"
  | "heading"
  | "text"
  | "scope"
  | "timeline"
  | "pricing"
  | "team"
  | "faq"
  | "testimonial"
  | "signature"
  | "divider"
  | "image";

interface Block {
  id?: string; // local client id for reordering
  type: BlockType;
  data: any;
}

const BLOCK_ICONS: Record<BlockType, any> = {
  cover: LayoutTemplate,
  heading: Type,
  text: FileText,
  scope: CheckSquare,
  timeline: Calendar,
  pricing: DollarSign,
  team: Users,
  faq: HelpCircle,
  testimonial: Quote,
  signature: PenTool,
  divider: GripHorizontal,
  image: Play,
};

const DEFAULT_BLOCKS: Record<BlockType, any> = {
  cover: {
    title: "Proposal Title",
    subtitle: "Prepared for Client",
    date: new Date().toISOString().split("T")[0],
  },
  heading: { text: "Section Heading", level: 2 },
  text: { content: "Start writing here..." },
  scope: {
    items: [
      {
        title: "Deliverable 1",
        description: "Description here",
        included: true,
      },
    ],
  },
  timeline: {
    phases: [
      { name: "Phase 1", duration: "1 Week", tasks: ["Task 1", "Task 2"] },
    ],
  },
  pricing: {
    currency: "USD",
    items: [{ name: "Service", description: "Details", price: 1000 }],
    total: 1000,
  },
  team: { members: [{ name: "Name", role: "Role", bio: "" }] },
  faq: { items: [{ question: "Question?", answer: "Answer." }] },
  testimonial: { quote: "Great work!", author: "Client", company: "Company" },
  signature: { label: "Client Signature" },
  divider: {},
  image: { url: "", caption: "", width: "100%" },
};

export default function ProposalBuilderPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Fetch Proposal
  const { data: proposal, isLoading } = useQuery({
    queryKey: ["proposal", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/proposals/${params.id}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const [blocks, setBlocks] = useState<Block[]>([]);
  const [title, setTitle] = useState("Untitled Document");
  const [validUntil, setValidUntil] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (proposal) {
      setTitle(proposal.title || "Untitled Document");
      setValidUntil(proposal.valid_until || "");
      const loadedBlocks = (proposal.content || []).map((b: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        type: b.type,
        data: b.data,
      }));
      setBlocks(
        loadedBlocks.length
          ? loadedBlocks
          : [
              { id: "init1", type: "cover", data: DEFAULT_BLOCKS.cover },
              {
                id: "init2",
                type: "signature",
                data: DEFAULT_BLOCKS.signature,
              },
            ],
      );
    }
  }, [proposal]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Strip local ids
      const content = blocks.map((b) => ({ type: b.type, data: b.data }));

      // Calculate total if pricing block exists
      let total_value = 0;
      const pricingBlock = blocks.find((b) => b.type === "pricing");
      if (pricingBlock) {
        total_value = pricingBlock.data.items.reduce(
          (sum: number, it: any) => sum + Number(it.price),
          0,
        );
        pricingBlock.data.total = total_value;
      }

      await fetch(`/api/proposals/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          valid_until: validUntil || null,
          content,
          total_value,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["proposal", params.id] });
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    await handleSave();
    const res = await fetch(`/api/proposals/${params.id}/send`, {
      method: "POST",
    });
    if (res.ok) {
      alert("Sent successfully!");
    } else {
      alert("Failed to send.");
    }
  };

  const addBlock = (type: BlockType) => {
    setBlocks([
      ...blocks,
      {
        id: Math.random().toString(36).substr(2, 9),
        type,
        data: JSON.parse(JSON.stringify(DEFAULT_BLOCKS[type])),
      },
    ]);
  };

  const updateBlock = (id: string, newData: any) => {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, data: newData } : b)));
  };

  const removeBlock = (id: string) => {
    setBlocks(blocks.filter((b) => b.id !== id));
  };

  if (isLoading)
    return (
      <div className="p-20 flex justify-center">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );

  return (
    <div className="flex flex-col h-full bg-[#050810] text-gray-200">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-[#0a0f1d] border-b border-white/5 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400"
          >
            <ArrowLeft size={18} />
          </button>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-transparent text-xl font-bold text-white outline-none border-b border-transparent hover:border-white/20 focus:border-blue-500 transition-colors px-1 py-0.5"
          />
          <span
            className={`text-xs px-2.5 py-1 rounded-full capitalize font-semibold ${proposal?.status === "signed" ? "bg-emerald-500/10 text-emerald-400" : "bg-gray-500/10 text-gray-400"}`}
          >
            {proposal?.status || "Draft"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="bg-white/5 border border-white/10 text-sm px-3 py-2 rounded-lg outline-none text-gray-300"
            title="Valid Until"
          />
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium transition-colors"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}{" "}
            Save
          </button>
          <button
            onClick={handleSend}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-500/20"
          >
            <Send size={16} /> Send to Client
          </button>
        </div>
      </header>

      {/* Split View */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Editor */}
        <div className="w-1/2 flex flex-col border-r border-white/5 bg-[#0a0f1d] overflow-hidden">
          <div className="p-4 border-b border-white/5 bg-[#0d1222] flex gap-2 overflow-x-auto no-scrollbar shrink-0">
            {(Object.keys(BLOCK_ICONS) as BlockType[]).map((type) => {
              const Icon = BLOCK_ICONS[type];
              return (
                <button
                  key={type}
                  onClick={() => addBlock(type)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-xs font-medium whitespace-nowrap transition-colors"
                >
                  <Icon size={14} className="text-gray-400" />{" "}
                  <span className="capitalize">{type}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <Reorder.Group
              axis="y"
              values={blocks}
              onReorder={setBlocks}
              className="space-y-4"
            >
              {blocks.map((block) => (
                <Reorder.Item
                  key={block.id}
                  value={block}
                  className="bg-[#131b2c] border border-white/5 rounded-xl group relative select-none"
                >
                  <div className="flex items-center justify-between p-3 border-b border-white/5 bg-white/[0.02]">
                    <div className="flex items-center gap-3">
                      <div className="cursor-grab active:cursor-grabbing p-1 hover:bg-white/10 rounded text-gray-500 transition-colors">
                        <GripVertical size={16} />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        {block.type}
                      </span>
                    </div>
                    <button
                      onClick={() => removeBlock(block.id!)}
                      className="p-1.5 hover:bg-red-500/20 text-gray-500 hover:text-red-400 rounded transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="p-4 cursor-text select-text block-content-editor">
                    <BlockEditorRenderer
                      block={block}
                      onChange={(data) => updateBlock(block.id!, data)}
                    />
                  </div>
                </Reorder.Item>
              ))}
              {blocks.length === 0 && (
                <div className="text-center p-12 text-gray-500 border border-dashed border-white/10 rounded-xl">
                  <p className="mb-4">No blocks in this document.</p>
                  <p className="text-sm">
                    Click the tags above to add content sections.
                  </p>
                </div>
              )}
            </Reorder.Group>
          </div>
        </div>

        {/* Right: Live Preview */}
        <div className="w-1/2 flex flex-col bg-white overflow-hidden text-gray-900">
          <div className="bg-gray-100 border-b border-gray-200 p-2 text-center text-xs font-medium text-gray-500 uppercase tracking-widest shrink-0 shadow-sm z-10">
            Live Preview
          </div>
          <div className="flex-1 overflow-y-auto p-8 md:p-12 pb-32">
            <div className="max-w-3xl mx-auto">
              {blocks.map((block) => (
                <PreviewBlockRenderer key={block.id} block={block} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// BLOCK EDITORS
// -------------------------------------------------------------
function BlockEditorRenderer({
  block,
  onChange,
}: {
  block: Block;
  onChange: (d: any) => void;
}) {
  const data = block.data;

  switch (block.type) {
    case "cover":
      return (
        <div className="space-y-3">
          <input
            className="w-full bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500"
            value={data.title}
            onChange={(e) => onChange({ ...data, title: e.target.value })}
            placeholder="Main Title"
          />
          <input
            className="w-full bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500"
            value={data.subtitle}
            onChange={(e) => onChange({ ...data, subtitle: e.target.value })}
            placeholder="Subtitle"
          />
          <div className="flex gap-2">
            <input
              className="flex-1 bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500"
              value={data.client_name || ""}
              onChange={(e) =>
                onChange({ ...data, client_name: e.target.value })
              }
              placeholder="Client Name"
            />
            <input
              type="date"
              className="bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500 text-gray-300"
              value={data.date}
              onChange={(e) => onChange({ ...data, date: e.target.value })}
            />
          </div>
        </div>
      );
    case "heading":
      return (
        <div className="flex gap-2">
          <select
            className="bg-black/20 border border-white/10 rounded p-2 text-sm outline-none text-gray-300"
            value={data.level}
            onChange={(e) =>
              onChange({ ...data, level: Number(e.target.value) })
            }
          >
            <option value={1}>H1</option>
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
          <input
            className="flex-1 bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500 font-bold"
            value={data.text}
            onChange={(e) => onChange({ ...data, text: e.target.value })}
            placeholder="Heading text"
          />
        </div>
      );
    case "text":
      return (
        <div className="space-y-2">
          <textarea
            className="w-full bg-black/20 border border-white/10 rounded p-3 text-sm outline-none focus:border-blue-500 h-32 resize-y"
            value={data.content.replace(/<[^>]*>?/gm, "")} // naive strip for raw editor
            onChange={(e) =>
              onChange({
                ...data,
                content: `<p>${e.target.value.replace(/\n/g, "<br/>")}</p>`,
              })
            }
            placeholder="Write content here..."
          />
          <div className="flex justify-end">
            <button className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-1 rounded border border-blue-500/20 hover:bg-blue-500/20 transition-colors">
              ✨ Rewrite with AI
            </button>
          </div>
        </div>
      );
    case "pricing":
      return (
        <div className="space-y-3">
          {data.items?.map((item: any, i: number) => (
            <div key={i} className="flex gap-2 items-start relative group">
              <div className="flex-1 space-y-2">
                <input
                  className="w-full bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500 font-medium text-white"
                  value={item.name}
                  onChange={(e) => {
                    const items = [...data.items];
                    items[i].name = e.target.value;
                    onChange({ ...data, items });
                  }}
                  placeholder="Line item name"
                />
                <input
                  className="w-full bg-transparent border-b border-white/10 p-1 text-xs outline-none text-gray-400 focus:border-blue-500"
                  value={item.description}
                  onChange={(e) => {
                    const items = [...data.items];
                    items[i].description = e.target.value;
                    onChange({ ...data, items });
                  }}
                  placeholder="Short description"
                />
              </div>
              <input
                type="number"
                className="w-24 bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500 text-emerald-400 text-right font-mono"
                value={item.price}
                onChange={(e) => {
                  const items = [...data.items];
                  items[i].price = Number(e.target.value);
                  onChange({ ...data, items });
                }}
                placeholder="Price"
              />
              <button
                className="absolute -right-8 top-2 text-red-500/50 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                onClick={() => {
                  const items = data.items.filter(
                    (_: any, idx: number) => idx !== i,
                  );
                  onChange({ ...data, items });
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            onClick={() =>
              onChange({
                ...data,
                items: [
                  ...(data.items || []),
                  { name: "", description: "", price: 0 },
                ],
              })
            }
            className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1.5"
          >
            <Plus size={12} /> Add Item
          </button>
        </div>
      );
    case "signature":
      return (
        <div>
          <input
            className="bg-black/20 border border-white/10 rounded p-2 text-sm outline-none focus:border-blue-500 text-gray-300 mb-2"
            value={data.label}
            onChange={(e) => onChange({ ...data, label: e.target.value })}
            placeholder="Signature Label"
          />
        </div>
      );
    // Add minimal editors for scope, timeline as needed, right now falling back to raw JSON
    default:
      return (
        <div className="text-xs text-gray-500 italic p-4 bg-black/20 rounded">
          Editor not fully implemented for '{block.type}'. Rendering default.
        </div>
      );
  }
}

// -------------------------------------------------------------
// LIVE PREVIEW RENDERERS
// -------------------------------------------------------------
function PreviewBlockRenderer({ block }: { block: Block }) {
  const data = block.data;

  switch (block.type) {
    case "cover":
      return (
        <div className="py-24 text-center border-b border-gray-100 mb-12">
          <h1 className="text-4xl font-bold text-gray-900 tracking-tight font-syne mb-6">
            {data.title}
          </h1>
          {data.subtitle && (
            <p className="text-xl text-gray-500 mb-12 font-medium">
              {data.subtitle}
            </p>
          )}
          <div className="inline-block text-left bg-gray-50 rounded-xl p-6 border border-gray-100 w-full max-w-sm mt-8">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">
              Prepared For
            </p>
            <p className="text-lg font-semibold text-gray-800">
              {data.client_name || "Client Name"}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              {data.date ? new Date(data.date).toLocaleDateString() : ""}
            </p>
          </div>
        </div>
      );
    case "heading":
      if (data.level === 1)
        return (
          <h1 className="text-3xl font-bold font-syne text-gray-900 mt-12 mb-6">
            {data.text}
          </h1>
        );
      if (data.level === 2)
        return (
          <h2 className="text-2xl font-bold font-syne text-gray-900 mt-10 mb-5">
            {data.text}
          </h2>
        );
      return (
        <h3 className="text-xl font-bold font-syne text-gray-800 mt-8 mb-4">
          {data.text}
        </h3>
      );
    case "text":
      return (
        <div
          className="prose prose-gray max-w-none text-gray-600 leading-relaxed mb-6 prose-p:my-2"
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
        <div className="my-8 rounded-2xl border border-gray-200 overflow-hidden bg-white shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <th className="px-6 py-4 font-semibold">Service Description</th>
                <th className="px-6 py-4 font-semibold text-right w-40">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.items?.map((item: any, i: number) => (
                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">
                      {item.name || "Item"}
                    </p>
                    {item.description && (
                      <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-gray-900 font-medium">
                    {formatCurrency(item.price)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50">
                <td className="px-6 py-5 text-right font-bold text-gray-900 font-syne uppercase tracking-wider text-sm">
                  Total Investment
                </td>
                <td className="px-6 py-5 text-right font-bold text-gray-900 font-mono text-lg text-emerald-600">
                  {formatCurrency(subtotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      );
    case "divider":
      return <hr className="my-12 border-gray-200" />;
    case "signature":
      return (
        <div className="mt-16 pt-16 border-t border-gray-200">
          <div className="flex flex-col items-center max-w-xs">
            <div className="w-full h-24 bg-gray-50 border border-dashed border-gray-300 rounded-xl mb-4 flex items-center justify-center text-gray-400 text-sm">
              (Signature Box)
            </div>
            <div className="w-full border-t border-gray-900 pt-2 flex justify-between">
              <span className="font-semibold text-gray-900">
                {data.label || "Client Signature"}
              </span>
              <span className="text-gray-400 text-sm">Date</span>
            </div>
          </div>
        </div>
      );
    default:
      return (
        <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-500 italic mb-4 border border-gray-100">
          [{block.type} block]
        </div>
      );
  }
}
