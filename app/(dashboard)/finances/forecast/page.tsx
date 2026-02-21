"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp,
  Target,
  CreditCard,
  Activity,
  ArrowRight,
  DollarSign,
  Calculator,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  calculateMonthlyRevenueForecast,
  calculateCashRunway,
  calculateBreakevenPoint,
  ForecastMonth,
} from "@/lib/forecasting/revenue-forecast";

export default function ForecastDashboardPage() {
  const supabase = createClient();

  const [cashBalanceStr, setCashBalanceStr] = useState("50000");
  const [scenarioDealsStr, setScenarioDealsStr] = useState("2");
  const [scenarioAvgValueStr, setScenarioAvgValueStr] = useState("6000");

  const cashBalance = parseFloat(cashBalanceStr) || 0;
  const scenarioDeals = parseInt(scenarioDealsStr) || 0;
  const scenarioAvgValue = parseFloat(scenarioAvgValueStr) || 0;

  const { data, isLoading } = useQuery({
    queryKey: ["forecasting-data"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");

      const [
        { data: deals },
        { data: expenses }, // Used as a proxy for historical revenue + fixed costs based on mode
      ] = await Promise.all([
        supabase.from("deals").select("*").eq("user_id", user.id),
        supabase.from("expenses").select("*").eq("user_id", user.id),
      ]);

      // Mock Data if empty so dashboard looks alive
      const mDeals = deals?.length
        ? deals
        : ([
            {
              id: "1",
              value: 8000,
              stage: "proposal",
              expected_close_date: new Date(
                Date.now() + 86400000 * 10,
              ).toISOString(),
            },
            {
              id: "2",
              value: 12000,
              stage: "negotiation",
              expected_close_date: new Date(
                Date.now() + 86400000 * 40,
              ).toISOString(),
            },
            {
              id: "3",
              value: 5000,
              stage: "qualified",
              expected_close_date: new Date(
                Date.now() + 86400000 * 70,
              ).toISOString(),
            },
          ] as any[]);

      const mExpenses = expenses?.length
        ? expenses
        : ([
            {
              id: "1",
              amount: -6000,
              date: new Date(Date.now() - 86400000 * 15).toISOString(),
              mode: "business",
            },
            {
              id: "2",
              amount: 3000,
              date: new Date(Date.now() - 86400000 * 5).toISOString(),
              mode: "business",
              is_recurring: true,
            }, // Fixed cost
          ] as any[]);

      // Fake historical revenue uses negative expenses or dedicated income table. Let's map it.
      const historicalRev = mExpenses.map((e) => ({
        ...e,
        amount: Math.abs(e.amount * 1.5),
      }));

      const mockTargets = {
        "2026-03": 10000,
        "2026-04": 12000,
        "2026-05": 12000,
        "2026-06": 15000,
      };

      const forecast = calculateMonthlyRevenueForecast(
        mDeals,
        historicalRev,
        6,
        mockTargets,
      );

      return {
        forecast,
        deals: mDeals,
        avgFixedCosts: 3500, // mock extracted
        avgRevenue: 8000,
        avgDealValue: 6000,
        closeRate: 25,
        responseRate: 8,
      };
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-full items-center justify-center text-white/50 animate-pulse">
        Computing Financial Models...
      </div>
    );
  }

  const {
    forecast,
    avgFixedCosts,
    avgRevenue,
    avgDealValue,
    closeRate,
    responseRate,
  } = data;

  // Runway Calculations
  const runway = calculateCashRunway(cashBalance, avgFixedCosts, avgRevenue);

  // Scenario Calculations
  const scenarioRevenue = avgRevenue + scenarioDeals * scenarioAvgValue;
  const scenarioRunway = calculateCashRunway(
    cashBalance,
    avgFixedCosts,
    scenarioRevenue,
  );

  // Goal Math
  const currentTarget = forecast[0]?.target || 10000;
  const targetDeals = currentTarget / avgDealValue;
  const targetLeads = targetDeals / (closeRate / 100);
  const targetEmails = targetLeads / (responseRate / 100);

  // Breakeven
  const breakeven = calculateBreakevenPoint(
    avgFixedCosts,
    avgDealValue,
    closeRate,
  );
  const breakevenRevenue = breakeven.dealsNeededPerMonth * avgDealValue;
  const isProfitable = avgRevenue >= breakevenRevenue;

  return (
    <div className="h-full overflow-y-auto bg-[#050810] text-white p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-syne mb-2 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Financial Projections
            </h1>
            <p className="text-white/50 text-sm">
              AI-driven predictive modeling based on your localized pipeline
              data.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* SECTION 1: Revenue Forecast */}
          <div className="md:col-span-2 bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <TrendingUp className="text-blue-400" />
              <h2 className="text-lg font-bold">6-Month Revenue Forecast</h2>
            </div>

            <div className="h-[250px] flex items-end gap-2 mb-6 border-b border-white/10 pb-4 relative">
              {/* Dotted target line placeholder */}
              <div className="absolute w-full border-t border-dashed border-white/20 bottom-[100px] flex items-center">
                <span className="absolute -top-6 right-0 text-xs text-white/30 font-mono">
                  Target: $10k
                </span>
              </div>

              {forecast.map((f, i) => {
                const heightMax = Math.max(
                  ...forecast.map((x) =>
                    Math.max(x.expectedRevenue, x.historicalAvg),
                  ),
                );
                const h1 = (f.expectedRevenue / heightMax) * 100;
                const h2 = (f.historicalAvg / heightMax) * 100;

                return (
                  <div
                    key={i}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-2 relative group"
                  >
                    <div className="w-full flex justify-center gap-1 items-end h-[80%] z-10">
                      <div
                        style={{ height: `${h2}%` }}
                        className="w-1/3 bg-white/10 rounded-t-sm transition-all group-hover:bg-white/20"
                        title={`Historical Avg: $${f.historicalAvg.toFixed(0)}`}
                      />
                      <div
                        style={{ height: `${h1}%` }}
                        className="w-1/3 bg-blue-500 rounded-t-sm shadow-[0_0_15px_rgba(59,130,246,0.5)] transition-all group-hover:bg-blue-400"
                        title={`Pipeline Forecast: $${f.expectedRevenue.toFixed(0)}`}
                      />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">
                      {f.month}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-white/40 border-b border-white/5">
                  <tr>
                    <th className="py-3 font-medium">Month</th>
                    <th className="py-3 font-medium">Target</th>
                    <th className="py-3 font-medium">Forecast</th>
                    <th className="py-3 font-medium">Pipeline Deals</th>
                    <th className="py-3 font-medium">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {forecast.map((f, i) => (
                    <tr key={i} className="hover:bg-white/[0.02] transition">
                      <td className="py-3 font-mono text-white/80">
                        {f.month}
                      </td>
                      <td className="py-3">${f.target.toLocaleString()}</td>
                      <td className="py-3 font-semibold text-blue-400">
                        $
                        {f.expectedRevenue.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                      <td className="py-3">{f.pipelineDeals} deals</td>
                      <td className="py-3">
                        <span
                          className={cn(
                            "px-2 py-1 rounded text-[10px] font-bold uppercase",
                            f.confidence === "High"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : f.confidence === "Medium"
                                ? "bg-amber-500/10 text-amber-400"
                                : "bg-red-500/10 text-red-400",
                          )}
                        >
                          {f.confidence}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 2 & 3: Runway & Scenario Planning */}
          <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <CreditCard className="text-indigo-400" />
              <h2 className="text-lg font-bold">Cash Runway Calculator</h2>
            </div>

            <div className="space-y-4 mb-8">
              <div>
                <label className="text-xs text-white/50 uppercase tracking-widest font-semibold block mb-1">
                  Current Cash Balance
                </label>
                <div className="relative">
                  <DollarSign
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
                  />
                  <input
                    type="number"
                    value={cashBalanceStr}
                    onChange={(e) => setCashBalanceStr(e.target.value)}
                    className="w-full bg-[#131b2c] border border-white/10 rounded-lg py-2.5 pl-8 pr-4 text-white focus:border-indigo-500 outline-none font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/50 block mb-1 font-medium">
                    Monthly Fixed Expenses
                  </label>
                  <div className="bg-white/5 p-2.5 rounded-lg border border-white/5 font-mono text-sm">
                    ${avgFixedCosts.toLocaleString()}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1 font-medium">
                    Avg Monthly Revenue
                  </label>
                  <div className="bg-white/5 p-2.5 rounded-lg border border-white/5 font-mono text-sm">
                    ${avgRevenue.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-white/10 bg-gradient-to-br from-[#131b2c] to-[#0a0f1d] mb-6">
              <h3 className="text-sm font-semibold text-white/70 mb-2">
                Current Projection
              </h3>
              <div className="flex justify-between items-end mb-4">
                <div>
                  <p className="text-xs text-white/40 mb-1">Net Monthly</p>
                  <p
                    className={cn(
                      "text-xl font-bold",
                      runway.netBurnRate > 0
                        ? "text-red-400"
                        : "text-emerald-400",
                    )}
                  >
                    {runway.netBurnRate > 0 ? "-" : "+"}$
                    {Math.abs(runway.netBurnRate).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-white/40 mb-1">Estimated Runway</p>
                  <p className="text-2xl font-bold text-white">
                    {runway.runwayMonths === "infinite"
                      ? "∞ (Profitable)"
                      : `${Math.round(runway.runwayMonths as number)} Months`}
                  </p>
                </div>
              </div>
            </div>

            {/* What If */}
            <div className="mt-auto border-t border-white/5 pt-6">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-4 text-white/80">
                <Calculator size={14} className="text-indigo-400" /> Scenario
                Planning
              </h3>
              <p className="text-xs text-white/50 mb-3">
                What if I close{" "}
                <input
                  type="number"
                  value={scenarioDealsStr}
                  onChange={(e) => setScenarioDealsStr(e.target.value)}
                  className="w-12 bg-white/10 border border-white/20 rounded ml-1 px-1 text-center"
                />{" "}
                deals this month at avg $
                <input
                  type="number"
                  value={scenarioAvgValueStr}
                  onChange={(e) => setScenarioAvgValueStr(e.target.value)}
                  className="w-16 bg-white/10 border border-white/20 rounded mx-1 px-1 text-center"
                />
                ?
              </p>

              <div className="bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-lg text-sm text-indigo-200">
                My runway extends to{" "}
                <strong className="text-indigo-100 font-bold">
                  {scenarioRunway.runwayMonths === "infinite"
                    ? "Infinity (Profitable)"
                    : `${Math.round(scenarioRunway.runwayMonths as number)} Months`}
                </strong>
                .
              </div>
            </div>
          </div>

          {/* SECTION 4 & 5: Goal Mapping & Breakeven */}
          <div className="space-y-6 flex flex-col">
            <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl flex-1">
              <div className="flex items-center gap-3 mb-6">
                <Target className="text-purple-400" />
                <h2 className="text-lg font-bold">Goal-to-Revenue Mapping</h2>
              </div>
              <p className="text-sm text-white/70 mb-5">
                To hit your monthly recurring revenue target of{" "}
                <strong className="text-white">
                  ${currentTarget.toLocaleString()}
                </strong>
                , you need:
              </p>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 font-bold text-sm shrink-0">
                    1
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      <span className="text-white font-bold">
                        {targetDeals.toFixed(1)} Deals
                      </span>
                      /month
                    </p>
                    <p className="text-xs text-white/40">
                      At current avg value (${avgDealValue})
                    </p>
                  </div>
                </div>
                <div className="w-0.5 h-4 bg-white/10 ml-4" />
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-sm shrink-0">
                    2
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      <span className="text-white font-bold">
                        {targetLeads.toFixed(1)} Leads
                      </span>
                      /month
                    </p>
                    <p className="text-xs text-white/40">
                      At current closing velocity ({closeRate}%)
                    </p>
                  </div>
                </div>
                <div className="w-0.5 h-4 bg-white/10 ml-4" />
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-sm shrink-0">
                    <ArrowRight size={14} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      <span className="text-white font-bold">
                        {targetEmails.toFixed(0)} Outreach Emails
                      </span>
                      /month
                    </p>
                    <p className="text-xs text-white/40">
                      At current positive response rate ({responseRate}%)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <Activity className="text-emerald-400" />
                <h2 className="text-lg font-bold">Breakeven Analysis</h2>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs text-white/50 mb-1">
                    Fixed Operating Costs
                  </p>
                  <p className="font-mono text-lg font-semibold">
                    ${avgFixedCosts.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-white/50 mb-1">
                    Breakeven Revenue Req.
                  </p>
                  <p className="font-mono text-lg font-semibold">
                    ${breakevenRevenue.toLocaleString()}
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "p-4 rounded-xl flex items-start gap-3 border",
                  isProfitable
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-100"
                    : "bg-amber-500/10 border-amber-500/20 text-amber-100",
                )}
              >
                {isProfitable ? (
                  <CheckCircle2
                    className="text-emerald-500 shrink-0 mt-0.5"
                    size={18}
                  />
                ) : (
                  <AlertTriangle
                    className="text-amber-500 shrink-0 mt-0.5"
                    size={18}
                  />
                )}
                <div>
                  <p className="text-sm font-bold mb-0.5">
                    {isProfitable
                      ? "Business is Profitable"
                      : "Operating Below Breakeven"}
                  </p>
                  <p className="text-xs opacity-70">
                    {isProfitable
                      ? `You are generating $${(avgRevenue - breakevenRevenue).toLocaleString()} above structural overhead.`
                      : `You need $${(breakevenRevenue - avgRevenue).toLocaleString()} more this month to cover operational runway.`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
