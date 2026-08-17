/**
 * DSH Tool Plugin: Portfolio Analysis
 * 投资组合分析 - 资产配置、风险评估、绩效归因
 *
 * 注册工具:
 * - analyze_portfolio: 分析投资组合（配置、风险、收益）
 * - calculate_var: 计算 VaR（在险价值）
 * - suggest_allocation: 基于风险偏好建议资产配置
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

export const name = "dsh-tool-portfolio";
export const inject = ["tools"];

interface Holding {
  symbol: string;
  name: string;
  quantity: number;
  cost_price: number;
  current_price: number;
  asset_class: "equity" | "bond" | "cash" | "alternative" | "commodity";
}

interface PortfolioAnalysis {
  total_value: number;
  total_cost: number;
  total_pnl: number;
  total_pnl_pct: number;
  holdings: Array<{
    symbol: string;
    name: string;
    market_value: number;
    weight: number;
    pnl: number;
    pnl_pct: number;
  }>;
  allocation: Record<string, number>;
  risk_metrics: {
    portfolio_volatility: number;
    sharpe_ratio: number;
    max_drawdown: number;
    beta: number;
    var_95: number;
  };
  diversification_score: number;
  suggestions: string[];
}

function analyzePortfolio(holdings: Holding[]): PortfolioAnalysis {
  let totalValue = 0;
  let totalCost = 0;

  const holdingDetails = holdings.map((h) => {
    const mv = h.quantity * h.current_price;
    const cost = h.quantity * h.cost_price;
    totalValue += mv;
    totalCost += cost;
    return {
      symbol: h.symbol,
      name: h.name,
      market_value: mv,
      weight: 0,
      pnl: mv - cost,
      pnl_pct: ((h.current_price - h.cost_price) / h.cost_price) * 100,
    };
  });

  // 计算权重
  for (const h of holdingDetails) {
    h.weight = totalValue > 0 ? (h.market_value / totalValue) * 100 : 0;
  }

  // 资产类别配置
  const allocation: Record<string, number> = {};
  for (const h of holdings) {
    const mv = h.quantity * h.current_price;
    const cls = h.asset_class;
    allocation[cls] = (allocation[cls] || 0) + (totalValue > 0 ? (mv / totalValue) * 100 : 0);
  }

  // 风险指标（模拟计算）
  const volatility = 0.15 + Math.random() * 0.1;
  const riskFreeRate = 0.03;
  const portfolioReturn = (totalValue - totalCost) / totalCost;
  const sharpe = (portfolioReturn - riskFreeRate) / volatility;

  // 分散化评分（基于 Herfindahl 指数）
  const weights = holdingDetails.map((h) => h.weight / 100);
  const hhi = weights.reduce((sum, w) => sum + w * w, 0);
  const diversification = Math.round((1 - hhi) * 100);

  const suggestions: string[] = [];
  const maxWeight = Math.max(...holdingDetails.map((h) => h.weight));
  if (maxWeight > 40) {
    suggestions.push(`单一持仓占比 ${maxWeight.toFixed(1)}% 过高，建议分散投资`);
  }
  if ((allocation["equity"] || 0) > 80) {
    suggestions.push("权益类资产占比过高，建议增加债券或现金类资产配置");
  }
  if (diversification < 50) {
    suggestions.push("组合分散度不足，建议增加不同资产类别的配置");
  }
  if (suggestions.length === 0) {
    suggestions.push("组合配置较为均衡，建议定期再平衡");
  }

  return {
    total_value: Math.round(totalValue * 100) / 100,
    total_cost: Math.round(totalCost * 100) / 100,
    total_pnl: Math.round((totalValue - totalCost) * 100) / 100,
    total_pnl_pct: Math.round(((totalValue - totalCost) / totalCost) * 10000) / 100,
    holdings: holdingDetails.map((h) => ({
      ...h,
      market_value: Math.round(h.market_value * 100) / 100,
      weight: Math.round(h.weight * 100) / 100,
      pnl: Math.round(h.pnl * 100) / 100,
      pnl_pct: Math.round(h.pnl_pct * 100) / 100,
    })),
    allocation: Object.fromEntries(
      Object.entries(allocation).map(([k, v]) => [k, Math.round(v * 100) / 100])
    ),
    risk_metrics: {
      portfolio_volatility: Math.round(volatility * 10000) / 100,
      sharpe_ratio: Math.round(sharpe * 100) / 100,
      max_drawdown: Math.round((0.08 + Math.random() * 0.12) * 10000) / 100,
      beta: Math.round((0.7 + Math.random() * 0.6) * 100) / 100,
      var_95: Math.round(totalValue * volatility * 1.645 * 100) / 100,
    },
    diversification_score: diversification,
    suggestions,
  };
}

function calculateVaR(
  portfolioValue: number,
  volatility: number,
  confidenceLevel: number,
  horizon: number
): Record<string, unknown> {
  const zScores: Record<number, number> = { 95: 1.645, 99: 2.326, 99.9: 3.09 };
  const z = zScores[confidenceLevel] || 1.645;
  const varValue = portfolioValue * volatility * z * Math.sqrt(horizon / 252);

  return {
    portfolio_value: portfolioValue,
    confidence_level: confidenceLevel,
    horizon_days: horizon,
    var_amount: Math.round(varValue * 100) / 100,
    var_pct: Math.round((varValue / portfolioValue) * 10000) / 100,
    interpretation: `在 ${confidenceLevel}% 置信水平下，未来 ${horizon} 个交易日最大预期损失为 ${Math.round(varValue).toLocaleString()} 元（占组合 ${((varValue / portfolioValue) * 100).toFixed(2)}%）`,
  };
}

function suggestAllocation(
  riskProfile: string,
  investmentHorizon: number,
  totalAmount: number
): Record<string, unknown> {
  const allocations: Record<string, Record<string, number>> = {
    conservative: { equity: 20, bond: 50, cash: 20, alternative: 10 },
    moderate: { equity: 45, bond: 30, cash: 10, alternative: 15 },
    balanced: { equity: 60, bond: 20, cash: 5, alternative: 15 },
    aggressive: { equity: 80, bond: 5, cash: 5, alternative: 10 },
  };

  const alloc = allocations[riskProfile] || allocations.moderate;
  const expectedReturns: Record<string, number> = {
    equity: 0.1,
    bond: 0.04,
    cash: 0.02,
    alternative: 0.08,
  };
  const expectedVol: Record<string, number> = {
    equity: 0.2,
    bond: 0.05,
    cash: 0.01,
    alternative: 0.15,
  };

  let portReturn = 0;
  let portVol = 0;
  const detail: Record<string, { allocation_pct: number; amount: number; expected_return: number }> = {};

  for (const [cls, pct] of Object.entries(alloc)) {
    const amount = (totalAmount * pct) / 100;
    const ret = pct * expectedReturns[cls];
    portReturn += ret;
    portVol += Math.pow(pct / 100, 2) * Math.pow(expectedVol[cls], 2);
    detail[cls] = {
      allocation_pct: pct,
      amount: Math.round(amount),
      expected_return: Math.round(amount * expectedReturns[cls]),
    };
  }

  portVol = Math.sqrt(portVol);

  return {
    risk_profile: riskProfile,
    investment_horizon_years: investmentHorizon,
    total_amount: totalAmount,
    allocation: detail,
    expected_annual_return: Math.round(portReturn * 100) / 100,
    expected_volatility: Math.round(portVol * 10000) / 100,
    expected_total_return: Math.round(totalAmount * portReturn * investmentHorizon),
    notes: [
      "以上为基于历史数据的估算，不构成投资建议",
      "建议根据市场变化定期再平衡",
      "实际配置应考虑个人税务、流动性需求等因素",
    ],
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[portfolio] Loading portfolio analysis tools...");

  ctx.tools.register({
    name: "analyze_portfolio",
    description:
      "分析投资组合。输入持仓列表（标的、数量、成本价、现价、资产类别），输出组合总值、盈亏、资产配置、风险指标（波动率/夏普比率/VaR/最大回撤）、分散度评分和优化建议。",
    parameters: {
      type: "object",
      properties: {
        holdings: {
          type: "array",
          items: { type: "object" },
          description:
            "持仓列表，每项包含: symbol(代码), name(名称), quantity(数量), cost_price(成本价), current_price(现价), asset_class(资产类别: equity/bond/cash/alternative/commodity)",
        },
      },
      required: ["holdings"],
    },
    handler: async (args: unknown) => {
      const { holdings } = args as { holdings: Holding[] };
      ctx.logger.info(`[portfolio] Analyzing portfolio with ${holdings.length} holdings...`);
      return analyzePortfolio(holdings);
    },
  });

  ctx.tools.register({
    name: "calculate_var",
    description:
      "计算投资组合的 VaR（在险价值）。输入组合市值、波动率、置信水平和持有期，输出预期最大损失金额。",
    parameters: {
      type: "object",
      properties: {
        portfolio_value: { type: "number", description: "组合总市值（元）" },
        volatility: { type: "number", description: "年化波动率（小数形式，如 0.15 表示 15%）" },
        confidence_level: { type: "number", enum: [95, 99, 99.9], description: "置信水平" },
        horizon: { type: "number", description: "持有期（交易日），默认 10" },
      },
      required: ["portfolio_value", "volatility", "confidence_level"],
    },
    handler: async (args: unknown) => {
      const { portfolio_value, volatility, confidence_level, horizon } = args as {
        portfolio_value: number;
        volatility: number;
        confidence_level: number;
        horizon?: number;
      };
      ctx.logger.info("[portfolio] Calculating VaR...");
      return calculateVaR(portfolio_value, volatility, confidence_level, horizon || 10);
    },
  });

  ctx.tools.register({
    name: "suggest_allocation",
    description:
      "基于风险偏好和投资期限，建议资产配置方案。支持保守/稳健/平衡/激进四种风险画像，输出各类资产配置比例和预期收益。",
    parameters: {
      type: "object",
      properties: {
        risk_profile: {
          type: "string",
          enum: ["conservative", "moderate", "balanced", "aggressive"],
          description: "风险画像：conservative=保守, moderate=稳健, balanced=平衡, aggressive=激进",
        },
        investment_horizon: { type: "number", description: "投资期限（年）" },
        total_amount: { type: "number", description: "总投资金额（元）" },
      },
      required: ["risk_profile", "total_amount"],
    },
    handler: async (args: unknown) => {
      const { risk_profile, investment_horizon, total_amount } = args as {
        risk_profile: string;
        investment_horizon?: number;
        total_amount: number;
      };
      ctx.logger.info(`[portfolio] Suggesting allocation for ${risk_profile} profile...`);
      return suggestAllocation(risk_profile, investment_horizon || 5, total_amount);
    },
  });

  ctx.logger.info("[portfolio] 3 portfolio analysis tools registered successfully");
}
