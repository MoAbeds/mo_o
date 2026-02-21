import { Deal, Expense, DealProbabilityConfig } from "@/types/database";

export interface ForecastMonth {
  month: string;
  target: number;
  expectedRevenue: number;
  historicalAvg: number;
  pipelineDeals: number;
  confidence: "High" | "Medium" | "Low";
}

export interface RunwayData {
  netBurnRate: number;
  runwayMonths: number | "infinite";
}

export interface BreakevenData {
  dealsNeededPerMonth: number;
  leadsNeededPerMonth: number;
}

export function calculatePipelineForecast(
  deals: Deal[],
  config: DealProbabilityConfig[],
): number {
  return deals.reduce((sum, deal) => {
    const stageConfig = config.find((c) => c.stage === deal.stage);
    const probability = stageConfig ? stageConfig.close_probability : 0;
    return sum + deal.value * (probability / 100);
  }, 0);
}

export function calculateMonthlyRevenueForecast(
  deals: Deal[],
  historicalRevenue: Expense[], // Represents historical incoming revenue records
  monthsToForecast: number = 6,
  targets: Record<string, number> = {},
): ForecastMonth[] {
  const forecast: ForecastMonth[] = [];
  const now = new Date();

  // Calculate historical avg (last 3 months)
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const recentRevenue = historicalRevenue.filter(
    (r) => new Date(r.date) >= threeMonthsAgo,
  );
  const totalRecentRevenue = recentRevenue.reduce(
    (sum, r) => sum + r.amount,
    0,
  );
  const historicalAvg = totalRecentRevenue / 3;

  for (let i = 0; i < monthsToForecast; i++) {
    const targetDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const monthKey = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, "0")}`;

    // Find deals expected to close this month
    const monthDeals = deals.filter((d) => {
      if (!d.expected_close_date) return false;
      const closeDate = new Date(d.expected_close_date);
      return (
        closeDate.getMonth() === targetDate.getMonth() &&
        closeDate.getFullYear() === targetDate.getFullYear()
      );
    });

    const pipelineValue = monthDeals.reduce((sum, d) => sum + d.value, 0);

    // Blend: 70% pipeline-based + 30% historical trend
    const expectedRevenue = pipelineValue * 0.7 + historicalAvg * 0.3;

    let confidence: "High" | "Medium" | "Low" = "Low";
    if (monthDeals.length >= 5 || pipelineValue > historicalAvg)
      confidence = "High";
    else if (monthDeals.length >= 2) confidence = "Medium";

    forecast.push({
      month: monthKey,
      target: targets[monthKey] || 0,
      expectedRevenue: expectedRevenue,
      historicalAvg: historicalAvg,
      pipelineDeals: monthDeals.length,
      confidence: confidence,
    });
  }

  return forecast;
}

export function calculateCashRunway(
  currentBalance: number,
  monthlyExpenses: number,
  monthlyRevenue: number,
): RunwayData {
  const netBurnRate = monthlyExpenses - monthlyRevenue;

  if (netBurnRate <= 0) {
    return { netBurnRate, runwayMonths: "infinite" };
  }

  return {
    netBurnRate,
    runwayMonths: currentBalance / netBurnRate,
  };
}

export function calculateBreakevenPoint(
  fixedCosts: number,
  avgDealValue: number,
  avgCloseRate: number, // 0-100
): BreakevenData {
  if (avgDealValue <= 0 || avgCloseRate <= 0)
    return { dealsNeededPerMonth: 0, leadsNeededPerMonth: 0 };

  const dealsNeededPerMonth = fixedCosts / avgDealValue;
  const leadsNeededPerMonth = dealsNeededPerMonth / (avgCloseRate / 100);

  return {
    dealsNeededPerMonth,
    leadsNeededPerMonth,
  };
}
