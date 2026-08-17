/**
 * DSH Tool Plugin: KYC / Compliance Screening
 * KYC/合规筛查 - 身份核验、制裁名单匹配、受益所有人穿透
 *
 * 注册工具:
 * - screen_sanctions: 制裁名单筛查
 * - verify_identity: 身份核验
 * - identify_beneficial_owner: 受益所有人识别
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

export const name = "dsh-tool-kyc-compliance";
export const inject = ["tools"];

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
  timestamp: string;
}

function screenSanctionsList(
  name: string,
  entityType: string
): SanctionsResult {
  // 模拟制裁名单筛查（实际使用时对接 OFAC SDN / UN 制裁名单 API）
  const mockSanctionsDb = [
    { name: "Entity X Corp", list: "OFAC-SDN", program: "SDGT", type: "entity" },
    { name: "John Doe", list: "OFAC-SDN", program: "IRAN", type: "individual" },
    { name: "Dark Finance Ltd", list: "EU-SANCTIONS", program: "RUSSIA", type: "entity" },
  ];

  const matched = mockSanctionsDb.filter(
    (entry) =>
      entry.name.toLowerCase().includes(name.toLowerCase()) ||
      name.toLowerCase().includes(entry.name.toLowerCase())
  );

  const listsChecked = ["OFAC-SDN", "UN-SANCTIONS", "EU-SANCTIONS", "HMT-UK"];

  if (matched.length > 0) {
    return {
      entity_name: name,
      entity_type: entityType as "individual" | "entity",
      match_status: "match",
      match_score: 0.95,
      lists_checked: listsChecked,
      matched_entries: matched.map((m) => ({
        list_name: m.list,
        matched_name: m.name,
        similarity: 0.95,
        program: m.program,
        description: `在 ${m.list} 名单中匹配到 "${m.name}"`,
      })),
      recommendation: "命中制裁名单，建议立即冻结相关交易并上报合规部门",
      timestamp: new Date().toISOString(),
    };
  }

  return {
    entity_name: name,
    entity_type: entityType as "individual" | "entity",
    match_status: "no_match",
    match_score: 0,
    lists_checked: listsChecked,
    matched_entries: [],
    recommendation: "未命中任何制裁名单，可正常开展业务",
    timestamp: new Date().toISOString(),
  };
}

interface IdentityVerification {
  id_number: string;
  name: string;
  verification_status: "verified" | "unverified" | "partial";
  checks: Array<{
    check_type: string;
    status: "pass" | "fail" | "unavailable";
    detail: string;
  }>;
  risk_level: "low" | "medium" | "high";
  timestamp: string;
}

function verifyIdentity(
  name: string,
  idNumber: string,
  idType: string
): IdentityVerification {
  // 模拟身份核验（实际使用时对接公安/运营商数据源）
  const checks: IdentityVerification["checks"] = [
    {
      check_type: "id_format",
      status: "pass",
      detail: `${idType} 号码格式校验通过`,
    },
    {
      check_type: "name_id_match",
      status: "pass",
      detail: "姓名与证件号码匹配",
    },
    {
      check_type: "phone_verification",
      status: "pass",
      detail: "手机号实名认证一致",
    },
    {
      check_type: "face_recognition",
      status: "unavailable",
      detail: "未提供人脸照片，跳过人脸识别",
    },
    {
      check_type: "blacklist_check",
      status: "pass",
      detail: "未命中内部风险名单",
    },
  ];

  const failCount = checks.filter((c) => c.status === "fail").length;
  const unavailableCount = checks.filter((c) => c.status === "unavailable").length;

  let status: IdentityVerification["verification_status"];
  let riskLevel: IdentityVerification["risk_level"];

  if (failCount > 0) {
    status = "unverified";
    riskLevel = "high";
  } else if (unavailableCount > 1) {
    status = "partial";
    riskLevel = "medium";
  } else {
    status = "verified";
    riskLevel = "low";
  }

  return {
    id_number: idNumber.replace(/^(.{4})(.*)(.{4})$/, "$1****$3"),
    name: name.charAt(0) + "*".repeat(name.length - 1),
    verification_status: status,
    checks,
    risk_level: riskLevel,
    timestamp: new Date().toISOString(),
  };
}

interface BeneficialOwner {
  company_name: string;
  ownership_chain: Array<{
    entity: string;
    entity_type: "individual" | "company";
    shareholding: number;
    is_beneficial: boolean;
  }>;
  beneficial_owners: Array<{
    name: string;
    total_interest: number;
    control_path: string;
  }>;
  complexity_score: number;
  risk_notes: string[];
}

function identifyBeneficialOwner(
  companyName: string,
  _structure?: string
): BeneficialOwner {
  // 模拟股权穿透（实际使用时对接工商数据 API）
  return {
    company_name: companyName,
    ownership_chain: [
      { entity: "A 控股有限公司", entity_type: "company", shareholding: 60, is_beneficial: false },
      { entity: "张三", entity_type: "individual", shareholding: 45, is_beneficial: true },
      { entity: "B 投资有限公司", entity_type: "company", shareholding: 15, is_beneficial: false },
      { entity: "李四", entity_type: "individual", shareholding: 30, is_beneficial: true },
      { entity: "王五", entity_type: "individual", shareholding: 40, is_beneficial: true },
    ],
    beneficial_owners: [
      {
        name: "张三",
        total_interest: 27.0,
        control_path: `${companyName} ← A控股(60%) ← 张三(45%)`,
      },
      {
        name: "李四",
        total_interest: 18.0,
        control_path: `${companyName} ← A控股(60%) ← 李四(30%)`,
      },
      {
        name: "王五",
        total_interest: 40.0,
        control_path: `${companyName} ← 王五(40%) 直接持股`,
      },
    ],
    complexity_score: 0.6,
    risk_notes: [
      "股权结构存在多层嵌套，建议进一步核实实际控制人",
      "受益所有人持股比例分散，需关注一致行动人可能性",
    ],
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[kyc-compliance] Loading KYC & compliance tools...");

  ctx.tools.register({
    name: "screen_sanctions",
    description:
      "对个人或实体进行制裁名单筛查。对接 OFAC SDN、联合国制裁名单、欧盟制裁名单、英国 HMT 名单等，返回匹配结果和建议。",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "个人姓名或实体名称" },
        entity_type: {
          type: "string",
          enum: ["individual", "entity"],
          description: "实体类型：individual=个人, entity=机构/公司",
        },
        id_number: { type: "string", description: "证件号码（可选，提高匹配精度）" },
        country: { type: "string", description: "国家/地区代码（可选）" },
      },
      required: ["name", "entity_type"],
    },
    handler: async (args: unknown) => {
      const { name, entity_type } = args as { name: string; entity_type: string };
      ctx.logger.info(`[kyc-compliance] Screening: ${name} (${entity_type})`);
      return screenSanctionsList(name, entity_type);
    },
  });

  ctx.tools.register({
    name: "verify_identity",
    description:
      "进行身份核验。支持身份证、护照等证件的格式校验、姓名匹配、手机号实名认证、人脸比对等。输出核验状态和风险等级。",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "姓名" },
        id_number: { type: "string", description: "证件号码" },
        id_type: {
          type: "string",
          enum: ["id_card", "passport", "business_license"],
          description: "证件类型",
        },
        phone: { type: "string", description: "手机号（可选，用于实名认证）" },
      },
      required: ["name", "id_number", "id_type"],
    },
    handler: async (args: unknown) => {
      const { name, id_number, id_type } = args as {
        name: string;
        id_number: string;
        id_type: string;
      };
      ctx.logger.info(`[kyc-compliance] Verifying identity: ${name}`);
      return verifyIdentity(name, id_number, id_type);
    },
  });

  ctx.tools.register({
    name: "identify_beneficial_owner",
    description:
      "穿透公司股权结构，识别受益所有人（UBO）。输入公司名称，输出股权链条、受益所有人列表、复杂度和风险提示。",
    parameters: {
      type: "object",
      properties: {
        company_name: { type: "string", description: "公司名称" },
        structure_data: { type: "string", description: "股权结构数据（可选，JSON 格式）" },
      },
      required: ["company_name"],
    },
    handler: async (args: unknown) => {
      const { company_name, structure_data } = args as {
        company_name: string;
        structure_data?: string;
      };
      ctx.logger.info(`[kyc-compliance] Identifying UBO for: ${company_name}`);
      return identifyBeneficialOwner(company_name, structure_data);
    },
  });

  ctx.logger.info("[kyc-compliance] 3 KYC/compliance tools registered successfully");
}
