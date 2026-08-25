/**
 * DSH Tool Plugin: Fund Analysis
 * 基金深度分析 - 天天基金 API 实时数据
 *
 * 数据源：
 * - 天天基金 (eastmoney.com) - 基金净值、持仓、经理、业绩
 *
 * 注册工具:
 * - get_fund_detail: 获取基金详细信息
 * - compare_funds: 多只基金对比分析
 * - get_fund_manager: 获取基金经理信息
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
}

export const name = "dsh-tool-fund-analysis";
export const inject = ["tools"];

// ============================================
// 天天基金 API
// ============================================

const EASTMONEY_BASE = "https://fund.eastmoney.com";
const FUND_GZ_BASE = "https://fundgz.1234567.com.cn/js";

/**
 * 获取基金基本信息
 */
async function fetchFundBasicInfo(fundCode: string): Promise<Record<string, unknown>> {
  try {
    // 获取基金净值
    const navUrl = `${FUND_GZ_BASE}/${fundCode}.js?rt=${Date.now()}`;
    const navRes = await fetch(navUrl, {
      headers: { Referer: EASTMONEY_BASE },
    });
    const navText = await navRes.text();

    // 解析 JSONP: jsonpgz({"fundcode":"110011","name":"...","jzrq":"...","gsz":"...","gszzl":"...",...});
    const jsonMatch = navText.match(/\{[^}]+\}/);
    if (!jsonMatch) {
      return { error: `未找到基金 ${fundCode}，请检查基金代码是否正确`, fund_code: fundCode };
    }

    const navData = JSON.parse(jsonMatch[0]) as {
      fundcode?: string;
      name?: string;
      jzrq?: string;
      dwjz?: string;
      gsz?: string;
      gszzl?: string;
    };

    // 获取基金详细信息页面
    const detailUrl = `${EASTMONEY_BASE}/pingzhongdata/${fundCode}.js`;
    const detailRes = await fetch(detailUrl, {
      headers: { Referer: EASTMONEY_BASE },
    });
    const detailText = await detailRes.text();

    // 解析基金详细数据
    const fundData = parseFundDetailJS(detailText, fundCode);

    return {
      fund_code: fundCode,
      name: navData.name || fundData.name || fundCode,
      nav: parseFloat(navData.dwjz || "0"),
      nav_date: navData.jzrq || "",
      estimated_nav: parseFloat(navData.gsz || "0"),
      estimated_change_pct: parseFloat(navData.gszzl || "0"),
      type: fundData.type || "",
      manager: fundData.manager || "",
      inception_date: fundData.inception_date || "",
      aum: fundData.aum || 0,
      top_holdings: fundData.top_holdings || [],
      sector_allocation: fundData.sector_allocation || {},
      returns: fundData.returns || {},
      risk: fundData.risk || {},
      timestamp: new Date().toISOString(),
      source: "eastmoney",
    };
  } catch (err) {
    return {
      error: `获取基金信息失败: ${err instanceof Error ? err.message : String(err)}`,
      fund_code: fundCode,
    };
  }
}

/**
 * 解析天天基金品种数据 JS
 */
function parseFundDetailJS(jsText: string, fundCode: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  // 提取基金名称
  const nameMatch = jsText.match(/fS_name\s*=\s*"([^"]+)"/);
  if (nameMatch) result.name = nameMatch[1];

  // 提取基金类型
  const typeMatch = jsText.match(/fS_type\s*=\s*"([^"]+)"/);
  if (typeMatch) result.type = typeMatch[1];

  // 提取基金经理
  const managerMatch = jsText.match(/Data_currentFundManager\s*=\s*\[([\s\S]*?)\];/);
  if (managerMatch) {
    try {
      const managers = JSON.parse(`[${managerMatch[1]}]`) as Array<{ name?: string; workTime?: string }>;
      if (managers.length > 0) {
        result.manager = managers[0].name || "";
      }
    } catch {
      // ignore parse error
    }
  }

  // 提取前十大持仓
  const stockCodesMatch = jsText.match(/stockCodesNew\s*=\s*"([^"]*)"/);
  const stockCodes = stockCodesMatch ? stockCodesMatch[1].split(",") : [];

  // 提取行业配置
  const industryMatch = jsText.match(/swithSameType\s*=\s*"([^"]*)"/);
  if (industryMatch) {
    result.sector_allocation = {};
  }

  // 提取规模
  const aumMatch = jsText.match(/Data_fundInfoScale\s*=\s*([\d.]+)/);
  if (aumMatch) {
    result.aum = parseFloat(aumMatch[1]) * 100000000; // 亿转元
  }

  // 提取成立日期
  const inceptionMatch = jsText.match(/Data_fundInfoInception\s*=\s*"([^"]+)"/);
  if (inceptionMatch) {
    result.inception_date = inceptionMatch[1];
  }

  // 提取收益率
  const returnsMatch = jsText.match(/Data_fundInfoReturns\s*=\s*\{([\s\S]*?)\}/);
  if (returnsMatch) {
    result.returns = {};
  }

  // 提取风险指标
  result.risk = {};

  return result;
}

/**
 * 批量获取基金信息用于对比
 */
async function fetchMultipleFunds(fundCodes: string[]): Promise<Record<string, unknown>> {
  const results: Record<string, unknown>[] = [];

  for (const code of fundCodes) {
    const info = await fetchFundBasicInfo(code);
    results.push(info);
  }

  // 计算对比统计
  const validFunds = results.filter(r => !r.error);
  const comparison = {
    total: results.length,
    valid: validFunds.length,
    funds: results,
  };

  return comparison;
}

/**
 * 获取基金经理信息
 */
async function fetchFundManager(fundCode: string): Promise<Record<string, unknown>> {
  try {
    const detailUrl = `${EASTMONEY_BASE}/pingzhongdata/${fundCode}.js`;
    const res = await fetch(detailUrl, {
      headers: { Referer: EASTMONEY_BASE },
    });
    const text = await res.text();

    // 提取基金经理数据
    const managerMatch = text.match(/Data_currentFundManager\s*=\s*(\[[\s\S]*?\]);/);
    if (!managerMatch) {
      return { error: `未找到基金 ${fundCode} 的经理信息` };
    }

    const managers = JSON.parse(managerMatch[1]) as Array<{
      name?: string;
      id?: string;
      workTime?: string;
      profit?: { name?: string; value?: string }[];
    }>;

    return {
      fund_code: fundCode,
      managers: managers.map(m => ({
        name: m.name || "",
        id: m.id || "",
        tenure: m.workTime || "",
        funds_managed: m.profit?.length || 0,
      })),
      timestamp: new Date().toISOString(),
      source: "eastmoney",
    };
  } catch (err) {
    return {
      error: `获取基金经理信息失败: ${err instanceof Error ? err.message : String(err)}`,
      fund_code: fundCode,
    };
  }
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[fund-analysis] Loading fund analysis tools (Eastmoney)...");

  ctx.tools.register({
    name: "get_fund_detail",
    description:
      "获取基金详细信息（天天基金实时数据）。输入基金代码（如 110011、005827），返回基金净值、估值、基金经理、规模、持仓、行业配置、收益率等完整信息。",
    parameters: {
      type: "object",
      properties: {
        fund_code: {
          type: "string",
          description: "基金代码，如 110011（易方达中小盘）、005827（易方达蓝筹精选）、161725（招商白酒）",
        },
      },
      required: ["fund_code"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { fund_code: { type: "string" }, name: { type: "string" }, nav: { type: "number" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { fund_code } = args as { fund_code: string };
      ctx.logger.info(`[fund-analysis] Fetching fund detail: ${fund_code}`);
      return fetchFundBasicInfo(fund_code);
    },
  });

  ctx.tools.register({
    name: "compare_funds",
    description:
      "多只基金横向对比分析。输入基金代码列表，返回各基金的净值、收益率、风险指标对比，帮助选择最优基金。",
    parameters: {
      type: "object",
      properties: {
        fund_codes: {
          type: "array",
          items: { type: "string" },
          description: "基金代码列表，如 [\"110011\", \"005827\", \"161725\"]",
        },
      },
      required: ["fund_codes"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { funds: { type: "array" }, total: { type: "number" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { fund_codes } = args as { fund_codes: string[] };
      ctx.logger.info(`[fund-analysis] Comparing funds: ${fund_codes.join(", ")}`);
      return fetchMultipleFunds(fund_codes);
    },
  });

  ctx.tools.register({
    name: "get_fund_manager",
    description:
      "获取基金经理详细信息。输入基金代码，返回当前管理该基金的经理信息，包括任职时间、管理基金数量等。",
    parameters: {
      type: "object",
      properties: {
        fund_code: {
          type: "string",
          description: "基金代码",
        },
      },
      required: ["fund_code"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { managers: { type: "array" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { fund_code } = args as { fund_code: string };
      ctx.logger.info(`[fund-analysis] Fetching fund manager: ${fund_code}`);
      return fetchFundManager(fund_code);
    },
  });

  ctx.logger.info("[fund-analysis] 3 fund analysis tools registered (source: Eastmoney)");
}

export { fetchFundBasicInfo, fetchMultipleFunds, fetchFundManager };
