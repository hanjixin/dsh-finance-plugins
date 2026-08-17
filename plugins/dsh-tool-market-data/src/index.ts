/**
 * DSH Tool Plugin: Market Data
 * 美股行情数据 - 新浪财经实时行情
 *
 * 数据源：
 * - 免费：新浪财经 (hq.sinajs.cn) - 美股实时行情
 * - 收费：Tushare Pro (可选，配置后优先使用)
 *
 * 注册工具：
 * - get_us_stock_quote: 美股实时行情
 * - get_us_stock_quotes: 批量美股行情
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
  settings?: {
    get(key: string): Promise<string | undefined>;
  };
}

export const name = "dsh-tool-market-data";
export const inject = ["tools"];

// ============================================
// 新浪财经美股行情 API
// ============================================

const SINA_HQ_URL = "https://hq.sinajs.cn/list=";

/**
 * 从新浪财经获取美股实时行情
 * API: https://hq.sinajs.cn/list=gb_aapl
 * 返回格式: var hq_str_gb_aapl="苹果,178.72,..."
 */
async function fetchSinaUSStock(symbol: string): Promise<Record<string, unknown>> {
  const ticker = symbol.toLowerCase().replace(/^gb_/, "");
  const url = `${SINA_HQ_URL}gb_${ticker}`;

  try {
    const res = await fetch(url, {
      headers: {
        "Referer": "https://finance.sina.com.cn",
        "User-Agent": "Mozilla/5.0",
      },
    });

    const text = await res.text();

    // 解析返回数据: var hq_str_gb_aapl="字段1,字段2,..."
    const match = text.match(/"([^"]+)"/);
    if (!match || !match[1]) {
      return { error: `未找到美股 ${ticker} 的行情数据，请检查 ticker 是否正确`, symbol: ticker };
    }

    const fields = match[1].split(",");

    // 新浪美股字段映射 (共约 27 个字段)
    // 0: 中文名, 1: 最新价(USD), 2: 涨跌额, 3: 涨跌幅%, 4: 时间,
    // 5: 涨跌额(重复), 6: 开盘价, 7: 昨收, 8: 最高价, 9: 最低价,
    // 10: 52周最高, 11: 52周最低, 12: 成交量, 13: 10日均量, 14: 20日均量,
    // 15: 市值, 16: 每股收益, 17: 市盈率, ...
    const data = {
      symbol: ticker.toUpperCase(),
      name: fields[0] || ticker,
      price: parseFloat(fields[1]) || 0,
      change: parseFloat(fields[2]) || 0,
      change_pct: parseFloat(fields[3]) || 0,
      time: fields[4] || "",
      open: parseFloat(fields[6]) || 0,
      prev_close: parseFloat(fields[7]) || 0,
      high: parseFloat(fields[8]) || 0,
      low: parseFloat(fields[9]) || 0,
      high_52w: parseFloat(fields[10]) || 0,
      low_52w: parseFloat(fields[11]) || 0,
      volume: parseInt(fields[12]) || 0,
      avg_volume_10d: parseInt(fields[13]) || 0,
      avg_volume_20d: parseInt(fields[14]) || 0,
      market_cap: parseFloat(fields[15]) || 0,
      eps: parseFloat(fields[16]) || 0,
      pe_ratio: parseFloat(fields[17]) || 0,
      timestamp: new Date().toISOString(),
      source: "sina_finance",
    };

    return data;
  } catch (err) {
    return {
      error: `获取美股行情失败: ${err instanceof Error ? err.message : String(err)}`,
      symbol: ticker,
    };
  }
}

/**
 * 批量获取美股行情
 */
async function fetchSinaUSStocks(symbols: string[]): Promise<Record<string, unknown>> {
  const results: Record<string, unknown>[] = [];

  for (const symbol of symbols) {
    const quote = await fetchSinaUSStock(symbol);
    results.push(quote);
  }

  return {
    quotes: results,
    count: results.length,
    timestamp: new Date().toISOString(),
  };
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[market-data] Loading US stock market data tools (Sina Finance)...");

  // 工具1: 单只美股行情
  ctx.tools.register({
    name: "get_us_stock_quote",
    description:
      "获取美股实时行情。输入美股 ticker（如 AAPL, TSLA, NVDA, MSFT），返回最新价格、涨跌幅、成交量、市值、市盈率等数据。数据源：新浪财经。",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "美股 ticker，如 AAPL（苹果）、TSLA（特斯拉）、NVDA（英伟达）、MSFT（微软）、GOOGL（谷歌）",
        },
      },
      required: ["symbol"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { symbol } = args as { symbol: string };
      ctx.logger.info(`[market-data] Fetching US stock quote: ${symbol}`);
      return fetchSinaUSStock(symbol);
    },
  });

  // 工具2: 批量美股行情
  ctx.tools.register({
    name: "get_us_stock_quotes",
    description:
      "批量获取多只美股实时行情。输入 ticker 列表，一次性返回多只股票的行情数据。适合对比多只股票。",
    parameters: {
      type: "object",
      properties: {
        symbols: {
          type: "array",
          items: { type: "string" },
          description: "美股 ticker 列表，如 [\"AAPL\", \"TSLA\", \"NVDA\"]",
        },
      },
      required: ["symbols"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { symbols } = args as { symbols: string[] };
      ctx.logger.info(`[market-data] Fetching US stock quotes: ${symbols.join(", ")}`);
      return fetchSinaUSStocks(symbols);
    },
  });

  ctx.logger.info("[market-data] 2 US stock market data tools registered (source: Sina Finance)");
}

export { fetchSinaUSStock, fetchSinaUSStocks };
