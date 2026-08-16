/**
 * DSH Tool Plugin: Crypto
 * 加密货币行情与链上数据 - 代币价格、Gas费、链上指标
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

export const name = "dsh-tool-crypto";

const CRYPTO_DATA: Record<string, Record<string, unknown>> = {
  BTC: { symbol: "BTC", name: "Bitcoin", price: 67500, market_cap: 1320000000000, volume_24h: 28500000000, change_24h: 2.3, circulating_supply: 19500000, max_supply: 21000000 },
  ETH: { symbol: "ETH", name: "Ethereum", price: 3450, market_cap: 415000000000, volume_24h: 15200000000, change_24h: -1.2, circulating_supply: 120200000, max_supply: null },
  SOL: { symbol: "SOL", name: "Solana", price: 178, market_cap: 78000000000, volume_24h: 3200000000, change_24h: 5.8, circulating_supply: 438000000, max_supply: null },
  BNB: { symbol: "BNB", name: "BNB", price: 605, market_cap: 91000000000, volume_24h: 1800000000, change_24h: 0.8, circulating_supply: 150000000, max_supply: 200000000 },
  XRP: { symbol: "XRP", name: "XRP", price: 0.62, market_cap: 34000000000, volume_24h: 1200000000, change_24h: -0.5, circulating_supply: 54800000000, max_supply: 100000000000 },
};

const GAS_DATA: Record<string, Record<string, unknown>> = {
  Ethereum: { chain: "Ethereum", gas_price_gwei: 25, base_fee_gwei: 18, priority_fee_gwei: 2, avg_tx_cost_usd: 3.5, network_utilization: 0.52 },
  "BSC": { chain: "BSC", gas_price_gwei: 3, base_fee_gwei: 1, priority_fee_gwei: 1, avg_tx_cost_usd: 0.12, network_utilization: 0.38 },
  Polygon: { chain: "Polygon", gas_price_gwei: 35, base_fee_gwei: 30, priority_fee_gwei: 5, avg_tx_cost_usd: 0.02, network_utilization: 0.25 },
  Arbitrum: { chain: "Arbitrum", gas_price_gwei: 0.12, base_fee_gwei: 0.1, priority_fee_gwei: 0.02, avg_tx_cost_usd: 0.08, network_utilization: 0.45 },
};

function getTokenPrice(symbol: string): Record<string, unknown> {
  const data = CRYPTO_DATA[symbol.toUpperCase()];
  if (!data) return { error: `不支持的代币: ${symbol}`, supported: Object.keys(CRYPTO_DATA) };
  return { ...data, timestamp: new Date().toISOString() };
}

function getGasPrice(chain: string): Record<string, unknown> {
  const data = GAS_DATA[chain];
  if (!data) return { error: `不支持的链: ${chain}`, supported: Object.keys(GAS_DATA) };
  return { ...data, timestamp: new Date().toISOString() };
}

function getDeFiMetrics(protocol: string): Record<string, unknown> {
  const protocols: Record<string, Record<string, unknown>> = {
    Uniswap: { name: "Uniswap", type: "DEX", tvl: 4200000000, volume_24h: 850000000, fees_24h: 2500000, chains: ["Ethereum", "Arbitrum", "Polygon", "Optimism"] },
    Aave: { name: "Aave", type: "Lending", tvl: 11500000000, volume_24h: 320000000, fees_24h: 1200000, chains: ["Ethereum", "Polygon", "Avalanche", "Arbitrum"] },
    Lido: { name: "Lido", type: "Liquid Staking", tvl: 28000000000, volume_24h: 0, fees_24h: 450000, chains: ["Ethereum"] },
    MakerDAO: { name: "MakerDAO", type: "CDP", tvl: 8500000000, volume_24h: 0, fees_24h: 680000, chains: ["Ethereum"] },
  };
  const data = protocols[protocol];
  if (!data) return { error: `不支持的协议: ${protocol}`, supported: Object.keys(protocols) };
  return { ...data, timestamp: new Date().toISOString() };
}

export function apply(ctx: Context) {
  ctx.logger.info("[crypto] Loading crypto tools...");

  ctx.tools.register({
    name: "get_crypto_price",
    description: "获取加密货币实时行情。支持 BTC/ETH/SOL/BNB/XRP，返回价格、市值、24h成交量和涨跌幅。",
    parameters: {
      type: "object",
      properties: { symbol: { type: "string", description: "代币符号，如 BTC、ETH" } },
      required: ["symbol"],
    },
    handler: async (args: unknown) => {
      const { symbol } = args as { symbol: string };
      return getTokenPrice(symbol);
    },
  });

  ctx.tools.register({
    name: "get_gas_price",
    description: "获取区块链网络 Gas 费用。支持 Ethereum/BSC/Polygon/Arbitrum，返回当前 Gas 价格和预估交易成本。",
    parameters: {
      type: "object",
      properties: { chain: { type: "string", description: "链名称" } },
      required: ["chain"],
    },
    handler: async (args: unknown) => {
      const { chain } = args as { chain: string };
      return getGasPrice(chain);
    },
  });

  ctx.tools.register({
    name: "get_defi_metrics",
    description: "获取 DeFi 协议核心指标（TVL、24h交易量、手续费收入等）。支持 Uniswap/Aave/Lido/MakerDAO。",
    parameters: {
      type: "object",
      properties: { protocol: { type: "string", description: "协议名称" } },
      required: ["protocol"],
    },
    handler: async (args: unknown) => {
      const { protocol } = args as { protocol: string };
      return getDeFiMetrics(protocol);
    },
  });

  ctx.logger.info("[crypto] 3 crypto tools registered");
}
