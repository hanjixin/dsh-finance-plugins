export interface PluginInfo {
  id: string;
  name: string;
  packageName: string;
  description: string;
  longDescription: string;
  category: string;
  categoryLabel: string;
  icon: string;
  version: string;
  status: "stable" | "beta" | "alpha";
  tools: Array<{
    name: string;
    description: string;
  }>;
  tags: string[];
  installCommand: string;
  color: string;
  glowClass: string;
}

export const plugins: PluginInfo[] = [
  {
    id: "market-data",
    name: "Market Data",
    packageName: "dsh-tool-market-data",
    description: "实时行情、财务数据、宏观经济指标查询",
    longDescription:
      "为 Agent 提供金融市场数据感知能力。支持股票实时行情查询、上市公司财务数据获取、宏观经济指标（CPI/GDP/M2/LPR）查询。Agent 可以在对话中随时获取最新的市场数据。",
    category: "data",
    categoryLabel: "数据工具",
    icon: "TrendingUp",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "get_stock_quote", description: "获取股票实时行情数据" },
      { name: "get_financial_data", description: "获取上市公司财务报表数据" },
      { name: "get_macro_indicators", description: "获取宏观经济指标数据" },
    ],
    tags: ["行情", "财报", "宏观", "A股"],
    installCommand: "dsh plugin install dsh-tool-market-data",
    color: "#06b6d4",
    glowClass: "glow-cyan",
  },
  {
    id: "financial-report",
    name: "Financial Report",
    packageName: "dsh-skill-financial-report",
    description: "财报/合同文档解析，自动提取关键指标和条款",
    longDescription:
      "上传财报 PDF 或合同文本，Agent 自动提取关键财务指标（营收、净利润、ROE、毛利率等）、识别风险信号、生成结构化分析报告。支持同业对比分析。",
    category: "analysis",
    categoryLabel: "分析技能",
    icon: "FileText",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "analyze_financial_report", description: "解析财报，提取关键财务指标" },
      { name: "extract_contract_terms", description: "提取合同关键条款" },
      { name: "compare_peers", description: "同业财务指标对比" },
    ],
    tags: ["财报", "合同", "PDF", "分析"],
    installCommand: "dsh plugin install dsh-skill-financial-report",
    color: "#10b981",
    glowClass: "glow-green",
  },
  {
    id: "risk-engine",
    name: "Risk Engine",
    packageName: "dsh-plugin-risk-engine",
    description: "可配置的交易风险评估与安全护栏",
    longDescription:
      "为 Agent 的金融操作提供安全护栏。内置多维度风控规则（金额阈值、高频检测、异地交易、夜间大额、黑名单），支持规则热配置。Agent 执行交易前自动过一遍风控规则。",
    category: "risk",
    categoryLabel: "风控安全",
    icon: "Shield",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "evaluate_transaction_risk", description: "评估交易风险" },
      { name: "configure_risk_rules", description: "配置风控规则" },
      { name: "get_risk_report", description: "获取风控运行报告" },
    ],
    tags: ["风控", "规则引擎", "安全", "交易"],
    installCommand: "dsh plugin install dsh-plugin-risk-engine",
    color: "#f59e0b",
    glowClass: "glow-amber",
  },
  {
    id: "quant-indicators",
    name: "Quant Indicators",
    packageName: "dsh-tool-quant-indicators",
    description: "MA/MACD/RSI/BOLL/KDJ 等技术指标计算",
    longDescription:
      "纯计算型技术指标工具。支持 MA、EMA、MACD、RSI、布林带、KDJ 等主流技术指标的计算，以及基于指标的交易信号生成。输入价格序列即可获得分析结果。",
    category: "quant",
    categoryLabel: "量化工具",
    icon: "BarChart3",
    version: "0.1.0",
    status: "beta",
    tools: [
      { name: "calculate_indicator", description: "计算技术指标（MA/EMA/MACD/RSI/BOLL/KDJ）" },
      { name: "generate_signal", description: "基于指标生成交易信号" },
    ],
    tags: ["量化", "技术指标", "MACD", "RSI"],
    installCommand: "dsh plugin install dsh-tool-quant-indicators",
    color: "#8b5cf6",
    glowClass: "glow-cyan",
  },
  {
    id: "market-sentiment",
    name: "Market Sentiment",
    packageName: "dsh-tool-market-sentiment",
    description: "金融新闻聚合、情感分析、市场事件提取",
    longDescription:
      "让 Agent 感知市场情绪。聚合金融新闻，自动进行情感分析（正面/负面/中性），从新闻中提取市场事件（货币政策、财报、监管、并购等），辅助投资判断。",
    category: "sentiment",
    categoryLabel: "舆情监控",
    icon: "Newspaper",
    version: "0.1.0",
    status: "beta",
    tools: [
      { name: "get_market_news", description: "获取金融市场新闻" },
      { name: "analyze_sentiment", description: "分析文本情感倾向" },
      { name: "detect_market_events", description: "从新闻中提取市场事件" },
    ],
    tags: ["舆情", "新闻", "情感分析", "事件"],
    installCommand: "dsh plugin install dsh-tool-market-sentiment",
    color: "#ec4899",
    glowClass: "glow-rose",
  },
  {
    id: "kyc-compliance",
    name: "KYC Compliance",
    packageName: "dsh-tool-kyc-compliance",
    description: "身份核验、制裁名单筛查、受益所有人识别",
    longDescription:
      "金融合规安全层。对接 OFAC SDN、联合国制裁名单等进行筛查；支持身份证/护照核验；穿透股权结构识别受益所有人（UBO）。让 Agent 在执行客户操作时自动完成合规检查。",
    category: "compliance",
    categoryLabel: "合规审查",
    icon: "BadgeCheck",
    version: "0.1.0",
    status: "alpha",
    tools: [
      { name: "screen_sanctions", description: "制裁名单筛查（OFAC/UN/EU/HMT）" },
      { name: "verify_identity", description: "身份核验（证件/实名/人脸）" },
      { name: "identify_beneficial_owner", description: "受益所有人穿透识别" },
    ],
    tags: ["KYC", "AML", "合规", "制裁"],
    installCommand: "dsh plugin install dsh-tool-kyc-compliance",
    color: "#14b8a6",
    glowClass: "glow-green",
  },
  {
    id: "portfolio",
    name: "Portfolio",
    packageName: "dsh-tool-portfolio",
    description: "资产配置分析、风险评估、绩效归因",
    longDescription:
      "智能投资组合分析。输入持仓列表，自动计算组合总值、盈亏、资产配置比例、风险指标（波动率/夏普比率/VaR/最大回撤）、分散度评分，并给出优化建议。",
    category: "portfolio",
    categoryLabel: "投资管理",
    icon: "PieChart",
    version: "0.1.0",
    status: "beta",
    tools: [
      { name: "analyze_portfolio", description: "分析投资组合配置和风险" },
      { name: "calculate_var", description: "计算在险价值（VaR）" },
      { name: "suggest_allocation", description: "基于风险偏好建议资产配置" },
    ],
    tags: ["投资组合", "资产配置", "VaR", "绩效"],
    installCommand: "dsh plugin install dsh-tool-portfolio",
    color: "#f97316",
    glowClass: "glow-amber",
  },
];

export const categories = [
  { id: "all", label: "全部插件" },
  { id: "data", label: "数据工具" },
  { id: "analysis", label: "分析技能" },
  { id: "risk", label: "风控安全" },
  { id: "quant", label: "量化工具" },
  { id: "sentiment", label: "舆情监控" },
  { id: "compliance", label: "合规审查" },
  { id: "portfolio", label: "投资管理" },
];
