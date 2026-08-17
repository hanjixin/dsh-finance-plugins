/**
 * DSH Tool Plugin: Quantitative Technical Indicators
 * 量化技术指标计算 - MA/EMA/MACD/RSI/BOLL/KDJ 等
 *
 * 注册工具:
 * - calculate_indicator: 计算指定技术指标
 * - generate_signal: 基于技术指标生成交易信号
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

export const name = "dsh-tool-quant-indicators";
export const inject = ["tools"];

/** 计算简单移动平均线 */
function calculateSMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(null);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const avg = slice.reduce((sum, val) => sum + val, 0) / period;
      result.push(Math.round(avg * 100) / 100);
    }
  }
  return result;
}

/** 计算指数移动平均线 */
function calculateEMA(data: number[], period: number): number[] {
  const multiplier = 2 / (period + 1);
  const ema: number[] = [data[0]];
  for (let i = 1; i < data.length; i++) {
    const val = (data[i] - ema[i - 1]) * multiplier + ema[i - 1];
    ema.push(Math.round(val * 100) / 100);
  }
  return ema;
}

/** 计算 MACD */
function calculateMACD(
  data: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const emaFast = calculateEMA(data, fastPeriod);
  const emaSlow = calculateEMA(data, slowPeriod);
  const macdLine = emaFast.map((v, i) => Math.round((v - emaSlow[i]) * 100) / 100);
  const signalLine = calculateEMA(macdLine, signalPeriod);
  const histogram = macdLine.map((v, i) => Math.round((v - signalLine[i]) * 100) / 100);
  return { macd: macdLine, signal: signalLine, histogram };
}

/** 计算 RSI */
function calculateRSI(data: number[], period = 14): number[] {
  const rsi: number[] = new Array(period).fill(0);
  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 1; i <= period; i++) {
    const change = data[i] - data[i - 1];
    if (change > 0) avgGain += change;
    else avgLoss += Math.abs(change);
  }
  avgGain /= period;
  avgLoss /= period;

  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  rsi.push(Math.round((100 - 100 / (1 + rs)) * 100) / 100);

  for (let i = period + 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const currentRs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi.push(Math.round((100 - 100 / (1 + currentRs)) * 100) / 100);
  }
  return rsi;
}

/** 计算布林带 */
function calculateBOLL(
  data: number[],
  period = 20,
  stdDevMultiplier = 2
): { upper: (number | null)[]; middle: (number | null)[]; lower: (number | null)[] } {
  const middle = calculateSMA(data, period);
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];

  for (let i = 0; i < data.length; i++) {
    if (i < period - 1 || middle[i] === null) {
      upper.push(null);
      lower.push(null);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const mean = middle[i] as number;
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const stdDev = Math.sqrt(variance);
      upper.push(Math.round((mean + stdDevMultiplier * stdDev) * 100) / 100);
      lower.push(Math.round((mean - stdDevMultiplier * stdDev) * 100) / 100);
    }
  }
  return { upper, middle, lower };
}

/** 计算 KDJ */
function calculateKDJ(
  highData: number[],
  lowData: number[],
  closeData: number[],
  period = 9
): { k: number[]; d: number[]; j: number[] } {
  const rsv: number[] = [];
  for (let i = 0; i < closeData.length; i++) {
    if (i < period - 1) {
      rsv.push(50);
    } else {
      const highSlice = highData.slice(i - period + 1, i + 1);
      const lowSlice = lowData.slice(i - period + 1, i + 1);
      const hn = Math.max(...highSlice);
      const ln = Math.min(...lowSlice);
      rsv.push(hn === ln ? 50 : ((closeData[i] - ln) / (hn - ln)) * 100);
    }
  }

  const k: number[] = [50];
  const d: number[] = [50];
  for (let i = 1; i < rsv.length; i++) {
    k.push(Math.round((2 / 3) * k[i - 1] + (1 / 3) * rsv[i]));
    d.push(Math.round((2 / 3) * d[i - 1] + (1 / 3) * k[i]));
  }
  const j = k.map((v, i) => Math.round(3 * v - 2 * d[i]));
  return { k, d, j };
}

/** 生成交易信号 */
function generateTradingSignal(
  indicator: string,
  values: number[]
): { signal: string; strength: string; reason: string } {
  const latest = values[values.length - 1];
  const prev = values[values.length - 2];

  switch (indicator) {
    case "RSI":
      if (latest < 30) return { signal: "BUY", strength: "strong", reason: `RSI=${latest}，超卖区域` };
      if (latest > 70) return { signal: "SELL", strength: "strong", reason: `RSI=${latest}，超买区域` };
      return { signal: "HOLD", strength: "weak", reason: `RSI=${latest}，中性区域` };
    case "MACD":
      if (latest > 0 && prev <= 0) return { signal: "BUY", strength: "strong", reason: "MACD 金叉" };
      if (latest < 0 && prev >= 0) return { signal: "SELL", strength: "strong", reason: "MACD 死叉" };
      return { signal: "HOLD", strength: "weak", reason: `MACD=${latest}，无明确信号` };
    default:
      return { signal: "HOLD", strength: "weak", reason: "指标未产生明确信号" };
  }
}

export function apply(ctx: Context) {
  ctx.logger.info("[quant-indicators] Loading technical analysis tools...");

  ctx.tools.register({
    name: "calculate_indicator",
    description:
      "计算技术分析指标。支持 MA、EMA、MACD、RSI、BOLL（布林带）、KDJ。输入收盘价序列和指标名称，返回计算结果。",
    parameters: {
      type: "object",
      properties: {
        indicator: {
          type: "string",
          enum: ["MA", "EMA", "MACD", "RSI", "BOLL", "KDJ"],
          description: "技术指标名称",
        },
        close_prices: {
          type: "array",
          items: { type: "number" },
          description: "收盘价序列（按时间升序）",
        },
        high_prices: {
          type: "array",
          items: { type: "number" },
          description: "最高价序列（KDJ/BOLL 需要）",
        },
        low_prices: {
          type: "array",
          items: { type: "number" },
          description: "最低价序列（KDJ/BOLL 需要）",
        },
        period: {
          type: "number",
          description: "计算周期，默认值因指标而异（MA=20, RSI=14, BOLL=20, KDJ=9）",
        },
      },
      required: ["indicator", "close_prices"],
    },
    handler: async (args: unknown) => {
      const { indicator, close_prices, high_prices, low_prices, period } = args as {
        indicator: string;
        close_prices: number[];
        high_prices?: number[];
        low_prices?: number[];
        period?: number;
      };

      ctx.logger.info(`[quant-indicators] Calculating ${indicator}...`);

      switch (indicator) {
        case "MA":
          return { indicator: "MA", period: period || 20, values: calculateSMA(close_prices, period || 20) };
        case "EMA":
          return { indicator: "EMA", period: period || 12, values: calculateEMA(close_prices, period || 12) };
        case "MACD":
          return { indicator: "MACD", ...calculateMACD(close_prices) };
        case "RSI":
          return { indicator: "RSI", period: period || 14, values: calculateRSI(close_prices, period || 14) };
        case "BOLL":
          return { indicator: "BOLL", period: period || 20, ...calculateBOLL(close_prices, period || 20) };
        case "KDJ":
          if (!high_prices || !low_prices) {
            return { error: "KDJ 需要 high_prices 和 low_prices 参数" };
          }
          return { indicator: "KDJ", period: period || 9, ...calculateKDJ(high_prices, low_prices, close_prices, period || 9) };
        default:
          return { error: `不支持的指标: ${indicator}` };
      }
    },
  });

  ctx.tools.register({
    name: "generate_signal",
    description:
      "基于技术指标生成交易信号。输入指标名称和数值序列，输出买入/卖出/持有信号及强度。",
    parameters: {
      type: "object",
      properties: {
        indicator: {
          type: "string",
          enum: ["RSI", "MACD"],
          description: "用于生成信号的指标",
        },
        values: {
          type: "array",
          items: { type: "number" },
          description: "指标数值序列",
        },
      },
      required: ["indicator", "values"],
    },
    handler: async (args: unknown) => {
      const { indicator, values } = args as { indicator: string; values: number[] };
      ctx.logger.info(`[quant-indicators] Generating signal from ${indicator}...`);
      return generateTradingSignal(indicator, values);
    },
  });

  ctx.logger.info("[quant-indicators] 2 quantitative tools registered successfully");
}
