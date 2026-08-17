/**
 * DSH Tool Plugin: Tax
 * 税务计算与筹划 - 个税计算、企业所得税、税务筹划建议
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

export const name = "dsh-tool-tax";
export const inject = ["tools"];

// 中国个人所得税税率表（综合所得）
const TAX_BRACKETS = [
  { min: 0, max: 36000, rate: 0.03, deduction: 0 },
  { min: 36000, max: 144000, rate: 0.10, deduction: 2520 },
  { min: 144000, max: 300000, rate: 0.20, deduction: 16920 },
  { min: 300000, max: 420000, rate: 0.25, deduction: 31920 },
  { min: 420000, max: 660000, rate: 0.30, deduction: 52920 },
  { min: 660000, max: 960000, rate: 0.35, deduction: 85920 },
  { min: 960000, max: Infinity, rate: 0.45, deduction: 181920 },
];

function calculatePersonalIncomeTax(params: {
  annual_income: number;
  social_insurance?: number;
  special_deductions?: number;
  other_deductions?: number;
}): Record<string, unknown> {
  const { annual_income, social_insurance = 0, special_deductions = 0, other_deductions = 0 } = params;
  const basicDeduction = 60000; // 6万/年
  const taxableIncome = Math.max(0, annual_income - basicDeduction - social_insurance - special_deductions - other_deductions);

  let tax = 0;
  let bracket = TAX_BRACKETS[0];
  for (const b of TAX_BRACKETS) {
    if (taxableIncome > b.min) {
      bracket = b;
      tax = taxableIncome * b.rate - b.deduction;
    }
  }
  tax = Math.max(0, Math.round(tax * 100) / 100);

  const effectiveRate = annual_income > 0 ? Math.round((tax / annual_income) * 10000) / 100 : 0;
  const afterTaxIncome = Math.round((annual_income - tax) * 100) / 100;

  return {
    annual_income,
    deductions: {
      basic: basicDeduction,
      social_insurance: social_insurance,
      special: special_deductions,
      other: other_deductions,
      total: basicDeduction + social_insurance + special_deductions + other_deductions,
    },
    taxable_income: Math.round(taxableIncome * 100) / 100,
    tax_bracket: `${Math.round(bracket.rate * 100)}%`,
    annual_tax: tax,
    monthly_tax_avg: Math.round((tax / 12) * 100) / 100,
    effective_tax_rate: `${effectiveRate}%`,
    after_tax_income: afterTaxIncome,
    monthly_after_tax: Math.round((afterTaxIncome / 12) * 100) / 100,
  };
}

function calculateCorporateIncomeTax(params: {
  annual_revenue: number;
  deductible_expenses: number;
  tax_adjustments?: number;
  is_small_profit?: boolean;
  is_high_tech?: boolean;
}): Record<string, unknown> {
  const { annual_revenue, deductible_expenses, tax_adjustments = 0, is_small_profit = false, is_high_tech = false } = params;
  const taxableIncome = Math.max(0, annual_revenue - deductible_expenses + tax_adjustments);

  let rate = 0.25; // 标准税率
  let actualTax = 0;
  let policy = "标准税率 25%";

  if (is_small_profit && taxableIncome <= 3000000) {
    // 小型微利企业优惠
    if (taxableIncome <= 1000000) {
      actualTax = taxableIncome * 0.25 * 0.2; // 实际5%
      policy = "小型微利企业优惠（应纳税所得额≤100万，实际税率5%）";
    } else {
      actualTax = 1000000 * 0.25 * 0.2 + (taxableIncome - 1000000) * 0.25 * 0.5; // 超100万部分实际10%
      policy = "小型微利企业优惠（100万以内5%，超出部分10%）";
    }
    rate = actualTax / Math.max(taxableIncome, 1);
  } else if (is_high_tech) {
    rate = 0.15;
    actualTax = taxableIncome * rate;
    policy = "高新技术企业优惠税率 15%";
  } else {
    actualTax = taxableIncome * rate;
  }

  actualTax = Math.round(actualTax * 100) / 100;

  return {
    annual_revenue,
    deductible_expenses,
    tax_adjustments,
    taxable_income: Math.round(taxableIncome * 100) / 100,
    tax_rate: `${Math.round(rate * 100)}%`,
    tax_policy: policy,
    income_tax: actualTax,
    after_tax_profit: Math.round((taxableIncome - actualTax) * 100) / 100,
    effective_rate: `${Math.round((actualTax / Math.max(annual_revenue, 1)) * 10000) / 100}%`,
  };
}

function getTaxPlanningAdvice(params: {
  income_type: "salary" | "freelance" | "business" | "investment";
  annual_amount: number;
}): Record<string, unknown> {
  const { income_type, annual_amount } = params;
  const advices: Record<string, string[]> = {
    salary: [
      "充分利用专项附加扣除（子女教育、继续教育、大病医疗、住房贷款利息、住房租金、赡养老人）",
      "合理利用年终奖单独计税vs并入综合所得的选择，测算最优方案",
      "考虑企业年金/职业年金缴费（税前扣除限额为工资4%）",
      "个人养老金账户每年可税前扣除12000元",
    ],
    freelance: [
      "考虑注册个体工商户，享受核定征收优惠",
      "合理归集经营成本（办公、差旅、设备等），降低应纳税所得额",
      "年应纳税所得额≤100万部分可享受小型微利企业优惠",
      "增值税小规模纳税人季度销售额≤30万免征增值税",
    ],
    business: [
      "申请高新技术企业认定，企业所得税降至15%",
      "研发费用加计扣除（100%加计扣除比例）",
      "固定资产加速折旧政策",
      "合理利用税收洼地/产业园区财政返还政策",
    ],
    investment: [
      "持有上市公司股票超过1年，股息红利免征个人所得税",
      "国债利息收入免征个人所得税",
      "利用个人养老金账户投资，享受税前扣除",
      "合理配置公募基金vs私募基金，注意税务差异",
    ],
  };

  return {
    income_type,
    annual_amount,
    estimated_tax: Math.round(annual_amount * 0.2 * 100) / 100, // 粗略估算
    planning_tips: advices[income_type] || [],
    disclaimer: "以上建议仅供参考，具体税务筹划请咨询专业税务师",
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[tax] Loading tax tools...");

  ctx.tools.register({
    name: "calculate_personal_income_tax",
    description: "计算中国个人所得税（综合所得）。输入年收入、社保、专项附加扣除等，返回应纳税额、实际税率和税后收入。",
    parameters: {
      type: "object",
      properties: {
        annual_income: { type: "number", description: "年收入（元）" },
        social_insurance: { type: "number", description: "年度社保公积金个人缴纳（元）" },
        special_deductions: { type: "number", description: "专项附加扣除合计（元/年）" },
        other_deductions: { type: "number", description: "其他扣除（元）" },
      },
      required: ["annual_income"],
    },
    handler: async (args: unknown) => calculatePersonalIncomeTax(args as Parameters<typeof calculatePersonalIncomeTax>[0]),
  });

  ctx.tools.register({
    name: "calculate_corporate_income_tax",
    description: "计算企业所得税。支持标准税率(25%)、小型微利企业优惠、高新技术企业优惠(15%)。",
    parameters: {
      type: "object",
      properties: {
        annual_revenue: { type: "number", description: "年营收（元）" },
        deductible_expenses: { type: "number", description: "可扣除费用（元）" },
        tax_adjustments: { type: "number", description: "纳税调整额（元）" },
        is_small_profit: { type: "boolean", description: "是否为小型微利企业" },
        is_high_tech: { type: "boolean", description: "是否为高新技术企业" },
      },
      required: ["annual_revenue", "deductible_expenses"],
    },
    handler: async (args: unknown) => calculateCorporateIncomeTax(args as Parameters<typeof calculateCorporateIncomeTax>[0]),
  });

  ctx.tools.register({
    name: "get_tax_planning_advice",
    description: "获取税务筹划建议。根据收入类型（工资/自由职业/企业经营/投资）和金额，给出合法节税建议。",
    parameters: {
      type: "object",
      properties: {
        income_type: { type: "string", enum: ["salary", "freelance", "business", "investment"], description: "收入类型" },
        annual_amount: { type: "number", description: "年度金额（元）" },
      },
      required: ["income_type", "annual_amount"],
    },
    handler: async (args: unknown) => getTaxPlanningAdvice(args as Parameters<typeof getTaxPlanningAdvice>[0]),
  });

  ctx.logger.info("[tax] 3 tax tools registered");
}
