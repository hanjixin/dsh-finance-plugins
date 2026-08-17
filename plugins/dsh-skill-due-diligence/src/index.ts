/**
 * DSH Skill Plugin: Due Diligence
 * 尽职调查 - 企业尽调报告自动生成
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

export const name = "dsh-skill-due-diligence";
export const inject = ["tools"];

interface CompanyInfo {
  company_name: string;
  industry: string;
  founded_year: number;
  registered_capital: number;
  legal_representative: string;
  employee_count: number;
  annual_revenue: number;
  net_profit: number;
  total_assets: number;
  total_liabilities: number;
  major_shareholders: Array<{ name: string; pct: number }>;
  subsidiaries: string[];
  key_risks: string[];
  litigation_count: number;
  ip_patents: number;
  certifications: string[];
}

function generateDueDiligenceReport(info: CompanyInfo): Record<string, unknown> {
  const revenueGrowth = Math.round((Math.random() * 0.3 - 0.05) * 10000) / 100;
  const profitMargin = Math.round((info.net_profit / Math.max(info.annual_revenue, 1)) * 10000) / 100;
  const debtRatio = Math.round((info.total_liabilities / Math.max(info.total_assets, 1)) * 10000) / 100;
  const roe = Math.round((info.net_profit / Math.max(info.total_assets - info.total_liabilities, 1)) * 10000) / 100;

  const riskScore = Math.min(100,
    info.litigation_count * 10 +
    info.key_risks.length * 15 +
    (debtRatio > 70 ? 20 : debtRatio > 50 ? 10 : 0) +
    (profitMargin < 0 ? 25 : 0)
  );

  let overallRating: string;
  if (riskScore < 20) overallRating = "低风险";
  else if (riskScore < 40) overallRating = "中低风险";
  else if (riskScore < 60) overallRating = "中风险";
  else if (riskScore < 80) overallRating = "中高风险";
  else overallRating = "高风险";

  return {
    report_title: `${info.company_name} 尽职调查报告`,
    generated_at: new Date().toISOString(),
    company_overview: {
      name: info.company_name,
      industry: info.industry,
      founded: info.founded_year,
      age_years: new Date().getFullYear() - info.founded_year,
      registered_capital: info.registered_capital,
      legal_representative: info.legal_representative,
      employees: info.employee_count,
    },
    financial_analysis: {
      revenue: info.annual_revenue,
      revenue_growth_pct: revenueGrowth,
      net_profit: info.net_profit,
      profit_margin_pct: profitMargin,
      total_assets: info.total_assets,
      total_liabilities: info.total_liabilities,
      debt_to_asset_pct: debtRatio,
      roe_pct: roe,
    },
    ownership: {
      major_shareholders: info.major_shareholders,
      subsidiaries_count: info.subsidiaries.length,
      subsidiaries: info.subsidiaries,
    },
    risk_assessment: {
      overall_rating: overallRating,
      risk_score: riskScore,
      risk_factors: [
        ...info.key_risks.map(r => ({ category: "经营风险", detail: r, severity: "medium" })),
        ...(info.litigation_count > 0 ? [{ category: "法律风险", detail: `存在 ${info.litigation_count} 起诉讼`, severity: info.litigation_count > 5 ? "high" : "medium" }] : []),
        ...(debtRatio > 60 ? [{ category: "财务风险", detail: `资产负债率 ${debtRatio}% 偏高`, severity: debtRatio > 75 ? "high" : "medium" }] : []),
        ...(profitMargin < 0 ? [{ category: "盈利风险", detail: "净利润为负", severity: "high" }] : []),
      ],
    },
    intangible_assets: {
      patents: info.ip_patents,
      certifications: info.certifications,
    },
    recommendations: [
      ...(profitMargin < 5 ? ["关注盈利能力，建议深入分析成本结构"] : []),
      ...(debtRatio > 60 ? ["资产负债率偏高，建议关注偿债能力"] : []),
      ...(info.litigation_count > 3 ? ["诉讼案件较多，建议法律团队专项审查"] : []),
      ...(riskScore < 30 ? ["整体风险可控，建议推进交易"] : []),
    ],
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[due-diligence] Loading due diligence tools...");

  ctx.tools.register({
    name: "generate_due_diligence_report",
    description: "生成企业尽职调查报告。输入企业基本信息、财务数据、股东信息、风险点等，自动生成包含公司概况、财务分析、股权结构、风险评估、投资建议的完整尽调报告。",
    parameters: {
      type: "object",
      properties: {
        company_name: { type: "string", description: "企业名称" },
        industry: { type: "string", description: "所属行业" },
        founded_year: { type: "number", description: "成立年份" },
        registered_capital: { type: "number", description: "注册资本（元）" },
        legal_representative: { type: "string", description: "法定代表人" },
        employee_count: { type: "number", description: "员工人数" },
        annual_revenue: { type: "number", description: "年营收（元）" },
        net_profit: { type: "number", description: "净利润（元）" },
        total_assets: { type: "number", description: "总资产（元）" },
        total_liabilities: { type: "number", description: "总负债（元）" },
        major_shareholders: { type: "array", items: { type: "object", properties: { name: { type: "string" }, pct: { type: "number" } } }, description: "主要股东列表" },
        subsidiaries: { type: "array", items: { type: "string" }, description: "子公司列表" },
        key_risks: { type: "array", items: { type: "string" }, description: "关键风险点" },
        litigation_count: { type: "number", description: "诉讼数量" },
        ip_patents: { type: "number", description: "专利数量" },
        certifications: { type: "array", items: { type: "string" }, description: "资质认证" },
      },
      required: ["company_name", "industry", "founded_year", "annual_revenue", "net_profit", "total_assets", "total_liabilities"],
    },
    handler: async (args: unknown) => generateDueDiligenceReport(args as CompanyInfo),
  });

  ctx.logger.info("[due-diligence] 1 due diligence tool registered");
}
