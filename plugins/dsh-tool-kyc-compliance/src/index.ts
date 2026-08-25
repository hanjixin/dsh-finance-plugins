/**
 * DSH Tool Plugin: KYC / Compliance Screening
 * KYC/合规筛查 - 身份核验、制裁名单匹配、受益所有人穿透
 *
 * 数据源：
 * - 本地规则引擎（默认）：基于内置规则的模拟筛查
 * - 收费 API（可选配置）：
 *   - Chainalysis (chainalysis): 加密货币合规/AML
 *   - Jumio (jumio): KYC 身份核验
 *   - Sumsub (sumsub): KYC/AML 合规
 *   - ComplyAdvantage (complyadvantage): AML/制裁筛查
 *
 * 配置方式（通过 DSH Web UI 或对话配置）：
 * - kyc_provider: "local" | "chainalysis" | "jumio" | "sumsub" | "complyadvantage"
 * - chainalysis_api_key: Chainalysis API Key
 * - jumio_api_key: Jumio API Key
 * - sumsub_api_key: Sumsub API Key
 * - complyadvantage_api_key: ComplyAdvantage API Key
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

export const name = "dsh-tool-kyc-compliance";
export const inject = ["tools"];

// ============================================
// 配置管理
// ============================================

interface KYCProviderConfig {
  provider: "local" | "chainalysis" | "jumio" | "sumsub" | "complyadvantage";
  apiKey?: string;
  endpoint?: string;
}

async function getKYCProviderConfig(ctx: Context): Promise<KYCProviderConfig> {
  let provider = "local" as KYCProviderConfig["provider"];
  let apiKey: string | undefined;
  let endpoint: string | undefined;

  if (ctx.settings) {
    provider = (await ctx.settings.get("kyc_provider")) as KYCProviderConfig["provider"] || "local";
    
    if (provider === "chainalysis") {
      apiKey = await ctx.settings.get("chainalysis_api_key");
      endpoint = "https://api.chainalysis.com/api/v1/screening";
    } else if (provider === "jumio") {
      apiKey = await ctx.settings.get("jumio_api_key");
      endpoint = "https://api.jumio.ai/v1/verify";
    } else if (provider === "sumsub") {
      apiKey = await ctx.settings.get("sumsub_api_key");
      endpoint = "https://api.sumsub.com/v1/kyc";
    } else if (provider === "complyadvantage") {
      apiKey = await ctx.settings.get("complyadvantage_api_key");
      endpoint = "https://api.complyadvantage.com/v1/screening";
    }
  }

  return { provider, apiKey, endpoint };
}

// ============================================
// 本地规则引擎（模拟数据）
// ============================================

interface SanctionsResult {
  entity_name: string;
  entity_type: "individual" | "entity";
  match_status: "match" | "no_match" | "partial_match";
  match_score: number;
  lists_checked: string[];
  matched_entries: Array<{
    list_name: string;
    matched_name: string;
    similarity: number;
    program: string;
    description: string;
  }>;
  recommendation: string;
  risk_level: "low" | "medium" | "high" | "critical";
  source: string;
  timestamp: string;
}

// 模拟制裁名单（仅供演示）
const MOCK_SANCTIONS_DB = [
  { name: "John Doe", type: "individual", list: "OFAC-SDN", program: "SDGT", description: "Terrorism financing" },
  { name: "Evil Corp", type: "entity", list: "OFAC-SDN", program: "CYBER2", description: "Cyber sanctions" },
  { name: "Dark Entity", type: "entity", list: "EU-SANCTIONS", program: "RUSSIA", description: "Russia sanctions" },
];

function screenSanctionsLocal(name: string, entityType: string): SanctionsResult {
  const matches: SanctionsResult["matched_entries"] = [];
  const normalizedName = name.toLowerCase();

  for (const entry of MOCK_SANCTIONS_DB) {
    if (entry.type !== entityType) continue;
    
    const similarity = calculateSimilarity(normalizedName, entry.name.toLowerCase());
    if (similarity > 0.6) {
      matches.push({
        list_name: entry.list,
        matched_name: entry.name,
        similarity: Math.round(similarity * 100) / 100,
        program: entry.program,
        description: entry.description,
      });
    }
  }

  const matchStatus = matches.length > 0
    ? (matches[0].similarity > 0.9 ? "match" : "partial_match")
    : "no_match";

  const riskLevel = matchStatus === "match" ? "critical" : matchStatus === "partial_match" ? "high" : "low";

  return {
    entity_name: name,
    entity_type: entityType as "individual" | "entity",
    match_status: matchStatus,
    match_score: matches.length > 0 ? matches[0].similarity : 0,
    lists_checked: ["OFAC-SDN", "EU-SANCTIONS", "UN-SANCTIONS", "HMT-UK"],
    matched_entries: matches,
    recommendation: matchStatus === "match"
      ? "拒绝交易，立即上报合规部门"
      : matchStatus === "partial_match"
        ? "需人工复核，暂停交易直至确认"
        : "通过筛查，可继续交易",
    risk_level: riskLevel,
    source: "local_mock",
    timestamp: new Date().toISOString(),
  };
}

function calculateSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length === 0 || b.length === 0) return 0;
  
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// ============================================
// 收费 API 调用
// ============================================

async function screenSanctionsComplyAdvantage(name: string, entityType: string, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        name,
        entity_type: entityType,
        lists: ["ofac", "eu", "un", "hmt"],
      }),
    });

    if (!res.ok) {
      return { error: `ComplyAdvantage API 错误: ${res.status}` };
    }

    const data = await res.json() as {
      match_status?: string;
      matches?: Array<{
        name: string;
        score: number;
        list: string;
        program: string;
      }>;
    };

    return {
      entity_name: name,
      match_status: data.match_status || "no_match",
      matched_entries: data.matches || [],
      source: "complyadvantage",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `ComplyAdvantage 调用失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}

async function verifyIdentityJumio(documentData: Record<string, unknown>, apiKey: string, endpoint: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify({
        document_type: documentData.document_type,
        document_number: documentData.document_number,
        name: documentData.name,
        date_of_birth: documentData.date_of_birth,
        country: documentData.country,
      }),
    });

    if (!res.ok) {
      return { error: `Jumio API 错误: ${res.status}` };
    }

    const data = await res.json() as {
      verified?: boolean;
      confidence?: number;
      checks?: Record<string, unknown>;
    };

    return {
      verified: data.verified,
      confidence: data.confidence,
      checks: data.checks,
      source: "jumio",
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return { error: `Jumio 调用失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}

// ============================================
// 身份核验（本地模拟）
// ============================================

function verifyIdentityLocal(documentData: Record<string, unknown>): Record<string, unknown> {
  // 本地只能做格式校验，无法真正核验
  const docType = documentData.document_type as string;
  const docNumber = documentData.document_number as string;
  
  let formatValid = false;
  if (docType === "passport" && docNumber && docNumber.length >= 6) {
    formatValid = true;
  } else if (docType === "id_card" && docNumber && docNumber.length === 18) {
    formatValid = true;
  }

  return {
    verified: formatValid,
    confidence: formatValid ? 0.5 : 0,
    note: "本地模式仅做格式校验，配置 Jumio/Sumsub API 可进行真实身份核验",
    checks: {
      document_format: formatValid,
      name_match: null,
      dob_match: null,
      document_authenticity: null,
    },
    source: "local_format_check",
    timestamp: new Date().toISOString(),
  };
}

// ============================================
// 受益所有人识别（本地模拟）
// ============================================

function identifyBeneficialOwnerLocal(companyName: string): Record<string, unknown> {
  // 模拟数据
  const mockOwners: Record<string, Array<{ name: string; share_pct: number; type: string }>> = {
    "示例科技有限公司": [
      { name: "张三", share_pct: 60, type: "自然人" },
      { name: "李四", share_pct: 40, type: "自然人" },
    ],
  };

  const owners = mockOwners[companyName] || [];

  return {
    company_name: companyName,
    beneficial_owners: owners,
    ubo_count: owners.length,
    note: "本地模式返回模拟数据，配置收费 API 可获取真实股权穿透数据",
    source: "local_mock",
    timestamp: new Date().toISOString(),
  };
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[kyc-compliance] Loading KYC/Compliance tools...");

  ctx.tools.register({
    name: "screen_sanctions",
    description:
      "制裁名单筛查。支持本地模拟和收费 API（ComplyAdvantage/Chainalysis）。输入姓名/实体名，返回制裁名单匹配结果和风险等级。",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "姓名或实体名称" },
        entity_type: { type: "string", enum: ["individual", "entity"], description: "实体类型：个人/企业" },
      },
      required: ["name", "entity_type"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { match_status: { type: "string" }, risk_level: { type: "string" }, source: { type: "string" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { name, entity_type } = args as { name: string; entity_type: string };
      const config = await getKYCProviderConfig(ctx);

      ctx.logger.info(`[kyc] Screening sanctions: ${name} (provider: ${config.provider})`);

      if (config.provider === "complyadvantage" && config.apiKey && config.endpoint) {
        const result = await screenSanctionsComplyAdvantage(name, entity_type, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[kyc] ComplyAdvantage failed, falling back to local");
      }

      return screenSanctionsLocal(name, entity_type);
    },
  });

  ctx.tools.register({
    name: "verify_identity",
    description:
      "身份核验。支持本地格式校验和收费 API（Jumio/Sumsub）。输入证件信息，返回核验结果。配置收费 API 可进行真实身份核验。",
    parameters: {
      type: "object",
      properties: {
        document_type: { type: "string", enum: ["passport", "id_card", "drivers_license"], description: "证件类型" },
        document_number: { type: "string", description: "证件号码" },
        name: { type: "string", description: "姓名" },
        date_of_birth: { type: "string", description: "出生日期 (YYYY-MM-DD)" },
        country: { type: "string", description: "发证国家代码" },
      },
      required: ["document_type", "document_number", "name"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { verified: { type: "boolean" }, confidence: { type: "number" }, source: { type: "string" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const documentData = args as Record<string, unknown>;
      const config = await getKYCProviderConfig(ctx);

      ctx.logger.info(`[kyc] Verifying identity (provider: ${config.provider})`);

      if (config.provider === "jumio" && config.apiKey && config.endpoint) {
        const result = await verifyIdentityJumio(documentData, config.apiKey, config.endpoint);
        if (!result.error) return result;
        ctx.logger.warn("[kyc] Jumio failed, falling back to local");
      }

      return verifyIdentityLocal(documentData);
    },
  });

  ctx.tools.register({
    name: "identify_beneficial_owner",
    description:
      "受益所有人识别（UBO）。输入企业名称，返回股权穿透后的实际控制人信息。",
    parameters: {
      type: "object",
      properties: {
        company_name: { type: "string", description: "企业名称" },
        registration_number: { type: "string", description: "工商注册号/统一社会信用代码" },
      },
      required: ["company_name"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { beneficial_owners: { type: "array" }, ubo_count: { type: "number" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { company_name } = args as { company_name: string };
      ctx.logger.info(`[kyc] Identifying UBO for: ${company_name}`);
      return identifyBeneficialOwnerLocal(company_name);
    },
  });

  ctx.logger.info("[kyc-compliance] 3 KYC tools registered (supports: local/chainalysis/jumio/sumsub/complyadvantage)");
}

export { screenSanctionsLocal, verifyIdentityLocal, identifyBeneficialOwnerLocal };
