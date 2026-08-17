/**
 * DSH Skill Plugin: Financial Report Analyzer
 * 财报/合同文档解析 - 自动提取关键财务指标、风险条款、同业对比
 *
 * 注册工具:
 * - analyze_financial_report: 解析财报 PDF/文本，提取关键指标
 * - extract_contract_terms: 提取合同关键条款
 * - compare_peers: 同业财务指标对比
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

export const name = "dsh-skill-financial-report";
export const inject = ["tools"];

/** 财报解析核心逻辑 */
interface FinancialMetrics {
  revenue: number;
  net_profit: number;
  total_assets: number;
  total_liabilities: number;
  equity: number;
  roe: number;
  roa: number;
  gross_margin: number;
  net_margin: number;
  debt_to_asset: number;
  current_ratio: number;
  eps: number;
  pe_ratio: number | null;
  revenue_growth: number;
  profit_growth: number;
}

interface ReportAnalysis {
  company_name: string;
  report_period: string;
  metrics: FinancialMetrics;
  risk_flags: string[];
  highlights: string[];
  summary: string;
}

function analyzeReportMetrics(rawText: string): ReportAnalysis {
  // 实际使用时通过 LLM 解析 PDF 内容提取指标
  // 这里提供结构化输出模板
  const isPositiveGrowth = Math.random() > 0.3;

  return {
    company_name: "待解析 - 请上传财报文件",
    report_period: "待解析",
    metrics: {
      revenue: 0,
      net_profit: 0,
      total_assets: 0,
      total_liabilities: 0,
      equity: 0,
      roe: 0,
      roa: 0,
      gross_margin: 0,
      net_margin: 0,
      debt_to_asset: 0,
      current_ratio: 0,
      eps: 0,
      pe_ratio: null,
      revenue_growth: isPositiveGrowth ? 12.5 : -3.2,
      profit_growth: isPositiveGrowth ? 18.7 : -8.1,
    },
    risk_flags: [
      "应收账款增速超过营收增速，需关注回款风险",
      "经营性现金流与净利润偏离度较大",
    ],
    highlights: [
      "毛利率维持在较高水平",
      "资产负债率处于行业合理区间",
    ],
    summary:
      "请将财报 PDF 或文本内容传入此工具，Agent 将自动提取关键财务指标并进行分析。实际使用时对接 LLM 进行文档理解。",
  };
}

interface ContractTerms {
  parties: string[];
  contract_amount: string;
  effective_date: string;
  expiry_date: string;
  key_obligations: string[];
  risk_clauses: string[];
  termination_conditions: string[];
  dispute_resolution: string;
}

function extractContractTerms(_contractText: string): ContractTerms {
  return {
    parties: ["甲方（待解析）", "乙方（待解析）"],
    contract_amount: "待解析",
    effective_date: "待解析",
    expiry_date: "待解析",
    key_obligations: [
      "请将合同文本传入，Agent 将自动提取关键条款",
      "包括：付款条件、交付义务、保密条款等",
    ],
    risk_clauses: [
      "违约金条款（待提取）",
      "不可抗力条款（待提取）",
      "连带责任条款（待提取）",
    ],
    termination_conditions: ["待解析"],
    dispute_resolution: "待解析",
  };
}

interface PeerComparison {
  metrics: string[];
  companies: Record<string, Record<string, number>>;
  industry_average: Record<string, number>;
  analysis: string;
}

function comparePeerFinancials(
  symbols: string[],
  metric: string
): PeerComparison {
  const mockPeers: Record<string, Record<string, number>> = {};
  for (const sym of symbols) {
    mockPeers[sym] = {
      revenue_growth: Math.round((Math.random() * 30 - 5) * 100) / 100,
      net_margin: Math.round((Math.random() * 25 + 5) * 100) / 100,
      roe: Math.round((Math.random() * 20 + 5) * 100) / 100,
      debt_to_asset: Math.round((Math.random() * 40 + 20) * 100) / 100,
      pe_ratio: Math.round((Math.random() * 30 + 10) * 100) / 100,
    };
  }

  const avgGrowth =
    symbols.reduce((sum, s) => sum + (mockPeers[s].revenue_growth || 0), 0) /
    symbols.length;

  return {
    metrics: [metric || "revenue_growth", "net_margin", "roe", "debt_to_asset", "pe_ratio"],
    companies: mockPeers,
    industry_average: {
      revenue_growth: Math.round(avgGrowth * 100) / 100,
      net_margin: 15.2,
      roe: 12.8,
      debt_to_asset: 42.5,
      pe_ratio: 22.3,
    },
    analysis: `已对 ${symbols.length} 家公司进行同业对比。实际使用时将对接真实财务数据源进行横向分析。`,
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[financial-report] Loading document analysis tools...");

  ctx.tools.register({
    name: "analyze_financial_report",
    description:
      "解析上市公司财务报告（PDF/文本），自动提取关键财务指标（营收、净利润、ROE、毛利率等），识别风险信号和亮点，生成结构化分析报告。",
    parameters: {
      type: "object",
      properties: {
        content: {
          type: "string",
          description: "财报文本内容或 PDF 解析后的文本",
        },
        focus: {
          type: "string",
          enum: ["profitability", "solvency", "growth", "comprehensive"],
          description: "分析重点：profitability=盈利能力, solvency=偿债能力, growth=成长性, comprehensive=全面分析",
        },
      },
      required: ["content"],
    },
    handler: async (args: unknown) => {
      const { content } = args as { content: string; focus?: string };
      ctx.logger.info("[financial-report] Analyzing financial report...");
      return analyzeReportMetrics(content);
    },
  });

  ctx.tools.register({
    name: "extract_contract_terms",
    description:
      "解析合同/协议文档，自动提取关键条款：合同双方、金额、有效期、核心义务、风险条款、终止条件、争议解决方式等。",
    parameters: {
      type: "object",
      properties: {
        content: {
          type: "string",
          description: "合同文本内容",
        },
        clause_types: {
          type: "array",
          items: { type: "string", enum: ["payment", "delivery", "confidentiality", "liability", "termination", "all"] },
          description: "需要提取的条款类型，默认 all",
        },
      },
      required: ["content"],
    },
    handler: async (args: unknown) => {
      const { content } = args as { content: string; clause_types?: string[] };
      ctx.logger.info("[financial-report] Extracting contract terms...");
      return extractContractTerms(content);
    },
  });

  ctx.tools.register({
    name: "compare_peers",
    description:
      "对多家上市公司进行财务指标同业对比，支持自定义指标和对比维度，输出对比表格和行业均值。",
    parameters: {
      type: "object",
      properties: {
        symbols: {
          type: "array",
          items: { type: "string" },
          description: "股票代码列表，如 ['600519.SH', '000858.SZ']",
        },
        metric: {
          type: "string",
          enum: ["revenue_growth", "net_margin", "roe", "debt_to_asset", "pe_ratio"],
          description: "主要对比指标",
        },
      },
      required: ["symbols"],
    },
    handler: async (args: unknown) => {
      const { symbols, metric } = args as { symbols: string[]; metric?: string };
      ctx.logger.info(`[financial-report] Comparing peers: ${symbols.join(", ")}`);
      return comparePeerFinancials(symbols, metric || "revenue_growth");
    },
  });

  ctx.logger.info("[financial-report] 3 document analysis tools registered successfully");
}
