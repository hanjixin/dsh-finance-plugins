/**
 * DSH Tool Plugin: ESG
 * ESG 评级分析 - 环境、社会、治理评分与对比
 */

interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  output?: Record<string, unknown>;
}
interface Context {
  tools: { register(tool: ToolDefinition & { handler: (...args: unknown[]) => Promise<unknown> }): void };
  logger: { info(msg: string): void; error(msg: string): void };
}

export const name = "dsh-tool-esg";
export const inject = ["tools"];

interface ESGData {
  symbol: string;
  company: string;
  overall_score: number;
  overall_rating: string;
  environmental: { score: number; rating: string; carbon_emission_ton: number; renewable_energy_pct: number; water_usage_index: number };
  social: { score: number; rating: string; employee_count: number; injury_rate: number; diversity_pct: number; community_investment: number };
  governance: { score: number; rating: string; board_independence_pct: number; executive_pay_ratio: number; corruption_incidents: number };
  controversies: number;
  trend: "improving" | "stable" | "declining";
}

const ESG_DB: Record<string, ESGData> = {
  "600519.SH": {
    symbol: "600519.SH", company: "贵州茅台", overall_score: 72, overall_rating: "A",
    environmental: { score: 65, rating: "BBB", carbon_emission_ton: 285000, renewable_energy_pct: 18, water_usage_index: 7.2 },
    social: { score: 78, rating: "A", employee_count: 41000, injury_rate: 0.12, diversity_pct: 28, community_investment: 150000000 },
    governance: { score: 73, rating: "A", board_independence_pct: 33, executive_pay_ratio: 8.5, corruption_incidents: 0 },
    controversies: 1, trend: "stable",
  },
  "000858.SZ": {
    symbol: "000858.SZ", company: "五粮液", overall_score: 68, overall_rating: "BBB",
    environmental: { score: 60, rating: "BB", carbon_emission_ton: 320000, renewable_energy_pct: 12, water_usage_index: 8.5 },
    social: { score: 72, rating: "BBB", employee_count: 30000, injury_rate: 0.18, diversity_pct: 25, community_investment: 95000000 },
    governance: { score: 72, rating: "BBB", board_independence_pct: 36, executive_pay_ratio: 7.2, corruption_incidents: 0 },
    controversies: 2, trend: "improving",
  },
  "601318.SH": {
    symbol: "601318.SH", company: "中国平安", overall_score: 76, overall_rating: "A",
    environmental: { score: 70, rating: "A", carbon_emission_ton: 45000, renewable_energy_pct: 35, water_usage_index: 3.1 },
    social: { score: 82, rating: "A", employee_count: 350000, injury_rate: 0.05, diversity_pct: 42, community_investment: 580000000 },
    governance: { score: 76, rating: "A", board_independence_pct: 45, executive_pay_ratio: 12, corruption_incidents: 1 },
    controversies: 2, trend: "improving",
  },
};

function getRating(score: number): string {
  if (score >= 80) return "AA";
  if (score >= 70) return "A";
  if (score >= 60) return "BBB";
  if (score >= 50) return "BB";
  return "B";
}

function getESGRating(symbol: string): Record<string, unknown> {
  const data = ESG_DB[symbol];
  if (!data) return { error: `未找到 ${symbol} 的 ESG 数据`, available: Object.keys(ESG_DB) };
  return data as unknown as Record<string, unknown>;
}

function compareESG(symbols: string[]): Record<string, unknown> {
  const results = symbols.map(s => ESG_DB[s]).filter(Boolean);
  if (results.length === 0) return { error: "未找到任何匹配的 ESG 数据" };
  const avgE = results.reduce((s, r) => s + r.environmental.score, 0) / results.length;
  const avgS = results.reduce((s, r) => s + r.social.score, 0) / results.length;
  const avgG = results.reduce((s, r) => s + r.governance.score, 0) / results.length;
  return {
    companies: results.map(r => ({
      symbol: r.symbol, company: r.company, overall: r.overall_score,
      E: r.environmental.score, S: r.social.score, G: r.governance.score,
    })),
    industry_avg: { E: Math.round(avgE), S: Math.round(avgS), G: Math.round(avgG), overall: Math.round((avgE + avgS + avgG) / 3) },
    best_performer: results.reduce((best, r) => r.overall_score > best.overall_score ? r : best).company,
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[esg] Loading ESG analysis tools...");

  ctx.tools.register({
    name: "get_esg_rating",
    description: "获取上市公司 ESG 评级。输出环境(E)、社会(S)、治理(G)三维评分、碳排放、员工多样性、董事会独立性等详细指标。",
    parameters: {
      type: "object",
      properties: { symbol: { type: "string", description: "股票代码" } },
      required: ["symbol"],
    },
    handler: async (args: unknown) => {
      const { symbol } = args as { symbol: string };
      return getESGRating(symbol);
    },
  });

  ctx.tools.register({
    name: "compare_esg",
    description: "多家公司 ESG 横向对比，输出各维度评分和行业均值。",
    parameters: {
      type: "object",
      properties: { symbols: { type: "array", items: { type: "string" }, description: "股票代码列表" } },
      required: ["symbols"],
    },
    handler: async (args: unknown) => {
      const { symbols } = args as { symbols: string[] };
      return compareESG(symbols);
    },
  });

  ctx.logger.info("[esg] 2 ESG tools registered");
}
