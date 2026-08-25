/**
 * DSH Tool Plugin: Market Sentiment Monitor
 * 市场舆情监控 - 金融新闻聚合、情感分析、事件提取
 *
 * 数据源：
 * - 免费：通过公开 RSS/API 获取金融新闻
 * - 支持关键词搜索和情感分析
 *
 * 注册工具:
 * - get_market_news: 获取金融市场新闻（实时）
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
  url: string;
  sentiment: "positive" | "negative" | "neutral";
  sentiment_score: number;
  impact_level: "low" | "medium" | "high";
}

// ============================================
// 新闻数据获取 - 使用公开 RSS/API
// ============================================

/**
 * 从公开源获取金融新闻
 * 使用多个免费来源聚合
 */
async function fetchRealMarketNews(query?: string, limit: number = 10): Promise<NewsItem[]> {
  const news: NewsItem[] = [];

  try {
    // 使用多个公开新闻源
    const sources = [
      {
        name: "Reuters Business",
        url: "https://feeds.reuters.com/reuters/businessNews",
        parser: parseReutersRSS,
      },
      {
        name: "CNBC Top News",
        url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114",
        parser: parseGenericRSS,
      },
      {
        name: "MarketWatch",
        url: "http://feeds.marketwatch.com/marketwatch/topstories/",
        parser: parseGenericRSS,
      },
    ];

    // 并发获取多个源
    const fetchPromises = sources.map(async (source) => {
      try {
        const res = await fetch(source.url, {
          headers: { "User-Agent": "Mozilla/5.0 (DSH Finance Plugin)" },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return [];
        const text = await res.text();
        return source.parser(text, source.name);
      } catch {
        return [];
      }
    });

    const results = await Promise.all(fetchPromises);
    for (const items of results) {
      news.push(...items);
    }

    // 按关键词过滤
    if (query) {
      const q = query.toLowerCase();
      const filtered = news.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q)
      );
      if (filtered.length > 0) {
        return filtered.slice(0, limit).map((n, i) => ({ ...n, id: `N${String(i + 1).padStart(3, "0")}` }));
      }
    }

    // 按时间排序，取最新的
    news.sort((a, b) => new Date(b.publish_time).getTime() - new Date(a.publish_time).getTime());

    return news.slice(0, limit).map((n, i) => ({ ...n, id: `N${String(i + 1).padStart(3, "0")}` }));
  } catch (err) {
    // 如果所有源都失败，返回错误信息
    return [
      {
        id: "ERR001",
        title: "新闻获取失败",
        source: "system",
        publish_time: new Date().toISOString(),
        summary: `获取新闻时出错: ${err instanceof Error ? err.message : String(err)}。请检查网络连接。`,
        url: "",
        sentiment: "neutral",
        sentiment_score: 0,
        impact_level: "low",
      },
    ];
  }
}

/**
 * 解析 Reuters RSS
 */
function parseReutersRSS(xml: string, sourceName: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const itemXml = match[1];
    const title = extractTag(itemXml, "title");
    const description = extractTag(itemXml, "description");
    const pubDate = extractTag(itemXml, "pubDate");
    const link = extractTag(itemXml, "link");

    if (title) {
      const sentiment = analyzeSimpleSentiment(title + " " + (description || ""));
      items.push({
        id: "",
        title: decodeEntities(title),
        source: sourceName,
        publish_time: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
        summary: decodeEntities(description || "").slice(0, 200),
        url: link || "",
        sentiment: sentiment.label,
        sentiment_score: sentiment.score,
        impact_level: Math.abs(sentiment.score) > 0.5 ? "high" : Math.abs(sentiment.score) > 0.2 ? "medium" : "low",
      });
    }
  }

  return items;
}

/**
 * 解析通用 RSS
 */
function parseGenericRSS(xml: string, sourceName: string): NewsItem[] {
  return parseReutersRSS(xml, sourceName); // 相同的解析逻辑
}

/**
 * 提取 XML 标签内容
 */
function extractTag(xml: string, tag: string): string | null {
  // 处理 CDATA
  const cdataRegex = new RegExp(`<${tag}>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tag}>`);
  const cdataMatch = cdataRegex.exec(xml);
  if (cdataMatch) return cdataMatch[1].trim();

  // 普通标签
  const regex = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`);
  const match = regex.exec(xml);
  return match ? match[1].trim() : null;
}

/**
 * 解码 HTML 实体
 */
function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

/**
 * 简单情感分析（基于关键词）
 */
function analyzeSimpleSentiment(text: string): { label: "positive" | "negative" | "neutral"; score: number } {
  const positiveWords = [
    "surge", "rally", "gain", "rise", "jump", "soar", "bull", "record", "growth",
    "profit", "beat", "upgrade", "optimism", "recovery", "breakthrough", "strong",
    "涨", "利好", "增长", "突破", "上涨", "创新高", "超预期", "回暖", "反弹",
  ];
  const negativeWords = [
    "crash", "plunge", "fall", "drop", "decline", "bear", "loss", "cut", "downgrade",
    "fear", "risk", "crisis", "recession", "warning", "slump", "weak", "miss",
    "跌", "利空", "下跌", "暴跌", "风险", "亏损", "危机", "衰退", "预警", "不及预期",
  ];

  const lowerText = text.toLowerCase();
  let posCount = 0;
  let negCount = 0;

  for (const word of positiveWords) {
    if (lowerText.includes(word.toLowerCase())) posCount++;
  }
  for (const word of negativeWords) {
    if (lowerText.includes(word.toLowerCase())) negCount++;
  }

  const total = posCount + negCount;
  if (total === 0) return { label: "neutral", score: 0 };

  const score = (posCount - negCount) / total;
  const label = score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral";

  return { label, score: Math.round(score * 100) / 100 };
}

// ============================================
// 情感分析工具
// ============================================

interface SentimentResult {
  text: string;
  overall_sentiment: "positive" | "negative" | "neutral";
  sentiment_score: number;
  confidence: number;
  key_phrases: Array<{ phrase: string; sentiment: string; weight: number }>;
  market_impact: string;
}

function analyzeTextSentiment(text: string): SentimentResult {
  const positiveWords = ["增长", "利好", "超预期", "上涨", "突破", "创新高", "降准", "宽松", "recovery", "surge", "rally"];
  const negativeWords = ["下跌", "利空", "不及预期", "暴跌", "风险", "亏损", "造假", "收紧", "crash", "plunge", "crisis"];

  let posCount = 0;
  let negCount = 0;
  const keyPhrases: SentimentResult["key_phrases"] = [];
  const lowerText = text.toLowerCase();

  for (const word of positiveWords) {
    if (lowerText.includes(word.toLowerCase())) {
      posCount++;
      keyPhrases.push({ phrase: word, sentiment: "positive", weight: 0.8 });
    }
  }
  for (const word of negativeWords) {
    if (lowerText.includes(word.toLowerCase())) {
      negCount++;
      keyPhrases.push({ phrase: word, sentiment: "negative", weight: 0.8 });
    }
  }

  const total = posCount + negCount;
  const score = total > 0 ? (posCount - negCount) / total : 0;
  const overall = score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral";

  return {
    text: text.slice(0, 100) + (text.length > 100 ? "..." : ""),
    overall_sentiment: overall,
    sentiment_score: Math.round(score * 100) / 100,
    confidence: total > 0 ? Math.min(0.5 + total * 0.1, 0.95) : 0.5,
    key_phrases: keyPhrases,
    market_impact:
      overall === "positive"
        ? "偏利好，可能对市场情绪产生正面影响"
        : overall === "negative"
          ? "偏利空，需关注潜在的下行风险"
          : "中性，对市场情绪影响有限",
  };
}

// ============================================
// 市场事件检测
// ============================================

interface MarketEvent {
  event_type: string;
  description: string;
  affected_sectors: string[];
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
    { pattern: "降准|降息|宽松|rate cut|easing|stimulus", type: "monetary_policy_easing", sectors: ["银行", "地产", "券商"], impact: "high" },
    { pattern: "加息|收紧|缩表|rate hike|tightening|hawkish", type: "monetary_policy_tightening", sectors: ["银行", "债券"], impact: "high" },
    { pattern: "财报|业绩|营收|净利润|earnings|revenue|profit", type: "earnings_report", sectors: ["相关个股"], impact: "medium" },
    { pattern: "IPO|上市|融资|initial public", type: "capital_market", sectors: ["券商", "相关个股"], impact: "medium" },
    { pattern: "监管|处罚|违规|造假|regulation|penalty|fraud", type: "regulatory_action", sectors: ["相关个股"], impact: "high" },
    { pattern: "并购|收购|重组|merger|acquisition|takeover", type: "ma_event", sectors: ["相关个股"], impact: "high" },
    { pattern: "cpi|inflation|通胀|物价", type: "inflation_data", sectors: ["全市场"], impact: "high" },
    { pattern: "gdp|经济增长|economic growth", type: "economic_data", sectors: ["全市场"], impact: "medium" },
    { pattern: "unemployment|就业|失业", type: "employment_data", sectors: ["全市场"], impact: "medium" },
    { pattern: "fed|美联储|央行|central bank", type: "central_bank", sectors: ["全市场"], impact: "high" },
  ];

  const seenTypes = new Set<string>();

  for (const text of newsTexts) {
    for (const ep of eventPatterns) {
      if (new RegExp(ep.pattern, "i").test(text)) {
        const key = `${ep.type}:${text.slice(0, 50)}`;
        if (!seenTypes.has(key)) {
          seenTypes.add(key);
          events.push({
            event_type: ep.type,
            description: text.slice(0, 100),
            affected_sectors: ep.sectors,
            estimated_impact: ep.impact,
            time_sensitivity: ep.impact === "high" ? "immediate" : "short_term",
          });
        }
      }
    }
  }

  return events;
}

// ============================================
// DSH Plugin 注册
// ============================================

export function apply(ctx: Context) {
  ctx.logger.info("[market-sentiment] Loading market sentiment tools (real-time news)...");

  ctx.tools.register({
    name: "get_market_news",
    description:
      "获取金融市场最新新闻（实时聚合 Reuters/CNBC/MarketWatch 等公开源）。支持关键词搜索，返回新闻标题、摘要、情感评分和影响级别。",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "搜索关键词，如 'Apple', 'Fed', '通胀', 'AI'",
        },
        limit: {
          type: "number",
          description: "返回条数，默认 10，最大 30",
        },
      },
      additionalProperties: false,
    },
    output: { type: "object", properties: { news: { type: "array" }, total: { type: "number" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { query, limit } = args as { query?: string; limit?: number };
      ctx.logger.info(`[market-sentiment] Fetching real-time news: query=${query || "all"}`);
      const news = await fetchRealMarketNews(query, Math.min(limit || 10, 30));
      return { news, total: news.length, source: "reuters+cnbc+marketwatch", timestamp: new Date().toISOString() };
    },
  });

  ctx.tools.register({
    name: "analyze_sentiment",
    description:
      "分析文本的金融情感倾向。输入新闻、公告或任意金融文本，输出情感评分、关键短语和市场影响判断。支持中英文。",
    parameters: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "待分析的文本内容",
        },
      },
      required: ["text"],
      additionalProperties: false,
    },
    output: { type: "object", properties: { overall_sentiment: { type: "string" }, sentiment_score: { type: "number" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { text } = args as { text: string };
      ctx.logger.info("[market-sentiment] Analyzing sentiment...");
      return analyzeTextSentiment(text);
    },
  });

  ctx.tools.register({
    name: "detect_market_events",
    description:
      "从新闻文本中自动提取市场事件，识别事件类型（货币政策、财报、监管、并购、经济数据等）、影响板块和时效性。",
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
      additionalProperties: false,
    },
    output: { type: "object", properties: { events: { type: "array" }, total: { type: "number" } }, additionalProperties: false },
    handler: async (args: unknown) => {
      const { news_texts } = args as { news_texts: string[] };
      ctx.logger.info("[market-sentiment] Detecting market events...");
      const events = detectEventsFromNews(news_texts);
      return { events, total: events.length };
    },
  });

  ctx.logger.info("[market-sentiment] 3 sentiment tools registered (source: Reuters/CNBC/MarketWatch RSS)");
}

export { fetchRealMarketNews, analyzeTextSentiment, detectEventsFromNews };
