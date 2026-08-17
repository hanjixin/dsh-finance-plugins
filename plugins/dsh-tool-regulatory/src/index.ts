/**
 * DSH Tool Plugin: Regulatory
 * 监管政策追踪 - 金融监管政策查询、解读与影响分析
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

export const name = "dsh-tool-regulatory";
export const inject = ["tools"];

interface PolicyRecord {
  id: string;
  title: string;
  issuer: string;
  date: string;
  category: string;
  summary: string;
  impact_sectors: string[];
  impact_level: "high" | "medium" | "low";
  effective_date: string;
  key_points: string[];
}

const POLICY_DB: PolicyRecord[] = [
  {
    id: "P-2024-001",
    title: "关于规范商业银行互联网贷款业务的通知",
    issuer: "中国银保监会",
    date: "2024-01-05",
    category: "银行监管",
    summary: "进一步规范商业银行互联网贷款业务，加强联合贷款管理，控制跨区域经营风险。",
    impact_sectors: ["商业银行", "互联网金融", "消费金融"],
    impact_level: "high",
    effective_date: "2024-07-01",
    key_points: [
      "地方法人银行不得跨注册地辖区开展互联网贷款业务",
      "商业银行与合作机构联合贷款出资比例不得低于30%",
      "建立互联网贷款风险数据模型，加强贷前审查",
    ],
  },
  {
    id: "P-2024-002",
    title: "上市公司信息披露管理办法（修订）",
    issuer: "中国证监会",
    date: "2024-01-15",
    category: "证券监管",
    summary: "修订上市公司信息披露管理办法，强化ESG信息披露要求，完善内幕交易防控机制。",
    impact_sectors: ["上市公司", "证券公司", "基金公司"],
    impact_level: "high",
    effective_date: "2024-05-01",
    key_points: [
      "沪深300成分股须强制披露ESG报告",
      "重大事项信息披露时限缩短至2个交易日",
      "加强内幕信息知情人登记管理",
    ],
  },
  {
    id: "P-2024-003",
    title: "关于加强私募投资基金监管的若干规定",
    issuer: "中国证券投资基金业协会",
    date: "2024-02-01",
    category: "基金监管",
    summary: "加强私募投资基金监管，规范私募基金管理人登记和产品备案，防范系统性风险。",
    impact_sectors: ["私募基金", "创投机构", "资管公司"],
    impact_level: "medium",
    effective_date: "2024-06-01",
    key_points: [
      "私募基金管理人实缴资本不得低于1000万元",
      "单只私募基金投资者人数累计不得超过200人",
      "私募基金须按月向协会报送投资运作信息",
    ],
  },
  {
    id: "P-2024-004",
    title: "金融机构反洗钱和反恐怖融资监督管理办法",
    issuer: "中国人民银行",
    date: "2024-02-15",
    category: "合规监管",
    summary: "完善金融机构反洗钱监管框架，强化客户尽职调查和大额交易报告制度。",
    impact_sectors: ["银行", "证券", "保险", "支付机构"],
    impact_level: "high",
    effective_date: "2024-08-01",
    key_points: [
      "金融机构须建立风险为本的反洗钱内部控制制度",
      "大额交易报告标准调整为人民币5万元以上",
      "强化受益所有人识别要求",
    ],
  },
];

function searchPolicies(query: Record<string, unknown>): Record<string, unknown> {
  let results = [...POLICY_DB];
  if (query.category) results = results.filter(p => p.category === (query.category as string));
  if (query.issuer) results = results.filter(p => p.issuer.includes(query.issuer as string));
  if (query.impact_level) results = results.filter(p => p.impact_level === query.impact_level);
  if (query.sector) results = results.filter(p => p.impact_sectors.includes(query.sector as string));
  return { total: results.length, policies: results };
}

function getPolicyDetail(id: string): Record<string, unknown> {
  const policy = POLICY_DB.find(p => p.id === id);
  if (!policy) return { error: `未找到政策 ${id}`, available_ids: POLICY_DB.map(p => p.id) };
  return policy as unknown as Record<string, unknown>;
}

export function apply(ctx: Context) {
  ctx.logger.info("[regulatory] Loading regulatory tools...");

  ctx.tools.register({
    name: "search_policies",
    description: "搜索金融监管政策。支持按类别（银行/证券/基金/合规）、发布机构、影响程度、受影响行业筛选。",
    parameters: {
      type: "object",
      properties: {
        category: { type: "string", description: "政策类别：银行监管/证券监管/基金监管/合规监管" },
        issuer: { type: "string", description: "发布机构关键词" },
        impact_level: { type: "string", enum: ["high", "medium", "low"], description: "影响程度" },
        sector: { type: "string", description: "受影响行业" },
      },
    },
    handler: async (args: unknown) => searchPolicies(args as Record<string, unknown>),
  });

  ctx.tools.register({
    name: "get_policy_detail",
    description: "获取监管政策详情，包括政策要点、影响分析、生效日期等。",
    parameters: {
      type: "object",
      properties: { id: { type: "string", description: "政策编号" } },
      required: ["id"],
    },
    handler: async (args: unknown) => {
      const { id } = args as { id: string };
      return getPolicyDetail(id);
    },
  });

  ctx.logger.info("[regulatory] 2 regulatory tools registered");
}
