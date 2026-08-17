/**
 * DSH Tool Plugin: Fund Analysis
 * 基金分析 - 基金净值、持仓、基金经理、业绩归因
 */

interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  output?: Record<string, unknown>;
}
interface Context {
  tools: { register(tool: ToolDefinition & { handler: (...args: unknown[]) => Promise<unknown> }): void };
  logger: { info(msg: string): void; error(msg: string): void };
}

export const name = "dsh-tool-fund-analysis";
export const inject = ["tools"];

interface FundData {
  code: string;
  name: string;
  type: string;
  manager: string;
  manager_years: number;
  nav: number;
  nav_date: string;
  aum: number;
  inception_date: string;
  returns: { ytd: number; one_year: number; three_year: number; five_year: number };
  risk: { sharpe: number; max_drawdown: number; volatility: number; beta: number };
  top_holdings: Array<{ name: string; sector: string; weight_pct: number }>;
  sector_allocation: Record<string, number>;
  expense_ratio: number;
}

const FUND_DB: Record<string, FundData> = {
  "110011": {
    code: "110011", name: "易方达中小盘混合", type: "混合型", manager: "张坤", manager_years: 10,
    nav: 5.82, nav_date: "2024-01-15", aum: 32000000000, inception_date: "2008-06-28",
    returns: { ytd: 3.2, one_year: -8.5, three_year: -15.2, five_year: 45.8 },
    risk: { sharpe: 0.85, max_drawdown: -35.2, volatility: 22.5, beta: 0.92 },
    top_holdings: [
      { name: "贵州茅台", sector: "食品饮料", weight_pct: 14.2 },
      { name: "五粮液", sector: "食品饮料", weight_pct: 8.5 },
      { name: "泸州老窖", sector: "食品饮料", weight_pct: 6.8 },
      { name: "海康威视", sector: "科技", weight_pct: 5.2 },
      { name: "招商银行", sector: "金融", weight_pct: 4.8 },
    ],
    sector_allocation: { "食品饮料": 32, "金融": 18, "科技": 15, "医药": 12, "制造": 10, "其他": 13 },
    expense_ratio: 1.5,
  },
  "161725": {
    code: "161725", name: "招商中证白酒指数", type: "指数型", manager: "侯昊", manager_years: 8,
    nav: 1.25, nav_date: "2024-01-15", aum: 58000000000, inception_date: "2015-05-27",
    returns: { ytd: 1.8, one_year: -12.3, three_year: -22.5, five_year: 28.5 },
    risk: { sharpe: 0.62, max_drawdown: -42.8, volatility: 28.5, beta: 1.15 },
    top_holdings: [
      { name: "贵州茅台", sector: "食品饮料", weight_pct: 18.5 },
      { name: "五粮液", sector: "食品饮料", weight_pct: 14.2 },
      { name: "泸州老窖", sector: "食品饮料", weight_pct: 9.8 },
      { name: "山西汾酒", sector: "食品饮料", weight_pct: 7.5 },
      { name: "洋河股份", sector: "食品饮料", weight_pct: 6.2 },
    ],
    sector_allocation: { "食品饮料": 95, "其他": 5 },
    expense_ratio: 1.0,
  },
  "003834": {
    code: "003834", name: "华夏能源革新股票", type: "股票型", manager: "郑泽鸿", manager_years: 6,
    nav: 2.85, nav_date: "2024-01-15", aum: 18500000000, inception_date: "2017-06-07",
    returns: { ytd: -2.5, one_year: -18.2, three_year: 5.8, five_year: 85.2 },
    risk: { sharpe: 0.72, max_drawdown: -38.5, volatility: 30.2, beta: 1.25 },
    top_holdings: [
      { name: "宁德时代", sector: "新能源", weight_pct: 9.8 },
      { name: "隆基绿能", sector: "新能源", weight_pct: 7.2 },
      { name: "比亚迪", sector: "汽车", weight_pct: 6.5 },
      { name: "阳光电源", sector: "新能源", weight_pct: 5.8 },
      { name: "天齐锂业", sector: "材料", weight_pct: 4.5 },
    ],
    sector_allocation: { "新能源": 42, "汽车": 15, "材料": 18, "科技": 12, "其他": 13 },
    expense_ratio: 1.5,
  },
};

function getFundInfo(code: string): Record<string, unknown> {
  const fund = FUND_DB[code];
  if (!fund) return { error: `未找到基金 ${code}`, available: Object.keys(FUND_DB) };
  return fund as unknown as Record<string, unknown>;
}

function compareFunds(codes: string[]): Record<string, unknown> {
  const funds = codes.map(c => FUND_DB[c]).filter(Boolean);
  if (funds.length === 0) return { error: "未找到任何匹配的基金" };
  return {
    comparison: funds.map(f => ({
      code: f.code, name: f.name, type: f.type, manager: f.manager,
      returns_1y: f.returns.one_year, returns_3y: f.returns.three_year,
      sharpe: f.risk.sharpe, max_drawdown: f.risk.max_drawdown,
      aum_billion: Math.round(f.aum / 100000000),
    })),
    best_return_1y: funds.reduce((best, f) => f.returns.one_year > best.returns.one_year ? f : best).name,
    lowest_risk: funds.reduce((best, f) => f.risk.max_drawdown > best.risk.max_drawdown ? f : best).name,
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[fund-analysis] Loading fund analysis tools...");

  ctx.tools.register({
    name: "get_fund_info",
    description: "获取基金详细信息。包括净值、规模、基金经理、历史收益、风险指标（夏普比率/最大回撤/波动率）、前十大持仓和行业配置。",
    parameters: {
      type: "object",
      properties: { code: { type: "string", description: "基金代码" } },
      required: ["code"],
    },
    handler: async (args: unknown) => {
      const { code } = args as { code: string };
      return getFundInfo(code);
    },
  });

  ctx.tools.register({
    name: "compare_funds",
    description: "多只基金横向对比，比较收益率、风险指标和规模。",
    parameters: {
      type: "object",
      properties: { codes: { type: "array", items: { type: "string" }, description: "基金代码列表" } },
      required: ["codes"],
    },
    handler: async (args: unknown) => {
      const { codes } = args as { codes: string[] };
      return compareFunds(codes);
    },
  });

  ctx.logger.info("[fund-analysis] 2 fund analysis tools registered");
}
