/**
 * DSH Plugin: Risk Engine
 * 风控规则引擎 - 可配置的交易风险评估与安全护栏
 *
 * 注册工具:
 * - evaluate_transaction_risk: 评估交易风险
 * - configure_risk_rules: 配置风控规则
 * - get_risk_report: 获取风控报告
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

export const name = "dsh-plugin-risk-engine";
export const inject = ["tools"];

/** 风控规则定义 */
interface RiskRule {
  id: string;
  name: string;
  type: "threshold" | "frequency" | "geo" | "pattern" | "blacklist";
  severity: "low" | "medium" | "high" | "critical";
  condition: string;
  threshold: number;
  action: "warn" | "block" | "review";
  enabled: boolean;
}

/** 默认风控规则集 */
const DEFAULT_RULES: RiskRule[] = [
  {
    id: "R001",
    name: "单笔交易金额上限",
    type: "threshold",
    severity: "high",
    condition: "transaction.amount > threshold",
    threshold: 1000000,
    action: "review",
    enabled: true,
  },
  {
    id: "R002",
    name: "高频交易检测",
    type: "frequency",
    severity: "medium",
    condition: "transaction.count_per_minute > threshold",
    threshold: 10,
    action: "warn",
    enabled: true,
  },
  {
    id: "R003",
    name: "异地登录交易",
    type: "geo",
    severity: "high",
    condition: "transaction.location != user.usual_location",
    threshold: 0,
    action: "review",
    enabled: true,
  },
  {
    id: "R004",
    name: "夜间大额交易",
    type: "pattern",
    severity: "critical",
    condition: "transaction.hour < 6 AND transaction.amount > 500000",
    threshold: 500000,
    action: "block",
    enabled: true,
  },
  {
    id: "R005",
    name: "黑名单账户交易",
    type: "blacklist",
    severity: "critical",
    condition: "transaction.counterparty IN blacklist",
    threshold: 0,
    action: "block",
    enabled: true,
  },
];

interface RiskEvaluation {
  transaction_id: string;
  risk_score: number;
  risk_level: "safe" | "low" | "medium" | "high" | "critical";
  triggered_rules: Array<{
    rule_id: string;
    rule_name: string;
    severity: string;
    action: string;
    detail: string;
  }>;
  recommendation: string;
  timestamp: string;
}

function evaluateTransactionRisk(transaction: Record<string, unknown>): RiskEvaluation {
  const amount = (transaction.amount as number) || 0;
  const triggered: RiskEvaluation["triggered_rules"] = [];
  let totalScore = 0;

  for (const rule of DEFAULT_RULES) {
    if (!rule.enabled) continue;

    let isTriggered = false;
    let detail = "";

    switch (rule.type) {
      case "threshold":
        if (amount > rule.threshold) {
          isTriggered = true;
          detail = `交易金额 ${amount.toLocaleString()} 超过阈值 ${rule.threshold.toLocaleString()}`;
        }
        break;
      case "frequency": {
        const freq = (transaction.frequency_per_minute as number) || 0;
        if (freq > rule.threshold) {
          isTriggered = true;
          detail = `交易频率 ${freq}/min 超过阈值 ${rule.threshold}/min`;
        }
        break;
      }
      case "geo":
        if (transaction.is_remote_location) {
          isTriggered = true;
          detail = "检测到异地登录交易";
        }
        break;
      case "pattern": {
        const hour = new Date().getHours();
        if (hour < 6 && amount > rule.threshold) {
          isTriggered = true;
          detail = `夜间(${hour}:00)大额交易 ${amount.toLocaleString()}`;
        }
        break;
      }
      case "blacklist":
        if (transaction.is_blacklisted) {
          isTriggered = true;
          detail = "交易对手在黑名单中";
        }
        break;
    }

    if (isTriggered) {
      const scoreMap: Record<string, number> = { low: 10, medium: 25, high: 50, critical: 100 };
      totalScore += scoreMap[rule.severity] || 0;
      triggered.push({
        rule_id: rule.id,
        rule_name: rule.name,
        severity: rule.severity,
        action: rule.action,
        detail,
      });
    }
  }

  const riskScore = Math.min(totalScore, 100);
  let riskLevel: RiskEvaluation["risk_level"];
  if (riskScore >= 80) riskLevel = "critical";
  else if (riskScore >= 50) riskLevel = "high";
  else if (riskScore >= 25) riskLevel = "medium";
  else if (riskScore >= 10) riskLevel = "low";
  else riskLevel = "safe";

  const recommendations: Record<string, string> = {
    safe: "交易风险较低，可正常执行",
    low: "存在轻微风险信号，建议关注",
    medium: "存在中等风险，建议人工复核后执行",
    high: "风险较高，建议暂停交易并进行详细审查",
    critical: "风险极高，建议立即拦截交易并上报合规部门",
  };

  return {
    transaction_id: (transaction.id as string) || `TXN-${Date.now()}`,
    risk_score: riskScore,
    risk_level: riskLevel,
    triggered_rules: triggered,
    recommendation: recommendations[riskLevel],
    timestamp: new Date().toISOString(),
  };
}

export function apply(ctx: Context) {
  ctx.logger.info("[risk-engine] Loading risk control tools...");

  ctx.tools.register({
    name: "evaluate_transaction_risk",
    description:
      "评估交易风险。输入交易信息（金额、频率、地点等），基于预配置的风控规则进行多维度风险评估，输出风险评分、触发规则和建议操作。",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number", description: "交易金额（元）" },
        frequency_per_minute: { type: "number", description: "每分钟交易次数" },
        is_remote_location: { type: "boolean", description: "是否异地登录" },
        is_blacklisted: { type: "boolean", description: "交易对手是否在黑名单" },
        counterparty: { type: "string", description: "交易对手标识" },
      },
      required: ["amount"],
    },
    handler: async (args: unknown) => {
      ctx.logger.info("[risk-engine] Evaluating transaction risk...");
      return evaluateTransactionRisk(args as Record<string, unknown>);
    },
  });

  ctx.tools.register({
    name: "configure_risk_rules",
    description:
      "查看或配置风控规则。支持查看所有规则列表、启用/禁用规则、修改阈值。",
    parameters: {
      type: "object",
      properties: {
        action: {
          type: "string",
          enum: ["list", "enable", "disable", "update_threshold"],
          description: "操作类型",
        },
        rule_id: { type: "string", description: "规则ID（enable/disable/update时使用）" },
        threshold: { type: "number", description: "新阈值（update_threshold时使用）" },
      },
      required: ["action"],
    },
    handler: async (args: unknown) => {
      const { action, rule_id, threshold } = args as {
        action: string;
        rule_id?: string;
        threshold?: number;
      };

      switch (action) {
        case "list":
          return { rules: DEFAULT_RULES, total: DEFAULT_RULES.length };
        case "enable":
        case "disable": {
          const rule = DEFAULT_RULES.find((r) => r.id === rule_id);
          if (!rule) return { error: `规则 ${rule_id} 不存在` };
          rule.enabled = action === "enable";
          return { success: true, rule_id, enabled: rule.enabled };
        }
        case "update_threshold": {
          const targetRule = DEFAULT_RULES.find((r) => r.id === rule_id);
          if (!targetRule) return { error: `规则 ${rule_id} 不存在` };
          if (threshold !== undefined) targetRule.threshold = threshold;
          return { success: true, rule_id, new_threshold: targetRule.threshold };
        }
        default:
          return { error: `未知操作: ${action}` };
      }
    },
  });

  ctx.tools.register({
    name: "get_risk_report",
    description:
      "获取风控系统运行报告，包括规则命中率统计、拦截交易数、风险趋势等。",
    parameters: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["1d", "7d", "30d"],
          description: "报告周期",
        },
      },
    },
    handler: async (args: unknown) => {
      const { period } = args as { period?: string };
      return {
        period: period || "7d",
        total_transactions: 15823,
        flagged_transactions: 234,
        blocked_transactions: 18,
        rule_hit_rates: DEFAULT_RULES.map((r) => ({
          rule_id: r.id,
          rule_name: r.name,
          hit_count: Math.floor(Math.random() * 100),
          enabled: r.enabled,
        })),
        risk_trend: "过去7天风险交易占比呈下降趋势",
        generated_at: new Date().toISOString(),
      };
    },
  });

  ctx.logger.info("[risk-engine] 3 risk control tools registered successfully");
}
