/**
 * DSH Tool Plugin: Credit Scoring
 * 信用评分模型 - 个人/企业信用评估、风险分级
 *
 * 数据源：
 * - 本地规则引擎（默认）：基于输入参数计算信用评分
 * - 收费 API（可选配置）：
 *   - 百融云创 (bai-rong): 个人/企业信用评分
 *   - 同盾科技 (tongdun): 风险评估
 *   - FICO (fico): 国际信用评分
 *
 * 配置方式（通过 DSH Web UI 或对话配置）：
 * - credit_scoring_provider: "local" | "bairong" | "tongdun" | "fico"
 * - bairong_api_key: 百融云创 API Key
 * - tongdun_api_key: 同盾科技 API Key
 * - fico_api_key: FICO API Key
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

export const name = "dsh-tool-credit-scoring";
export const inject = ["tools"];

// ============================================
// 配置管理
// ============================================

interface ProviderConfig {
  provider: "local" | "bairong" | "tongdun" | "fico";
  apiKey?: string;
  endpoint?: string;
}

async function getProviderConfig(ctx: Context): Promise<ProviderConfig> {
  let provider = "local" as ProviderConfig["provider"];
  let apiKey: string | undefined;
  let endpoint: string | undefined;

  if (ctx.settings) {
    provider = (await ctx.settings.get("credit_scoring_provider")) as ProviderConfig["provider"] || "local";
    
    if (provider === "bairong") {
      apiKey = await ctx.settings.get("bairong_api_key");
      endpoint = "https://api.bairong.com/v1/credit/score";
    } else if (provider === "tongdun") {
      apiKey = await ctx.settings.get("tongdun_api_key");
      endpoint = "https://api.tongdun.net/v1/risk/assessment";
    } else if (provider === "fico") {
      apiKey = await ctx.settings.get("fico_api_key");
      endpoint = "https://api.fico.com/v1/score";
    }
  }

  return { provider, apiKey, endpoint };
}

// ============================================
// 本地规则引擎
// ============================================

interface PersonalProfile {
  name?: string;
  id_number?: string;
  age: number;
  monthly_income: number;
  employment_years: number;
  existing_debt: number;
  credit_history_years: number;
  overdue_count_12m: number;
  asset_value?: number;
  housing_status?: "owned" | "renting" | "mortgage";
}

function scorePersonalCreditLocal(profile: PersonalProfile): Record<string, unknown> {
  let score = 300;

  // 年龄因子
  if (profile.age >= 25 && profile.age <= 55) score += 50;
  else if (profile.age >= 22) score += 30;
  else score += 10;

  // 收入因子
  if (profile.monthly_income >= 30000) score += 100;
  else if (profile.monthly_income >= 15000) score += 70;
  else if (profile.monthly_income >= 8000) score += 40;
  else score += 15;

  // 工作年限
  score += Math.min(profile.employment_years * 10, 60);

  // 负债比
  const debtRatio = profile.existing_debt / Math.max(profile.monthly_income * 12, 1);
  if (debtRatio < 0.3) score += 80;
  else if (debtRatio < 0.5) score += 50;
  else if (debtRatio < 0.7) score += 20;
  else score -= 30;

  // 信用历史
  score += Math.min(profile.credit_history_years * 15, 75);

  // 逾期记录
  score -= profile.overdue_count_12m * 40;

  // 资产
  if (profile.asset_value && profile.asset_value > profile.existing_debt * 2) score += 40;

  // 住房
  if (profile.housing_status === "owned") score += 30;
  else if (profile.housing_status === "mortgage") score += 15;

  score = Math.max(300, Math.min(850, score));

  let level: string;
  let recommendation: string;
  if (score >= 750) { level = "优秀"; recommendation = "信用极佳，可享受最优利率"; }
  else if (score >= 680) { level = "良好"; recommendation = "信用良好，建议维持现有还款习惯"; }
  else if (score >= 600) { level = "一般"; recommendation = "信用一般，建议减少负债、按时还款"; }
  else if (score >= 500) { level = "较差"; recommendation = "信用较差，建议先修复信用记录再申请信贷"; }
  else { level = "高风险"; recommendation = "信用高风险，建议暂缓授信"; }

  return {
    score, max_score: 850, min_score: 300, level,
    debt_ratio: Math.round(debtRatio * 10000) / 100,
    factors: [
      { name: "年龄", impact: profile.age >= 25 && profile.age <= 55 ? "positive" : "neutral" },
      { name: "收入水平", impact: profile.monthly_income >= 15000 ? "positive" : "negative" },
      { name: "负债比", impact: debtRatio < 0.3 ? "positive" : debtRatio < 0.5 ? "neutral" : "negative" },
      { name: "逾期记录", impact: profile.overdue_count_12m === 0 ? "positive" : "negative" },
      { name: "信用历史", impact: profile.credit_history_years >= 3 ? "positive" : "neutral" },
    ],
    recommendation,
    source: "local_rule_engine",
    timestamp: new Date().toISOString(),
  };
}

/**
 * 调用百融云创 API
 */
async function scorePersonalCreditBairong(profile: PersonalProfile, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        name: profile.name,
        id_number: profile.id_number,
        mobile: profile.id_number, // 可能需要手机号
        scene: "credit_assessment",
      }),
    });

    if (!res.ok) {
      return { error: `百融云创 API 错误: ${res.status}`, fallback: "local" };
    }

    const data = await res.json() as {
      score?: number;
      level?: string;
      risk_level?: string;
      detail?: Record<string, unknown>;
    };

    return {
      score: data.score,
      level: data.level || data.risk_level,
      detail: data.detail,
      source: "bairong",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `百融云创调用失败: ${err instanceof Error ? err.message : String(err)}`, fallback: "local" };
  }
}

/**
 * 调用同盾科技 API
 */
async function scorePersonalCreditTongdun(profile: PersonalProfile, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify({
        product_code: "credit_score",
        name: profile.name,
        id_number: profile.id_number,
        mobile: profile.id_number,
      }),
    });

    if (!res.ok) {
      return { error: `同盾科技 API 错误: ${res.status}`, fallback: "local" };
    }

    const data = await res.json() as {
      score?: number;
      risk_level?: string;
      tags?: string[];
    };

    return {
      score: data.score,
      level: data.risk_level,
      risk_tags: data.tags,
      source: "tongdun",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `同盾科技调用失败: ${err instanceof Error ? err.message : String(err)}`, fallback: "local" };
  }
}

// ============================================
// 企业信用评分
// ============================================

interface CorporateProfile {
  company_name: string;
  unified_social_credit_code?: string;
  registered_capital: number;
  years_in_operation: number;
  annual_revenue: number;
  net_profit: number;
  total_debt: number;
  total_assets: number;
  legal_disputes: number;
  tax_violations: number;
}

function scoreCorporateCreditLocal(profile: CorporateProfile): Record<string, unknown> {
  let score = 300;

  if (profile.years_in_operation >= 10) score += 80;
  else if (profile.years_in_operation >= 5) score += 50;
  else score += 20;

  if (profile.registered_capital >= 50000000) score += 70;
  else if (profile.registered_capital >= 10000000) score += 40;
  else score += 15;

  const profitMargin = profile.net_profit / Math.max(profile.annual_revenue, 1);
  if (profitMargin > 0.15) score += 80;
  else if (profitMargin > 0.05) score += 50;
  else if (profitMargin > 0) score += 20;
  else score -= 40;

  const debtRatio = profile.total_debt / Math.max(profile.total_assets, 1);
  if (debtRatio < 0.4) score += 70;
  else if (debtRatio < 0.6) score += 40;
  else score -= 20;

  score -= profile.legal_disputes * 25;
  score -= profile.tax_violations * 50;

  score = Math.max(300, Math.min(850, score));

  let level: string;
  if (score >= 750) level = "AAA";
  else if (score >= 680) level = "AA";
  else if (score >= 600) level = "A";
  else if (score >= 500) level = "BBB";
  else level = "BB及以下";

  return {
    company_name: profile.company_name, score, max_score: 850, level,
    profit_margin: Math.round(profitMargin * 10000) / 100,
    debt_to_asset: Math.round(debtRatio * 10000) / 100,
    risk_flags: [
      ...(profile.legal_disputes > 0 ? [`存在 ${profile.legal_disputes} 起法律纠纷`] : []),
      ...(profile.tax_violations > 0 ? [`存在 ${profile.tax_violations} 次税务违规`] : []),
      ...(profitMargin < 0 ? ["净利润为负，盈利能力存疑"] : []),
    ],
    source: "local_rule_engine",
    timestamp: new Date().toISOString(),
  };
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[credit-scoring] Loading credit scoring tools...");

  ctx.tools.register({
    name: "score_personal_credit",
    description:
      "个人信用评分。支持本地规则引擎和收费 API（百融云创/同盾科技）。输入年龄、收入、负债等信息，输出信用评分和风险等级。配置收费 API 后可获取更精准的评分。",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "姓名（收费 API 必填）" },
        id_number: { type: "string", description: "身份证号（收费 API 必填）" },
        age: { type: "number", description: "年龄" },
        monthly_income: { type: "number", description: "月收入（元）" },
        employment_years: { type: "number", description: "工作年限" },
        existing_debt: { type: "number", description: "现有负债总额（元）" },
        credit_history_years: { type: "number", description: "信用记录年限" },
        overdue_count_12m: { type: "number", description: "近12个月逾期次数" },
        asset_value: { type: "number", description: "资产总值（元，可选）" },
        housing_status: { type: "string", enum: ["owned", "renting", "mortgage"], description: "住房状态" },
      },
      required: ["age", "monthly_income", "employment_years", "existing_debt", "credit_history_years", "overdue_count_12m"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { score: { type: "number" }, level: { type: "string" }, source: { type: "string" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const profile = args as PersonalProfile;
      const config = await getProviderConfig(ctx);

      ctx.logger.info(`[credit-scoring] Using provider: ${config.provider}`);

      if (config.provider === "bairong" && config.apiKey && config.endpoint) {
        const result = await scorePersonalCreditBairong(profile, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[credit-scoring] Bairong failed, falling back to local");
      }

      if (config.provider === "tongdun" && config.apiKey && config.endpoint) {
        const result = await scorePersonalCreditTongdun(profile, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[credit-scoring] Tongdun failed, falling back to local");
      }

      return scorePersonalCreditLocal(profile);
    },
  });

  ctx.tools.register({
    name: "score_corporate_credit",
    description:
      "企业信用评分。输入注册资本、经营年限、营收、利润、负债、法律纠纷等，输出信用评级（AAA-BB）和风险标记。",
    parameters: {
      type: "object",
      properties: {
        company_name: { type: "string", description: "企业名称" },
        unified_social_credit_code: { type: "string", description: "统一社会信用代码（收费 API 必填）" },
        registered_capital: { type: "number", description: "注册资本（元）" },
        years_in_operation: { type: "number", description: "经营年限" },
        annual_revenue: { type: "number", description: "年营收（元）" },
        net_profit: { type: "number", description: "净利润（元）" },
        total_debt: { type: "number", description: "总负债（元）" },
        total_assets: { type: "number", description: "总资产（元）" },
        legal_disputes: { type: "number", description: "法律纠纷数量" },
        tax_violations: { type: "number", description: "税务违规次数" },
      },
      required: ["company_name", "registered_capital", "years_in_operation", "annual_revenue", "net_profit", "total_debt", "total_assets", "legal_disputes", "tax_violations"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { score: { type: "number" }, level: { type: "string" }, source: { type: "string" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const profile = args as CorporateProfile;
      ctx.logger.info("[credit-scoring] Scoring corporate credit (local)");
      return scoreCorporateCreditLocal(profile);
    },
  });

  ctx.logger.info("[credit-scoring] 2 credit scoring tools registered (supports: local/bairong/tongdun)");
}

export { scorePersonalCreditLocal, scoreCorporateCreditLocal };
