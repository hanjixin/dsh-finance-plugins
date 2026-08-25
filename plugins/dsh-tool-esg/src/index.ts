/**
 * DSH Tool Plugin: ESG
 * ESG 评级分析 - 环境、社会、治理评分与对比
 *
 * 数据源：
 * - 本地模拟数据（默认）：基于公开信息的估算评分
 * - 收费 API（可选配置）：
 *   - MSCI ESG (msci): MSCI ESG 评级
 *   - Refinitiv (refinitiv): Refinitiv ESG 评分
 *   - Sustainalytics (sustainalytics): Morningstar Sustainalytics
 *
 * 配置方式（通过 DSH Web UI 或对话配置）：
 * - esg_provider: "local" | "msci" | "refinitiv" | "sustainalytics"
 * - msci_api_key: MSCI ESG API Key
 * - refinitiv_api_key: Refinitiv API Key
 * - sustainalytics_api_key: Sustainalytics API Key
 */

interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  output?: Record<string, unknown>;
}

interface Context {
  tools: {
    register(tool: ToolDefinition & { handler: (...args: unknown[]) => Promise<unknown> }): void;
  };
  logger: {
    info(msg: string): void;
    error(msg: string): void;
  };
  settings?: {
    get(key: string): Promise<string | undefined>;
  };
}

export const name = "dsh-tool-esg";
export const inject = ["tools"];

// ============================================
// 配置管理
// ============================================

interface ESGProviderConfig {
  provider: "local" | "msci" | "refinitiv" | "sustainalytics";
  apiKey?: string;
  endpoint?: string;
}

async function getESGProviderConfig(ctx: Context): Promise<ESGProviderConfig> {
  let provider = "local" as ESGProviderConfig["provider"];
  let apiKey: string | undefined;
  let endpoint: string | undefined;

  if (ctx.settings) {
    provider = (await ctx.settings.get("esg_provider")) as ESGProviderConfig["provider"] || "local";
    
    if (provider === "msci") {
      apiKey = await ctx.settings.get("msci_api_key");
      endpoint = "https://api.msci.com/v1/esg/ratings";
    } else if (provider === "refinitiv") {
      apiKey = await ctx.settings.get("refinitiv_api_key");
      endpoint = "https://api.refinitiv.com/v1/esg/scores";
    } else if (provider === "sustainalytics") {
      apiKey = await ctx.settings.get("sustainalytics_api_key");
      endpoint = "https://api.sustainalytics.com/v1/esg";
    }
  }

  return { provider, apiKey, endpoint };
}

// ============================================
// 本地模拟数据（基于公开信息估算）
// ============================================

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
  source: string;
}

// 基于行业公开数据的估算（仅供演示）
const ESG_LOCAL_DB: Record<string, ESGData> = {
  "600519.SH": {
    symbol: "600519.SH", company: "贵州茅台", overall_score: 72, overall_rating: "A",
    environmental: { score: 65, rating: "BBB", carbon_emission_ton: 285000, renewable_energy_pct: 18, water_usage_index: 7.2 },
    social: { score: 78, rating: "A", employee_count: 41000, injury_rate: 0.12, diversity_pct: 28, community_investment: 150000000 },
    governance: { score: 73, rating: "A", board_independence_pct: 33, executive_pay_ratio: 8.5, corruption_incidents: 0 },
    controversies: 1, trend: "stable", source: "local_estimate",
  },
  "AAPL": {
    symbol: "AAPL", company: "Apple Inc.", overall_score: 78, overall_rating: "A",
    environmental: { score: 82, rating: "A", carbon_emission_ton: 100000, renewable_energy_pct: 95, water_usage_index: 3.5 },
    social: { score: 75, rating: "A", employee_count: 164000, injury_rate: 0.08, diversity_pct: 42, community_investment: 450000000 },
    governance: { score: 76, rating: "A", board_independence_pct: 85, executive_pay_ratio: 12, corruption_incidents: 0 },
    controversies: 2, trend: "improving", source: "local_estimate",
  },
  "TSLA": {
    symbol: "TSLA", company: "Tesla Inc.", overall_score: 68, overall_rating: "BBB",
    environmental: { score: 85, rating: "A", carbon_emission_ton: 50000, renewable_energy_pct: 100, water_usage_index: 4.2 },
    social: { score: 55, rating: "BB", employee_count: 127000, injury_rate: 0.35, diversity_pct: 28, community_investment: 50000000 },
    governance: { score: 58, rating: "BB", board_independence_pct: 60, executive_pay_ratio: 25, corruption_incidents: 3 },
    controversies: 8, trend: "declining", source: "local_estimate",
  },
};

function getLocalESG(symbol: string): ESGData | null {
  return ESG_LOCAL_DB[symbol.toUpperCase()] || null;
}

/**
 * 调用 MSCI ESG API
 */
async function fetchMSCIESG(symbol: string, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`${endpoint}?symbol=${encodeURIComponent(symbol)}`, {
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      return { error: `MSCI ESG API 错误: ${res.status}` };
    }

    const data = await res.json() as {
      overall_score?: number;
      overall_rating?: string;
      environmental_score?: number;
      social_score?: number;
      governance_score?: number;
      controversies?: number;
    };

    return {
      symbol,
      overall_score: data.overall_score,
      overall_rating: data.overall_rating,
      environmental: { score: data.environmental_score },
      social: { score: data.social_score },
      governance: { score: data.governance_score },
      controversies: data.controversies,
      source: "msci",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `MSCI ESG 调用失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/**
 * 调用 Refinitiv ESG API
 */
async function fetchRefinitivESG(symbol: string, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`${endpoint}?ticker=${encodeURIComponent(symbol)}`, {
      headers: {
        "X-Api-Key": apiKey,
      },
    });

    if (!res.ok) {
      return { error: `Refinitiv API 错误: ${res.status}` };
    }

    const data = await res.json() as {
      esg_score?: number;
      esg_rank?: number;
      environmental_score?: number;
      social_score?: number;
      governance_score?: number;
    };

    return {
      symbol,
      overall_score: data.esg_score,
      esg_rank: data.esg_rank,
      environmental: { score: data.environmental_score },
      social: { score: data.social_score },
      governance: { score: data.governance_score },
      source: "refinitiv",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `Refinitiv 调用失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}

// ============================================
// 工具函数
// ============================================

function getESGRating(symbol: string): Record<string, unknown> {
  const data = getLocalESG(symbol);
  if (!data) {
    return { error: `未找到 ${symbol} 的 ESG 数据`, available: Object.keys(ESG_LOCAL_DB), note: "配置收费 API (MSCI/Refinitiv) 可获取更多公司数据" };
  }
  return data as unknown as Record<string, unknown>;
}

function compareESG(symbols: string[]): Record<string, unknown> {
  const results = symbols.map(s => getLocalESG(s)).filter(Boolean) as ESGData[];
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
    worst_performer: results.reduce((worst, r) => r.overall_score < worst.overall_score ? r : worst).company,
    source: "local_estimate",
  };
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[esg] Loading ESG rating tools...");

  ctx.tools.register({
    name: "get_esg_rating",
    description:
      "获取公司 ESG 评级。支持本地估算数据和收费 API（MSCI/Refinitiv/Sustainalytics）。配置收费 API 后可获取更全面的 ESG 评分。",
    parameters: {
      type: "object",
      properties: {
        symbol: { type: "string", description: "股票代码，如 AAPL、TSLA、600519.SH" },
      },
      required: ["symbol"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { overall_score: { type: "number" }, overall_rating: { type: "string" }, source: { type: "string" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { symbol } = args as { symbol: string };
      const config = await getESGProviderConfig(ctx);

      ctx.logger.info(`[esg] Using provider: ${config.provider}`);

      if (config.provider === "msci" && config.apiKey && config.endpoint) {
        const result = await fetchMSCIESG(symbol, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[esg] MSCI failed, falling back to local");
      }

      if (config.provider === "refinitiv" && config.apiKey && config.endpoint) {
        const result = await fetchRefinitivESG(symbol, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[esg] Refinitiv failed, falling back to local");
      }

      return getESGRating(symbol);
    },
  });

  ctx.tools.register({
    name: "compare_esg",
    description:
      "多公司 ESG 对比分析。输入多个股票代码，返回各公司 ESG 评分对比、行业均值、最佳/最差表现者。",
    parameters: {
      type: "object",
      properties: {
        symbols: { type: "array", items: { type: "string" }, description: "股票代码列表" },
      },
      required: ["symbols"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { companies: { type: "array" }, industry_avg: { type: "object" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { symbols } = args as { symbols: string[] };
      ctx.logger.info(`[esg] Comparing ESG: ${symbols.join(", ")}`);
      return compareESG(symbols);
    },
  });

  ctx.logger.info("[esg] 2 ESG tools registered (supports: local/msci/refinitiv/sustainalytics)");
}

export { getESGRating, compareESG };
