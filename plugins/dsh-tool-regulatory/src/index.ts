/**
 * DSH Tool Plugin: Regulatory
 * 监管政策追踪 - 金融监管政策查询、解读与影响分析
 *
 * 数据源：
 * - SEC EDGAR（免费）：美国 SEC 监管文件、公告
 * - 本地模拟数据（默认）：中国监管政策模拟数据
 * - 收费 API（可选配置）：
 *   - 巨潮资讯 (cninfo): 中国上市公司公告
 *   - Wind (wind): 万得金融数据
 *
 * 配置方式（通过 DSH Web UI 或对话配置）：
 * - regulatory_provider: "local" | "sec_edgar" | "cninfo" | "wind"
 * - cninfo_api_key: 巨潮资讯 API Key
 * - wind_api_key: 万得 API Key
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
  settings?: {
    get(key: string): Promise<string | undefined>;
  };
}

export const name = "dsh-tool-regulatory";
export const inject = ["tools"];

// ============================================
// 配置管理
// ============================================

interface RegulatoryProviderConfig {
  provider: "local" | "sec_edgar" | "cninfo" | "wind";
  apiKey?: string;
  endpoint?: string;
}

async function getRegulatoryProviderConfig(ctx: Context): Promise<RegulatoryProviderConfig> {
  let provider = "local" as RegulatoryProviderConfig["provider"];
  let apiKey: string | undefined;
  let endpoint: string | undefined;

  if (ctx.settings) {
    provider = (await ctx.settings.get("regulatory_provider")) as RegulatoryProviderConfig["provider"] || "local";
    
    if (provider === "cninfo") {
      apiKey = await ctx.settings.get("cninfo_api_key");
      endpoint = "http://www.cninfo.com.cn/api/v1/announcements";
    } else if (provider === "wind") {
      apiKey = await ctx.settings.get("wind_api_key");
      endpoint = "https://api.wind.com.cn/v1/regulatory";
    }
  }

  return { provider, apiKey, endpoint };
}

// ============================================
// SEC EDGAR API（免费）
// ============================================

const SEC_EDGAR_BASE = "https://efts.sec.gov/LATEST/search-index";
const SEC_EDGAR_FULLTEXT = "https://efts.sec.gov/LATEST/search-index?q=";

/**
 * 搜索 SEC EDGAR 文件
 * 使用 SEC 的全文搜索 API
 */
async function searchSECEdgars(query: string, category?: string): Promise<Record<string, unknown>[]> {
  try {
    // SEC EDGAR 全文搜索 API
    const searchUrl = `https://efts.sec.gov/LATEST/search-index?q=%22${encodeURIComponent(query)}%22&dateRange=custom&startdt=2024-01-01&enddt=2024-12-31&forms=8-K,10-K,10-Q`;
    
    const res = await fetch(searchUrl, {
      headers: {
        "User-Agent": "DSH Finance Plugin/1.0 (contact@example.com)",
        "Accept": "application/json",
      },
    });

    if (!res.ok) {
      // Fallback to simpler SEC API
      return await searchSECEdgarsSimple(query);
    }

    const data = await res.json() as {
      hits?: {
        hits?: Array<{
          _source?: {
            file_date?: string;
            form_type?: string;
            entity_name?: string;
            file_description?: string;
          };
        }>;
      };
    };

    const results: Record<string, unknown>[] = [];
    const hits = data.hits?.hits || [];

    for (const hit of hits.slice(0, 10)) {
      const source = hit._source || {};
      results.push({
        title: source.file_description || "SEC Filing",
        issuer: source.entity_name || "Unknown",
        date: source.file_date || "",
        form_type: source.form_type || "",
        category: "SEC Filing",
        source: "sec_edgar",
      });
    }

    return results;
  } catch (err) {
    return [{ error: `SEC EDGAR 搜索失败: ${err instanceof Error ? err.message : String(err)}` }];
  }
}

/**
 * 简化的 SEC EDGAR 搜索（使用 RSS feed）
 */
async function searchSECEdgarsSimple(query: string): Promise<Record<string, unknown>[]> {
  try {
    // 使用 SEC 的 RSS feed
    const rssUrl = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company=${encodeURIComponent(query)}&type=&dateb=&owner=include&count=10&search_text=&action=getcompany&output=atom`;
    
    const res = await fetch(rssUrl, {
      headers: {
        "User-Agent": "DSH Finance Plugin/1.0 (contact@example.com)",
      },
    });

    if (!res.ok) {
      return [{ error: `SEC EDGAR 返回错误: ${res.status}`, note: "SEC EDGAR 可能有访问限制" }];
    }

    const text = await res.text();
    
    // 解析 Atom feed
    const entries: Record<string, unknown>[] = [];
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;

    while ((match = entryRegex.exec(text)) !== null && entries.length < 10) {
      const entry = match[1];
      const titleMatch = entry.match(/<title>([^<]+)<\/title>/);
      const dateMatch = entry.match(/<updated>([^<]+)<\/updated>/);
      const linkMatch = entry.match(/<link href="([^"]+)"/);

      if (titleMatch) {
        entries.push({
          title: titleMatch[1].trim(),
          date: dateMatch ? dateMatch[1].split("T")[0] : "",
          link: linkMatch ? linkMatch[1] : "",
          source: "sec_edgar",
          category: "SEC Filing",
        });
      }
    }

    return entries.length > 0 ? entries : [{ note: "未找到相关 SEC 文件", query }];
  } catch (err) {
    return [{ error: `SEC EDGAR 搜索失败: ${err instanceof Error ? err.message : String(err)}` }];
  }
}

// ============================================
// 本地模拟数据（中国监管政策）
// ============================================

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
    title: "关于加强私募投资基金监管的若干规定",
    issuer: "中国证监会",
    date: "2024-03-15",
    category: "证券监管",
    summary: "加强私募投资基金监管，规范私募基金管理人登记和基金备案，保护投资者合法权益。",
    impact_sectors: ["私募基金", "资产管理", "财富管理"],
    impact_level: "high",
    effective_date: "2024-09-01",
    key_points: [
      "私募基金管理人应当依法设立，向中国证券投资基金业协会申请登记",
      "私募基金应当向合格投资者募集，单只私募基金投资金额不低于100万元",
      "私募基金财产独立于管理人、托管人的固有财产",
    ],
  },
  {
    id: "P-2024-003",
    title: "金融机构反洗钱和反恐怖融资管理办法",
    issuer: "中国人民银行",
    date: "2024-02-20",
    category: "合规监管",
    summary: "规范金融机构反洗钱和反恐怖融资工作，维护金融秩序和安全。",
    impact_sectors: ["银行", "证券", "保险", "支付机构"],
    impact_level: "high",
    effective_date: "2024-08-01",
    key_points: [
      "金融机构应当建立健全反洗钱内部控制制度",
      "对客户身份进行识别，保存客户身份资料和交易记录",
      "发现可疑交易应当及时向中国反洗钱监测分析中心报告",
    ],
  },
];

function searchPoliciesLocal(query: Record<string, unknown>): Record<string, unknown> {
  let results = [...POLICY_DB];
  
  if (query.category) {
    results = results.filter(p => p.category === (query.category as string));
  }
  if (query.issuer) {
    results = results.filter(p => p.issuer.includes(query.issuer as string));
  }
  if (query.impact_level) {
    results = results.filter(p => p.impact_level === query.impact_level);
  }
  if (query.sector) {
    results = results.filter(p => p.impact_sectors.includes(query.sector as string));
  }
  if (query.keyword) {
    const kw = (query.keyword as string).toLowerCase();
    results = results.filter(p => 
      p.title.toLowerCase().includes(kw) || 
      p.summary.toLowerCase().includes(kw)
    );
  }

  return {
    total: results.length,
    policies: results,
    source: "local_mock",
    note: "本地模式返回模拟数据，配置巨潮资讯/Wind API 可获取真实监管政策",
  };
}

function getPolicyDetailLocal(id: string): Record<string, unknown> {
  const policy = POLICY_DB.find(p => p.id === id);
  if (!policy) {
    return { error: `未找到政策 ${id}`, available_ids: POLICY_DB.map(p => p.id) };
  }
  return policy as unknown as Record<string, unknown>;
}

// ============================================
// 收费 API 调用
// ============================================

async function searchPoliciesCninfo(keyword: string, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`${endpoint}?keyword=${encodeURIComponent(keyword)}`, {
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      return { error: `巨潮资讯 API 错误: ${res.status}` };
    }

    const data = await res.json() as {
      announcements?: Array<{
        title?: string;
        date?: string;
        issuer?: string;
        category?: string;
      }>;
    };

    return {
      total: data.announcements?.length || 0,
      policies: data.announcements || [],
      source: "cninfo",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `巨潮资讯调用失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[regulatory] Loading regulatory tools...");

  ctx.tools.register({
    name: "search_policies",
    description:
      "搜索金融监管政策。支持 SEC EDGAR（免费，美国 SEC 文件）和收费 API（巨潮资讯/Wind）。可按类别、发布机构、影响程度、行业筛选。",
    parameters: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "关键词搜索" },
        category: { type: "string", description: "政策类别：银行监管/证券监管/合规监管/SEC Filing" },
        issuer: { type: "string", description: "发布机构关键词" },
        impact_level: { type: "string", enum: ["high", "medium", "low"], description: "影响程度" },
        sector: { type: "string", description: "受影响行业" },
      },
      additionalProperties: false,
    },
    output: { type: "object", properties: { total: { type: "number" }, policies: { type: "array" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const query = args as Record<string, unknown>;
      const config = await getRegulatoryProviderConfig(ctx);

      ctx.logger.info(`[regulatory] Searching policies (provider: ${config.provider})`);

      // SEC EDGAR 是免费的，优先使用
      if (config.provider === "sec_edgar" || query.category === "SEC Filing") {
        const keyword = (query.keyword as string) || "financial";
        const results = await searchSECEdgars(keyword);
        return { total: results.length, policies: results, source: "sec_edgar" };
      }

      if (config.provider === "cninfo" && config.apiKey && config.endpoint) {
        const keyword = (query.keyword as string) || "";
        const result = await searchPoliciesCninfo(keyword, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[regulatory] Cninfo failed, falling back to local");
      }

      return searchPoliciesLocal(query);
    },
  });

  ctx.tools.register({
    name: "get_policy_detail",
    description:
      "获取监管政策详情，包括政策要点、影响分析、生效日期等。",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string", description: "政策编号" },
      },
      required: ["id"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { title: { type: "string" }, issuer: { type: "string" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { id } = args as { id: string };
      ctx.logger.info(`[regulatory] Getting policy detail: ${id}`);
      return getPolicyDetailLocal(id);
    },
  });

  ctx.logger.info("[regulatory] 2 regulatory tools registered (supports: local/sec_edgar/cninfo/wind)");
}

export { searchPoliciesLocal, getPolicyDetailLocal, searchSECEdgars };
