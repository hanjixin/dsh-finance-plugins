/**
 * DSH Tool Plugin: Crypto
 * 加密货币行情 - CoinGecko API 实时数据
 *
 * 数据源：
 * - 免费：CoinGecko API (api.coingecko.com) - 加密货币实时行情
 * - 支持数千种代币，无需 API Key
 *
 * 注册工具：
 * - get_crypto_price: 代币实时行情
 * - get_crypto_prices: 批量代币行情
 * - search_crypto: 搜索代币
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

export const name = "dsh-tool-crypto";
export const inject = ["tools"];

// ============================================
// CoinGecko API
// ============================================

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

// 常用代币 symbol -> CoinGecko id 映射
const SYMBOL_TO_ID: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  BNB: "binancecoin",
  XRP: "ripple",
  ADA: "cardano",
  DOGE: "dogecoin",
  DOT: "polkadot",
  AVAX: "avalanche-2",
  MATIC: "matic-network",
  LINK: "chainlink",
  UNI: "uniswap",
  ATOM: "cosmos",
  LTC: "litecoin",
  ARB: "arbitrum",
  OP: "optimism",
  APT: "aptos",
  SUI: "sui",
  NEAR: "near",
  FIL: "filecoin",
  USDT: "tether",
  USDC: "usd-coin",
};

/**
 * 根据 symbol 获取 CoinGecko ID
 */
function resolveCoinId(symbol: string): string {
  const upper = symbol.toUpperCase();
  return SYMBOL_TO_ID[upper] || upper.toLowerCase();
}

/**
 * 获取单个代币实时行情
 * API: /simple/price?ids=bitcoin&vs_currencies=usd&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true
 */
async function fetchCryptoPrice(symbol: string): Promise<Record<string, unknown>> {
  const coinId = resolveCoinId(symbol);

  try {
    const url = `${COINGECKO_BASE}/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=usd,cny&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true&include_last_updated_at=true`;
    const res = await fetch(url, {
      headers: { "Accept": "application/json" },
    });

    if (!res.ok) {
      if (res.status === 429) {
        return { error: "CoinGecko API 请求频率超限，请稍后重试", symbol };
      }
      return { error: `CoinGecko API 返回错误: ${res.status}`, symbol };
    }

    const data = await res.json() as Record<string, {
      usd?: number;
      cny?: number;
      usd_market_cap?: number;
      usd_24h_vol?: number;
      usd_24h_change?: number;
      last_updated_at?: number;
    }>;

    const coinData = data[coinId];
    if (!coinData || coinData.usd === undefined) {
      return { error: `未找到代币: ${symbol} (id: ${coinId})`, symbol };
    }

    return {
      symbol: symbol.toUpperCase(),
      coingecko_id: coinId,
      price_usd: coinData.usd,
      price_cny: coinData.cny,
      market_cap_usd: coinData.usd_market_cap,
      volume_24h_usd: coinData.usd_24h_vol,
      change_24h_pct: coinData.usd_24h_change ? Math.round(coinData.usd_24h_change * 100) / 100 : null,
      last_updated: coinData.last_updated_at ? new Date(coinData.last_updated_at * 1000).toISOString() : null,
      timestamp: new Date().toISOString(),
      source: "coingecko",
    };
  } catch (err) {
    return {
      error: `获取加密货币行情失败: ${err instanceof Error ? err.message : String(err)}`,
      symbol,
    };
  }
}

/**
 * 批量获取代币行情
 * API: /simple/price?ids=bitcoin,ethereum&vs_currencies=usd
 */
async function fetchCryptoPrices(symbols: string[]): Promise<Record<string, unknown>> {
  const coinIds = symbols.map(s => resolveCoinId(s));
  const idsStr = coinIds.join(",");

  try {
    const url = `${COINGECKO_BASE}/simple/price?ids=${encodeURIComponent(idsStr)}&vs_currencies=usd,cny&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true`;
    const res = await fetch(url, {
      headers: { "Accept": "application/json" },
    });

    if (!res.ok) {
      return { error: `CoinGecko API 返回错误: ${res.status}` };
    }

    const data = await res.json() as Record<string, {
      usd?: number;
      cny?: number;
      usd_market_cap?: number;
      usd_24h_vol?: number;
      usd_24h_change?: number;
    }>;

    const results: Record<string, unknown>[] = [];
    for (let i = 0; i < symbols.length; i++) {
      const coinId = coinIds[i];
      const coinData = data[coinId];
      if (coinData && coinData.usd !== undefined) {
        results.push({
          symbol: symbols[i].toUpperCase(),
          price_usd: coinData.usd,
          price_cny: coinData.cny,
          market_cap_usd: coinData.usd_market_cap,
          volume_24h_usd: coinData.usd_24h_vol,
          change_24h_pct: coinData.usd_24h_change ? Math.round(coinData.usd_24h_change * 100) / 100 : null,
        });
      } else {
        results.push({ symbol: symbols[i].toUpperCase(), error: "未找到" });
      }
    }

    return {
      prices: results,
      count: results.length,
      timestamp: new Date().toISOString(),
      source: "coingecko",
    };
  } catch (err) {
    return {
      error: `批量获取行情失败: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/**
 * 搜索代币
 * API: /search?query=bitcoin
 */
async function searchCrypto(query: string): Promise<Record<string, unknown>> {
  try {
    const url = `${COINGECKO_BASE}/search?query=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: { "Accept": "application/json" },
    });

    if (!res.ok) {
      return { error: `CoinGecko API 返回错误: ${res.status}` };
    }

    const data = await res.json() as {
      coins?: Array<{
        item: {
          id: string;
          name: string;
          symbol: string;
          market_cap_rank: number | null;
          thumb: string;
          large: string;
        };
      }>;
    };

    const coins = (data.coins || []).slice(0, 10).map(c => ({
      id: c.item.id,
      name: c.item.name,
      symbol: c.item.symbol,
      market_cap_rank: c.item.market_cap_rank,
      thumb: c.item.thumb,
    }));

    return {
      query,
      results: coins,
      count: coins.length,
      source: "coingecko",
    };
  } catch (err) {
    return {
      error: `搜索失败: ${err instanceof Error ? err.message : String(err)}`,
      query,
    };
  }
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[crypto] Loading crypto tools (CoinGecko)...");

  ctx.tools.register({
    name: "get_crypto_price",
    description:
      "获取加密货币实时行情（CoinGecko 数据）。支持 BTC/ETH/SOL/BNB/XRP/ADA/DOGE 等数千种代币。返回 USD/CNY 价格、市值、24h成交量、涨跌幅。",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "代币符号，如 BTC、ETH、SOL、DOGE、ADA 等",
        },
      },
      required: ["symbol"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { symbol } = args as { symbol: string };
      ctx.logger.info(`[crypto] Fetching price: ${symbol}`);
      return fetchCryptoPrice(symbol);
    },
  });

  ctx.tools.register({
    name: "get_crypto_prices",
    description:
      "批量获取多个加密货币的实时行情。输入代币符号列表，一次性返回所有代币的价格、市值等信息。",
    parameters: {
      type: "object",
      properties: {
        symbols: {
          type: "array",
          items: { type: "string" },
          description: "代币符号列表，如 [\"BTC\", \"ETH\", \"SOL\"]",
        },
      },
      required: ["symbols"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { symbols } = args as { symbols: string[] };
      ctx.logger.info(`[crypto] Fetching prices: ${symbols.join(", ")}`);
      return fetchCryptoPrices(symbols);
    },
  });

  ctx.tools.register({
    name: "search_crypto",
    description:
      "搜索加密货币。输入关键词（代币名称或符号），返回匹配的代币列表，包含名称、符号、市值排名等信息。用于查找不确定的代币 ID。",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "搜索关键词，如 bitcoin、ethereum、solana",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { result: { type: "object", description: "查询结果" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { query } = args as { query: string };
      ctx.logger.info(`[crypto] Searching: ${query}`);
      return searchCrypto(query);
    },
  });

  ctx.logger.info("[crypto] 3 crypto tools registered (source: CoinGecko)");
}

export { fetchCryptoPrice, fetchCryptoPrices, searchCrypto };
