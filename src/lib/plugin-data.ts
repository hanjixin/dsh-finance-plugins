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
  {
    id: "forex",
    name: "Forex",
    packageName: "dsh-tool-forex",
    description: "外汇汇率查询、货币换算、历史走势分析",
    longDescription:
      "为 Agent 提供外汇数据能力。支持 15 种主要货币的实时汇率查询、货币换算、历史汇率走势分析。Agent 可以在对话中获取最新汇率、进行跨境支付换算、分析汇率波动趋势。",
    category: "data",
    categoryLabel: "数据工具",
    icon: "Globe",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "get_exchange_rate", description: "获取实时外汇汇率" },
      { name: "convert_currency", description: "货币换算" },
      { name: "get_rate_history", description: "获取汇率历史走势" },
    ],
    tags: ["外汇", "汇率", "货币", "跨境"],
    installCommand: "dsh plugin install dsh-tool-forex",
    color: "#0ea5e9",
    glowClass: "glow-cyan",
  },
  {
    id: "crypto",
    name: "Crypto",
    packageName: "dsh-tool-crypto",
    description: "加密货币行情、Gas费、DeFi协议指标",
    longDescription:
      "让 Agent 具备加密货币和 Web3 数据感知能力。支持主流代币（BTC/ETH/SOL等）实时行情、区块链网络 Gas 费查询、DeFi 协议核心指标（TVL/交易量/手续费）获取。",
    category: "data",
    categoryLabel: "数据工具",
    icon: "Bitcoin",
    version: "0.1.0",
    status: "beta",
    tools: [
      { name: "get_crypto_price", description: "获取加密货币实时行情" },
      { name: "get_gas_price", description: "获取区块链 Gas 费用" },
      { name: "get_defi_metrics", description: "获取 DeFi 协议指标" },
    ],
    tags: ["加密货币", "DeFi", "Web3", "Gas"],
    installCommand: "dsh plugin install dsh-tool-crypto",
    color: "#f59e0b",
    glowClass: "glow-amber",
  },
  {
    id: "credit-scoring",
    name: "Credit Scoring",
    packageName: "dsh-tool-credit-scoring",
    description: "个人/企业信用评分、风险分级、改善建议",
    longDescription:
      "为 Agent 提供信用评估能力。支持个人信用评分（300-850分制）和企业信用评级（AAA-BB），输入财务和经营数据，输出评分、风险等级、关键因子分析和改善建议。",
    category: "risk",
    categoryLabel: "风控安全",
    icon: "CreditCard",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "score_personal_credit", description: "个人信用评分" },
      { name: "score_corporate_credit", description: "企业信用评级" },
    ],
    tags: ["信用评分", "征信", "风控", "信贷"],
    installCommand: "dsh plugin install dsh-tool-credit-scoring",
    color: "#10b981",
    glowClass: "glow-green",
  },
  {
    id: "esg",
    name: "ESG Analysis",
    packageName: "dsh-tool-esg",
    description: "ESG评级分析、环境/社会/治理三维评分",
    longDescription:
      "让 Agent 具备 ESG 分析能力。获取上市公司 ESG 评级，输出环境(E)、社会(S)、治理(G)三维评分，包括碳排放、员工多样性、董事会独立性等详细指标，支持多公司横向对比。",
    category: "analysis",
    categoryLabel: "分析技能",
    icon: "Leaf",
    version: "0.1.0",
    status: "beta",
    tools: [
      { name: "get_esg_rating", description: "获取公司 ESG 评级详情" },
      { name: "compare_esg", description: "多公司 ESG 横向对比" },
    ],
    tags: ["ESG", "绿色金融", "可持续", "碳中和"],
    installCommand: "dsh plugin install dsh-tool-esg",
    color: "#22c55e",
    glowClass: "glow-green",
  },
  {
    id: "due-diligence",
    name: "Due Diligence",
    packageName: "dsh-skill-due-diligence",
    description: "企业尽职调查报告自动生成",
    longDescription:
      "投行级尽职调查 Skill。输入企业基本信息、财务数据、股东信息、风险点等，自动生成包含公司概况、财务分析、股权结构、风险评估、投资建议的完整尽调报告。",
    category: "analysis",
    categoryLabel: "分析技能",
    icon: "FileSearch",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "generate_due_diligence_report", description: "生成企业尽职调查报告" },
    ],
    tags: ["尽职调查", "投行", "并购", "投资"],
    installCommand: "dsh plugin install dsh-skill-due-diligence",
    color: "#6366f1",
    glowClass: "glow-cyan",
  },
  {
    id: "fund-analysis",
    name: "Fund Analysis",
    packageName: "dsh-tool-fund-analysis",
    description: "基金净值、持仓、经理、业绩归因分析",
    longDescription:
      "基金分析工具。获取基金详细信息：净值、规模、基金经理、历史收益率、风险指标（夏普比率/最大回撤/波动率/Beta）、前十大持仓和行业配置，支持多基金横向对比。",
    category: "portfolio",
    categoryLabel: "投资管理",
    icon: "BarChart3",
    version: "0.1.0",
    status: "beta",
    tools: [
      { name: "get_fund_info", description: "获取基金详细信息" },
      { name: "compare_funds", description: "多基金横向对比" },
    ],
    tags: ["基金", "净值", "持仓", "资管"],
    installCommand: "dsh plugin install dsh-tool-fund-analysis",
    color: "#a855f7",
    glowClass: "glow-rose",
  },
  {
    id: "regulatory",
    name: "Regulatory",
    packageName: "dsh-tool-regulatory",
    description: "金融监管政策查询、解读与影响分析",
    longDescription:
      "监管政策追踪工具。搜索金融监管政策，支持按类别（银行/证券/基金/合规）、发布机构、影响程度筛选。获取政策详情，包括政策要点、受影响行业、生效日期和合规建议。",
    category: "compliance",
    categoryLabel: "合规审查",
    icon: "Scale",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "search_policies", description: "搜索金融监管政策" },
      { name: "get_policy_detail", description: "获取政策详情" },
    ],
    tags: ["监管", "政策", "合规", "法规"],
    installCommand: "dsh plugin install dsh-tool-regulatory",
    color: "#eab308",
    glowClass: "glow-amber",
  },
  {
    id: "tax",
    name: "Tax Calculator",
    packageName: "dsh-tool-tax",
    description: "个税计算、企业所得税、税务筹划建议",
    longDescription:
      "税务计算与筹划工具。支持中国个人所得税计算（七级累进税率）、企业所得税计算（标准/小微/高新优惠）、税务筹划建议（工资/自由职业/企业经营/投资四类）。",
    category: "data",
    categoryLabel: "数据工具",
    icon: "Calculator",
    version: "0.1.0",
    status: "stable",
    tools: [
      { name: "calculate_personal_income_tax", description: "计算个人所得税" },
      { name: "calculate_corporate_income_tax", description: "计算企业所得税" },
      { name: "get_tax_planning_advice", description: "获取税务筹划建议" },
    ],
    tags: ["税务", "个税", "企业所得税", "筹划"],
    installCommand: "dsh plugin install dsh-tool-tax",
    color: "#ef4444",
    glowClass: "glow-rose",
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
