/**
 * DSH Tool Plugin: Forex
 * 外汇汇率查询与换算 - 欧洲央行 (Frankfurter API) 实时汇率
 *
 * 数据源：
 * - 免费：Frankfurter API (api.frankfurter.dev) - 欧洲央行官方汇率
 * - 支持货币：USD, EUR, GBP, JPY, CNY, HKD, AUD, CAD, CHF, SGD, KRW, THB, MYR, NZD, SEK, NOK, DKK, PLN, TRY, ZAR, MXN, BRL, INR 等
 *
 * 注册工具：
 * - get_exchange_rate: 实时汇率查询
 * - convert_currency: 货币换算
 * - get_rate_history: 汇率历史走势
 */

interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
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

export const name = "dsh-tool-forex";
export const inject = ["tools"];

// ============================================
// Frankfurter API (欧洲央行汇率)
// ============================================

const FRANKFURTER_BASE = "https://api.frankfurter.dev/v1";

/**
 * 获取实时汇率
 * API: https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY,EUR,JPY
 */
async function fetchExchangeRate(base: string, symbols: string[]): Promise<Record<string, unknown>> {
  const b = base.toUpperCase();
  const syms = symbols.map(s => s.toUpperCase()).join(",");

  try {
    const url = `${FRANKFURTER_BASE}/latest?base=${encodeURIComponent(b)}&symbols=${encodeURIComponent(syms)}`;
    const res = await fetch(url);

    if (!res.ok) {
      return { error: `汇率 API 返回错误: ${res.status} ${res.statusText}`, base: b };
    }

    const data = await res.json() as {
      base?: string;
      date?: string;
      rates?: Record<string, number>;
    };

    if (!data.rates) {
      return { error: "未获取到汇率数据", base: b };
    }

    return {
      base: data.base || b,
      rates: data.rates,
      date: data.date,
      timestamp: new Date().toISOString(),
      source: "frankfurter_ecb",
    };
  } catch (err) {
    return {
      error: `获取汇率失败: ${err instanceof Error ? err.message : String(err)}`,
      base: b,
    };
  }
}

/**
 * 货币换算
 * API: https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY
 */
async function fetchCurrencyConvert(amount: number, from: string, to: string): Promise<Record<string, unknown>> {
  const f = from.toUpperCase();
  const t = to.toUpperCase();

  try {
    const url = `${FRANKFURTER_BASE}/latest?base=${encodeURIComponent(f)}&symbols=${encodeURIComponent(t)}`;
    const res = await fetch(url);

    if (!res.ok) {
      return { error: `汇率 API 返回错误: ${res.status}`, from: f, to: t };
    }

    const data = await res.json() as {
      base?: string;
      date?: string;
      rates?: Record<string, number>;
    };

    if (!data.rates || !data.rates[t]) {
      return { error: `不支持的货币对: ${f}/${t}` };
    }

    const rate = data.rates[t];
    const converted = Math.round(amount * rate * 100) / 100;

    return {
      from: { currency: f, amount },
      to: { currency: t, amount: converted },
      rate,
      date: data.date,
      timestamp: new Date().toISOString(),
      source: "frankfurter_ecb",
    };
  } catch (err) {
    return {
      error: `货币换算失败: ${err instanceof Error ? err.message : String(err)}`,
      from: f,
      to: t,
    };
  }
}

/**
 * 获取汇率历史走势
 * API: https://api.frankfurter.dev/v1/2024-01-01..2024-01-31?base=USD&symbols=CNY
 */
async function fetchRateHistory(pair: string, days: number): Promise<Record<string, unknown>> {
  const [from, to] = pair.split("/").map(s => s.toUpperCase());

  if (!from || !to) {
    return { error: "货币对格式错误，应为 USD/CNY 格式" };
  }

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  const startStr = start.toISOString().split("T")[0];
  const endStr = end.toISOString().split("T")[0];

  try {
    const url = `${FRANKFURTER_BASE}/${startStr}..${endStr}?base=${encodeURIComponent(from)}&symbols=${encodeURIComponent(to)}`;
    const res = await fetch(url);

    if (!res.ok) {
      return { error: `汇率 API 返回错误: ${res.status}`, pair };
    }

    const data = await res.json() as {
      base?: string;
      rates?: Record<string, Record<string, number>>;
    };

    if (!data.rates) {
      return { error: "未获取到历史汇率数据" };
    }

    const history: Array<{ date: string; rate: number }> = [];
    for (const [date, rates] of Object.entries(data.rates)) {
      if (rates[to] !== undefined) {
        history.push({ date, rate: rates[to] });
      }
    }

    history.sort((a, b) => a.date.localeCompare(b.date));

    if (history.length === 0) {
      return { error: `未找到 ${pair} 的历史数据` };
    }

    const rates = history.map(h => h.rate);
    const first = rates[0];
    const last = rates[rates.length - 1];

    return {
      pair: `${from}/${to}`,
      period: `${days}d (${startStr} ~ ${endStr})`,
      history,
      data_points: history.length,
      change: Math.round((last - first) * 10000) / 10000,
      change_pct: Math.round(((last - first) / first) * 10000) / 100,
      high: Math.round(Math.max(...rates) * 10000) / 10000,
      low: Math.round(Math.min(...rates) * 10000) / 10000,
      avg: Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10000) / 10000,
      source: "frankfurter_ecb",
    };
  } catch (err) {
    return {
      error: `获取历史汇率失败: ${err instanceof Error ? err.message : String(err)}`,
      pair,
    };
  }
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[forex] Loading forex tools (Frankfurter / ECB)...");

  ctx.tools.register({
    name: "get_exchange_rate",
    description:
      "获取实时外汇汇率（欧洲央行官方数据）。输入基础货币和目标货币列表，返回最新汇率。支持 USD/EUR/GBP/JPY/CNY/HKD/AUD/CAD/CHF/SGD/KRW/THB/MYR/NZD 等 30+ 种货币。",
    parameters: {
      type: "object",
      properties: {
        base: { type: "string", description: "基础货币代码，如 USD, EUR, CNY" },
        symbols: { type: "array", items: { type: "string" }, description: "目标货币代码列表，如 [\"CNY\", \"EUR\", \"JPY\"]" },
      },
      required: ["base", "symbols"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { base, symbols } = args as { base: string; symbols: string[] };
      ctx.logger.info(`[forex] Fetching rates: ${base} -> ${symbols.join(", ")}`);
      return fetchExchangeRate(base, symbols);
    },
  });

  ctx.tools.register({
    name: "convert_currency",
    description:
      "货币换算（欧洲央行官方汇率）。输入金额、源货币和目标货币，返回换算结果。如 1000 USD 换算为 CNY。",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number", description: "金额" },
        from: { type: "string", description: "源货币代码，如 USD" },
        to: { type: "string", description: "目标货币代码，如 CNY" },
      },
      required: ["amount", "from", "to"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { amount, from, to } = args as { amount: number; from: string; to: string };
      ctx.logger.info(`[forex] Converting ${amount} ${from} -> ${to}`);
      return fetchCurrencyConvert(amount, from, to);
    },
  });

  ctx.tools.register({
    name: "get_rate_history",
    description:
      "获取汇率历史走势（欧洲央行官方数据）。输入货币对（如 USD/CNY）和回溯天数，返回每日汇率序列、涨跌幅、最高/最低/均价等统计。",
    parameters: {
      type: "object",
      properties: {
        pair: { type: "string", description: "货币对，格式如 USD/CNY, EUR/USD" },
        days: { type: "number", description: "回溯天数，默认 30，最大 365" },
      },
      required: ["pair"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { pair, days } = args as { pair: string; days?: number };
      const d = Math.min(days || 30, 365);
      ctx.logger.info(`[forex] Fetching history: ${pair} (${d} days)`);
      return fetchRateHistory(pair, d);
    },
  });

  ctx.logger.info("[forex] 3 forex tools registered (source: Frankfurter / ECB)");
}

export { fetchExchangeRate, fetchCurrencyConvert, fetchRateHistory };
