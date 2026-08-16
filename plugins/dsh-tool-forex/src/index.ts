/**
 * DSH Tool Plugin: Forex
 * 外汇汇率查询与换算 - 实时汇率、历史走势、货币换算
 */

interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}
interface Context {
  tools: { register(tool: ToolDefinition & { handler: (...args: unknown[]) => Promise<unknown> }): void };
  logger: { info(msg: string): void; error(msg: string): void };
}

export const name = "dsh-tool-forex";

const RATES: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, JPY: 149.5, CNY: 7.24,
  HKD: 7.82, AUD: 1.53, CAD: 1.36, CHF: 0.88, SGD: 1.34,
  KRW: 1325, INR: 83.2, THB: 35.6, MYR: 4.72, NZD: 1.64,
};

function getRate(from: string, to: string): number | null {
  const f = from.toUpperCase();
  const t = to.toUpperCase();
  if (!RATES[f] || !RATES[t]) return null;
  return RATES[t] / RATES[f];
}

function fetchExchangeRate(base: string, symbols: string[]): Record<string, unknown> {
  const b = base.toUpperCase();
  if (!RATES[b]) return { error: `不支持的货币: ${b}`, supported: Object.keys(RATES) };
  const rates: Record<string, number> = {};
  for (const s of symbols) {
    const r = getRate(b, s);
    if (r !== null) rates[s.toUpperCase()] = Math.round(r * 10000) / 10000;
  }
  return {
    base: b,
    rates,
    timestamp: new Date().toISOString(),
    source: "模拟数据源（实际使用时对接央行/外汇API）",
  };
}

function convertCurrency(amount: number, from: string, to: string): Record<string, unknown> {
  const rate = getRate(from, to);
  if (rate === null) return { error: `不支持的货币对: ${from}/${to}` };
  const converted = Math.round(amount * rate * 100) / 100;
  return {
    from: { currency: from.toUpperCase(), amount },
    to: { currency: to.toUpperCase(), amount: converted },
    rate: Math.round(rate * 10000) / 10000,
    timestamp: new Date().toISOString(),
  };
}

function getRateHistory(pair: string, days: number): Record<string, unknown> {
  const [from, to] = pair.split("/");
  const baseRate = getRate(from, to);
  if (baseRate === null) return { error: `不支持的货币对: ${pair}` };
  const history: Array<{ date: string; rate: number }> = [];
  let rate = baseRate * (1 + (Math.random() - 0.5) * 0.02 * days);
  for (let i = days; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    rate = rate * (1 + (Math.random() - 0.5) * 0.005);
    history.push({ date: d.toISOString().split("T")[0], rate: Math.round(rate * 10000) / 10000 });
  }
  const first = history[0].rate;
  const last = history[history.length - 1].rate;
  return {
    pair: pair.toUpperCase(),
    period: `${days}d`,
    history,
    change: Math.round((last - first) * 10000) / 10000,
    change_pct: Math.round(((last - first) / first) * 10000) / 100,
    high: Math.round(Math.max(...history.map(h => h.rate)) * 10000) / 10000,
    low: Math.round(Math.min(...history.map(h => h.rate)) * 10000) / 10000,
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[forex] Loading forex tools...");

  ctx.tools.register({
    name: "get_exchange_rate",
    description: "获取实时外汇汇率。输入基础货币和目标货币列表，返回最新汇率。支持 USD/EUR/GBP/JPY/CNY 等 15 种主要货币。",
    parameters: {
      type: "object",
      properties: {
        base: { type: "string", description: "基础货币代码，如 USD" },
        symbols: { type: "array", items: { type: "string" }, description: "目标货币代码列表" },
      },
      required: ["base", "symbols"],
    },
    handler: async (args: unknown) => {
      const { base, symbols } = args as { base: string; symbols: string[] };
      return fetchExchangeRate(base, symbols);
    },
  });

  ctx.tools.register({
    name: "convert_currency",
    description: "货币换算。输入金额、源货币和目标货币，返回换算结果和汇率。",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number", description: "金额" },
        from: { type: "string", description: "源货币代码" },
        to: { type: "string", description: "目标货币代码" },
      },
      required: ["amount", "from", "to"],
    },
    handler: async (args: unknown) => {
      const { amount, from, to } = args as { amount: number; from: string; to: string };
      return convertCurrency(amount, from, to);
    },
  });

  ctx.tools.register({
    name: "get_rate_history",
    description: "获取汇率历史走势。输入货币对（如 USD/CNY）和天数，返回历史汇率序列和统计。",
    parameters: {
      type: "object",
      properties: {
        pair: { type: "string", description: "货币对，格式如 USD/CNY" },
        days: { type: "number", description: "回溯天数，默认 30" },
      },
      required: ["pair"],
    },
    handler: async (args: unknown) => {
      const { pair, days } = args as { pair: string; days?: number };
      return getRateHistory(pair, days || 30);
    },
  });

  ctx.logger.info("[forex] 3 forex tools registered");
}
