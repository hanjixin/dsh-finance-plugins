/**
 * DSH Tool Plugin: Market Sentiment Monitor
 * 市场舆情监控 - 金融新闻聚合、情感分析、事件提取
 *
 * 注册工具:
 * - get_market_news: 获取金融市场新闻
 * - analyze_sentiment: 分析文本情感倾向
 * - detect_market_events: 从新闻中提取市场事件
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

export const name = "dsh-tool-market-sentiment";
export const inject = ["tools"];

interface NewsItem {
  id: string;
  title: string;
  source: string;
  publish_time: string;
  summary: string;
  sentiment: "positive" | "negative" | "neutral";
  sentiment_score: number;
  related_symbols: string[];
  impact_level: "low" | "medium" | "high";
}

/** 模拟新闻数据源（实际使用时对接新闻 API） */
function fetchMarketNews(
  category: string,
  symbol?: string
): NewsItem[] {
  const allNews: NewsItem[] = [
    {
      id: "N001",
      title: "央行宣布降准 0.25 个百分点，释放长期资金约 5000 亿元",
      source: "新华社",
      publish_time: "2025-12-20T08:30:00Z",
      summary: "中国人民银行决定下调金融机构存款准备金率 0.25 个百分点，此次降准共计释放长期资金约 5000 亿元。",
      sentiment: "positive",
      sentiment_score: 0.82,
      related_symbols: ["000001.SH", "601398.SH", "601939.SH"],
      impact_level: "high",
    },
    {
      id: "N002",
      title: "贵州茅台 2025 年营收同比增长 15%，超市场预期",
      source: "财新网",
      publish_time: "2025-12-19T16:00:00Z",
      summary: "贵州茅台发布 2025 年度业绩预告，预计全年营收同比增长约 15%，净利润增长 18%，均超市场一致预期。",
      sentiment: "positive",
      sentiment_score: 0.91,
      related_symbols: ["600519.SH"],
      impact_level: "high",
    },
    {
      id: "N003",
      title: "房地产新政落地：一线城市限购进一步放松",
      source: "经济观察报",
      publish_time: "2025-12-19T10:15:00Z",
      summary: "住建部联合多部门发布通知，进一步放松一线城市住房限购政策，涉及社保年限、套数限制等多个方面。",
      sentiment: "positive",
      sentiment_score: 0.65,
      related_symbols: ["001979.SZ", "600048.SH"],
      impact_level: "medium",
    },
    {
      id: "N004",
      title: "美联储维持利率不变，暗示明年或放缓降息节奏",
      source: "路透中文",
      publish_time: "2025-12-18T22:00:00Z",
      summary: "美联储联邦公开市场委员会决定维持联邦基金利率不变，点阵图显示明年降息幅度可能低于此前预期。",
      sentiment: "negative",
      sentiment_score: -0.45,
      related_symbols: ["000001.SH"],
      impact_level: "medium",
    },
    {
      id: "N005",
      title: "某科技公司被曝财务造假，股价盘后暴跌 30%",
      source: "证券时报",
      publish_time: "2025-12-18T20:30:00Z",
      summary: "知名做空机构发布报告指出该公司存在大规模收入确认问题，公司回应称指控毫无根据。",
      sentiment: "negative",
      sentiment_score: -0.88,
      related_symbols: [],
      impact_level: "high",
    },
  ];

  let filtered = allNews;
  if (symbol) {
    filtered = allNews.filter((n) => n.related_symbols.includes(symbol));
  }
  if (category !== "all") {
    const sentimentFilter: Record<string, string> = {
      positive: "positive",
      negative: "negative",
      neutral: "neutral",
    };
    if (sentimentFilter[category]) {
      filtered = filtered.filter((n) => n.sentiment === sentimentFilter[category]);
    }
  }

  return filtered;
}

interface SentimentResult {
  text: string;
  overall_sentiment: "positive" | "negative" | "neutral";
  sentiment_score: number;
  confidence: number;
  key_phrases: Array<{ phrase: string; sentiment: string; weight: number }>;
  market_impact: string;
}

function analyzeTextSentiment(text: string): SentimentResult {
  // 实际使用时对接 LLM 进行深度情感分析
  const positiveWords = ["增长", "利好", "超预期", "上涨", "突破", "创新高", "降准", "宽松"];
  const negativeWords = ["下跌", "利空", "不及预期", "暴跌", "风险", "亏损", "造假", "收紧"];

  let posCount = 0;
  let negCount = 0;
  const keyPhrases: SentimentResult["key_phrases"] = [];

  for (const word of positiveWords) {
    if (text.includes(word)) {
      posCount++;
      keyPhrases.push({ phrase: word, sentiment: "positive", weight: 0.8 });
    }
  }
  for (const word of negativeWords) {
    if (text.includes(word)) {
      negCount++;
      keyPhrases.push({ phrase: word, sentiment: "negative", weight: 0.8 });
    }
  }

  const score = (posCount - negCount) / Math.max(posCount + negCount, 1);
  const overall = score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral";

  return {
    text: text.slice(0, 100) + (text.length > 100 ? "..." : ""),
    overall_sentiment: overall,
    sentiment_score: Math.round(score * 100) / 100,
    confidence: 0.75,
    key_phrases: keyPhrases,
    market_impact:
      overall === "positive"
        ? "偏利好，可能对市场情绪产生正面影响"
        : overall === "negative"
          ? "偏利空，需关注潜在的下行风险"
          : "中性，对市场情绪影响有限",
  };
}

interface MarketEvent {
  event_type: string;
  description: string;
  affected_sectors: string[];
  affected_symbols: string[];
  estimated_impact: "low" | "medium" | "high";
  time_sensitivity: "immediate" | "short_term" | "long_term";
}

function detectEventsFromNews(newsTexts: string[]): MarketEvent[] {
  const events: MarketEvent[] = [];

  const eventPatterns: Array<{
    pattern: string;
    type: string;
    sectors: string[];
    impact: "low" | "medium" | "high";
  }> = [
    { pattern: "降准|降息|宽松", type: "monetary_policy_easing", sectors: ["银行", "地产", "券商"], impact: "high" },
    { pattern: "加息|收紧|缩表", type: "monetary_policy_tightening", sectors: ["银行", "债券"], impact: "high" },
    { pattern: "财报|业绩|营收|净利润", type: "earnings_report", sectors: ["相关个股"], impact: "medium" },
    { pattern: "IPO|上市|融资", type: "capital_market", sectors: ["券商", "相关个股"], impact: "medium" },
    { pattern: "监管|处罚|违规|造假", type: "regulatory_action", sectors: ["相关个股"], impact: "high" },
    { pattern: "并购|收购|重组", type: "ma_event", sectors: ["相关个股"], impact: "high" },
  ];

  for (const text of newsTexts) {
    for (const ep of eventPatterns) {
      if (new RegExp(ep.pattern).test(text)) {
        events.push({
          event_type: ep.type,
          description: text.slice(0, 80),
          affected_sectors: ep.sectors,
          affected_symbols: [],
          estimated_impact: ep.impact,
          time_sensitivity: ep.impact === "high" ? "immediate" : "short_term",
        });
      }
    }
  }

  return events;
}

export function apply(ctx: Context) {
  ctx.logger.info("[market-sentiment] Loading market sentiment tools...");

  ctx.tools.register({
    name: "get_market_news",
    description:
      "获取金融市场最新新闻，支持按类别（全部/正面/负面/中性）和股票代码过滤。返回新闻标题、摘要、情感评分和影响级别。",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["all", "positive", "negative", "neutral"],
          description: "新闻类别过滤",
        },
        symbol: {
          type: "string",
          description: "股票代码过滤（可选）",
        },
        limit: {
          type: "number",
          description: "返回条数，默认 10",
        },
      },
    },
    handler: async (args: unknown) => {
      const { category, symbol, limit } = args as {
        category?: string;
        symbol?: string;
        limit?: number;
      };
      ctx.logger.info(`[market-sentiment] Fetching news: category=${category || "all"}`);
      const news = fetchMarketNews(category || "all", symbol);
      return { news: news.slice(0, limit || 10), total: news.length };
    },
  });

  ctx.tools.register({
    name: "analyze_sentiment",
    description:
      "分析文本的金融情感倾向。输入新闻、公告或任意金融文本，输出情感评分、关键短语和市场影响判断。",
    parameters: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "待分析的文本内容",
        },
      },
      required: ["text"],
    },
    handler: async (args: unknown) => {
      const { text } = args as { text: string };
      ctx.logger.info("[market-sentiment] Analyzing sentiment...");
      return analyzeTextSentiment(text);
    },
  });

  ctx.tools.register({
    name: "detect_market_events",
    description:
      "从新闻文本中自动提取市场事件，识别事件类型（货币政策、财报、监管、并购等）、影响板块和时效性。",
    parameters: {
      type: "object",
      properties: {
        news_texts: {
          type: "array",
          items: { type: "string" },
          description: "新闻文本列表",
        },
      },
      required: ["news_texts"],
    },
    handler: async (args: unknown) => {
      const { news_texts } = args as { news_texts: string[] };
      ctx.logger.info("[market-sentiment] Detecting market events...");
      const events = detectEventsFromNews(news_texts);
      return { events, total: events.length };
    },
  });

  ctx.logger.info("[market-sentiment] 3 sentiment analysis tools registered successfully");
}
