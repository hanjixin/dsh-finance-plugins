/**
 * DSH Tool Plugin: Market Data
 * 金融数据查询工具 - 实时行情、财务数据、宏观经济指标
 *
 * 注册三个工具到 DSH Agent:
 * - get_stock_quote: 获取股票实时行情
 * - get_financial_data: 获取公司财务数据
 * - get_macro_indicators: 获取宏观经济指标
 */

/** DSH Context 类型声明（实际使用时从 @deepseek-ai/cordis 导入） */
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

export const name = "dsh-tool-market-data";

/** 模拟行情数据源（实际使用时替换为真实 API 调用） */
async function fetchStockQuote(symbol: string): Promise<Record<string, unknown>> {
  // 实际使用时对接 Tushare / AKShare / 东方财富 API
  const mockData: Record<string, Record<string, unknown>> = {
    "600519.SH": {
      symbol: "600519.SH",
      name: "贵州茅台",
      price: 1688.0,
      change: 12.5,
      change_pct: 0.75,
      volume: 2856000,
      turnover: 4821504000,
      high: 1695.0,
      low: 1672.0,
      open: 1676.0,
      prev_close: 1675.5,
      timestamp: new Date().toISOString(),
    },
    "000858.SZ": {
      symbol: "000858.SZ",
      name: "五粮液",
      price: 148.6,
      change: -2.3,
      change_pct: -1.52,
      volume: 15230000,
      turnover: 2263578000,
      high: 152.0,
      low: 147.8,
      open: 151.0,
      prev_close: 150.9,
      timestamp: new Date().toISOString(),
    },
  };

  return (
    mockData[symbol] ?? {
      symbol,
      name: "未知标的",
      price: 0,
      change: 0,
      change_pct: 0,
      volume: 0,
      turnover: 0,
      error: `未找到标的 ${symbol}，请检查代码是否正确`,
    }
  );
}

async function fetchFinancialData(
  symbol: string,
  reportType: string
): Promise<Record<string, unknown>> {
  const mockReports: Record<string, Record<string, unknown>> = {
    "600519.SH": {
      symbol: "600519.SH",
      name: "贵州茅台",
      report_type: reportType,
      report_date: "2025-12-31",
      revenue: 150560000000,
      net_profit: 74730000000,
      total_assets: 264380000000,
      total_liabilities: 49520000000,
      equity: 214860000000,
      roe: 0.348,
      eps: 59.52,
      gross_margin: 0.915,
      net_margin: 0.496,
      debt_to_asset: 0.187,
    },
  };

  return (
    mockReports[symbol] ?? {
      symbol,
      error: `未找到 ${symbol} 的财务数据`,
    }
  );
}

async function fetchMacroIndicators(
  indicator: string
): Promise<Record<string, unknown>> {
  const mockMacro: Record<string, Record<string, unknown>> = {
    CPI: {
      indicator: "CPI",
      name: "居民消费价格指数",
      latest_value: 100.3,
      yoy_change: 0.3,
      period: "2025-12",
      source: "国家统计局",
    },
    GDP: {
      indicator: "GDP",
      name: "国内生产总值",
      latest_value: 134908.4,
      unit: "亿元",
      yoy_change: 5.2,
      period: "2025-Q4",
      source: "国家统计局",
    },
    M2: {
      indicator: "M2",
      name: "广义货币供应量",
      latest_value: 3148000,
      unit: "亿元",
      yoy_change: 7.1,
      period: "2025-12",
      source: "中国人民银行",
    },
    LPR_1Y: {
      indicator: "LPR_1Y",
      name: "1年期贷款市场报价利率",
      latest_value: 3.1,
      unit: "%",
      period: "2025-12",
      source: "中国人民银行",
    },
  };

  return (
    mockMacro[indicator] ?? {
      indicator,
      error: `未找到指标 ${indicator}，支持: CPI, GDP, M2, LPR_1Y`,
    }
  );
}

export function apply(ctx: Context) {
  ctx.logger.info("[market-data] Loading financial data tools...");

  // 工具1: 股票实时行情查询
  ctx.tools.register({
    name: "get_stock_quote",
    description:
      "获取股票实时行情数据，包括当前价格、涨跌幅、成交量等。输入股票代码（如 600519.SH）返回最新行情。",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "股票代码，格式如 600519.SH（上交所）或 000858.SZ（深交所）",
        },
      },
      required: ["symbol"],
    },
    handler: async (args: unknown) => {
      const { symbol } = args as { symbol: string };
      ctx.logger.info(`[market-data] Fetching quote for ${symbol}`);
      return fetchStockQuote(symbol);
    },
  });

  // 工具2: 财务数据查询
  ctx.tools.register({
    name: "get_financial_data",
    description:
      "获取上市公司财务报表数据，包括营收、净利润、资产负债等关键指标。支持年报、季报。",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "股票代码",
        },
        report_type: {
          type: "string",
          enum: ["annual", "q1", "q2", "q3"],
          description: "报告类型：annual=年报, q1/q2/q3=季报",
        },
      },
      required: ["symbol"],
    },
    handler: async (args: unknown) => {
      const { symbol, report_type } = args as { symbol: string; report_type: string };
      ctx.logger.info(`[market-data] Fetching financial data for ${symbol}`);
      return fetchFinancialData(symbol, report_type || "annual");
    },
  });

  // 工具3: 宏观经济指标查询
  ctx.tools.register({
    name: "get_macro_indicators",
    description:
      "获取宏观经济指标数据，包括 CPI、GDP、M2、LPR 等。用于宏观经济分析和投资决策。",
    parameters: {
      type: "object",
      properties: {
        indicator: {
          type: "string",
          enum: ["CPI", "GDP", "M2", "LPR_1Y"],
          description: "指标名称",
        },
      },
      required: ["indicator"],
    },
    handler: async (args: unknown) => {
      const { indicator } = args as { indicator: string };
      ctx.logger.info(`[market-data] Fetching macro indicator: ${indicator}`);
      return fetchMacroIndicators(indicator);
    },
  });

  ctx.logger.info("[market-data] 3 financial data tools registered successfully");
}
