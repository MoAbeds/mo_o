"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Flag,
  Target,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
const YEAR = new Date().getFullYear();

export default function OKRRoadmapPage() {
  const [themes, setThemes] = useState<any[]>([]);
  const [objectives, setObjectives] = useState<any[]>([]);
  const [keyResults, setKeyResults] = useState<any[]>([]);
  const [activeQuarter, setActiveQuarter] = useState<string>("Q1");

  useEffect(() => {
    fetchRoadmapData();
  }, []);

  const fetchRoadmapData = async () => {
    const [themeRes, objRes, krRes] = await Promise.all([
      supabase.from("quarterly_themes").select("*").eq("year", YEAR),
      supabase.from("objectives").select("*").eq("year", YEAR),
      supabase.from("key_results").select("*"),
    ]);

    if (themeRes.data) setThemes(themeRes.data);
    if (objRes.data) setObjectives(objRes.data);
    if (krRes.data) setKeyResults(krRes.data);
  };

  const getThemeForQuarter = (q: string) => themes.find((t) => t.quarter === q);
  const getObjectivesForQuarter = (q: string) =>
    objectives.filter((o) => o.quarter === q);
  const getKRsForObjective = (objId: string) =>
    keyResults.filter((kr) => kr.objective_id === objId);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-base">
      <header className="px-6 border-b border-white/5 py-4 flex items-center justify-between shrink-0">
        <div>
          <h1
            className="text-xl font-bold flex items-center gap-2"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            <Navigation className="text-blue-400" size={24} />
            Strategic Roadmap {YEAR}
          </h1>
          <p
            className="text-sm mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Quarterly Themes and Objectives & Key Results (OKRs)
          </p>
        </div>
        <div className="flex bg-white/5 p-1 rounded-xl">
          {QUARTERS.map((q) => (
            <button
              key={q}
              onClick={() => setActiveQuarter(q)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeQuarter === q ? "bg-blue-500 text-white" : "text-white/60 hover:text-white"}`}
            >
              {q}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Active Quarter Theme */}
          <div
            className="p-6 rounded-2xl border border-blue-500/20"
            style={{
              background:
                "linear-gradient(135deg, rgba(59,130,246,0.1) 0%, rgba(139,92,246,0.05) 100%)",
            }}
          >
            <div className="flex items-center gap-3 mb-2">
              <Flag size={20} className="text-blue-400" />
              <h2 className="text-sm uppercase tracking-widest font-bold text-blue-400">
                {activeQuarter} {YEAR} Theme
              </h2>
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">
              {getThemeForQuarter(activeQuarter)?.theme || "No Theme Defined"}
            </h3>
            <p className="text-white/60 text-sm">
              {getThemeForQuarter(activeQuarter)?.description ||
                "Define a major overarching focus for this quarter to align your objectives."}
            </p>
          </div>

          {/* OKRs */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Target className="text-purple-400" size={18} />
                Objectives
              </h3>
              <button className="text-sm text-blue-400 hover:text-blue-300 font-medium">
                + Add Objective
              </button>
            </div>

            {getObjectivesForQuarter(activeQuarter).length === 0 ? (
              <div className="p-10 border border-white/5 rounded-2xl text-center flex flex-col items-center bg-white/5">
                <Target size={32} className="text-white/20 mb-3" />
                <p className="text-white/60 text-sm">
                  No Objectives set for {activeQuarter}.
                </p>
              </div>
            ) : (
              getObjectivesForQuarter(activeQuarter).map((obj) => {
                const krs = getKRsForObjective(obj.id);
                return (
                  <div
                    key={obj.id}
                    className="border border-white/5 rounded-2xl bg-white/5 overflow-hidden"
                  >
                    <div className="p-4 border-b border-white/5 bg-white/[0.02]">
                      <h4 className="font-bold text-white text-lg">
                        {obj.title}
                      </h4>
                      {obj.description && (
                        <p className="text-sm text-white/50 mt-1">
                          {obj.description}
                        </p>
                      )}
                    </div>

                    <div className="divide-y divide-white/5">
                      {krs.map((kr) => {
                        const progressPercent =
                          typeof kr.target_value === "number" &&
                          kr.target_value > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  ((kr.current_value || 0) / kr.target_value) *
                                    100,
                                ),
                              )
                            : 0;

                        let ConfidenceIcon = TrendingUp;
                        let confColor = "text-green-400";
                        if (kr.confidence < 40) {
                          ConfidenceIcon = AlertCircle;
                          confColor = "text-red-400";
                        } else if (kr.confidence < 70) {
                          ConfidenceIcon = AlertCircle;
                          confColor = "text-yellow-400";
                        }

                        return (
                          <div
                            key={kr.id}
                            className="p-4 flex items-center gap-6 hover:bg-white/5 transition-colors"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-xs font-bold text-white/30 uppercase">
                                  KR
                                </span>
                                <span className="text-sm font-medium text-white/90">
                                  {kr.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full bg-blue-500 rounded-full"
                                    style={{ width: `${progressPercent}%` }}
                                  />
                                </div>
                                <span className="text-xs text-white/50 font-medium tabular-nums w-12 text-right">
                                  {progressPercent}%
                                </span>
                              </div>
                            </div>

                            <div className="w-32 flex flex-col items-end gap-1">
                              <span className="text-xs text-white/40">
                                Confidence
                              </span>
                              <div
                                className={`flex items-center gap-1.5 text-sm font-bold ${confColor}`}
                              >
                                <ConfidenceIcon size={14} />
                                {kr.confidence}%
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {krs.length === 0 && (
                        <div className="p-4 text-sm text-white/40 italic">
                          No Key Results attached.
                        </div>
                      )}
                      <div className="p-3 bg-white/[0.01]">
                        <button className="text-xs font-medium text-white/50 hover:text-white transition-colors flex items-center gap-1">
                          + Add Key Result
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
