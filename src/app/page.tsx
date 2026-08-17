"use client";

import { useState, useEffect } from "react";
import { plugins, categories, type PluginInfo } from "@/lib/plugin-data";
import {
  TrendingUp,
  FileText,
  Shield,
  BarChart3,
  Newspaper,
  BadgeCheck,
  PieChart,
  Search,
  Terminal,
  Copy,
  Check,
  ChevronRight,
  Package,
  Zap,
  GitBranch,
  ArrowRight,
  X,
  Wrench,
  Globe,
  Bitcoin,
  CreditCard,
  Leaf,
  FileSearch,
  Scale,
  Calculator,
  MessageCircle,
  Send,
  Bot,
  User,
  Settings,
  Download,
  ExternalLink,

} from "lucide-react";

const iconMap: Record<string, React.ComponentType<{ className?: string; color?: string }>> = {
  TrendingUp,
  FileText,
  Shield,
  BarChart3,
  Newspaper,
  BadgeCheck,
  PieChart,
  Globe,
  Bitcoin,
  CreditCard,
  Leaf,
  FileSearch,
  Scale,
  Calculator,
};

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  stable: { bg: "bg-emerald-500/15", text: "text-emerald-400", label: "Stable" },
  beta: { bg: "bg-amber-500/15", text: "text-amber-400", label: "Beta" },
  alpha: { bg: "bg-rose-500/15", text: "text-rose-400", label: "Alpha" },
};

function PluginCard({
  plugin,
  onClick,
}: {
  plugin: PluginInfo;
  onClick: () => void;
}) {
  const Icon = iconMap[plugin.icon] || Package;
  const status = statusColors[plugin.status];

  return (
    <button
      onClick={onClick}
      className="card-hover group relative flex flex-col items-start gap-4 rounded-xl border border-[#1e293b] bg-[#12121a] p-5 text-left transition-all hover:border-[#334155] hover:bg-[#1a1a2e] focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
    >
      {/* Icon */}
      <div
        className="flex h-11 w-11 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${plugin.color}15` }}
      >
        <Icon className="h-5 w-5" color={plugin.color} />
      </div>

      {/* Header */}
      <div className="flex w-full items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#e2e8f0]">
            {plugin.name}
          </h3>
          <p className="mt-0.5 font-mono text-xs text-[#475569]">
            {plugin.packageName}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${status.bg} ${status.text}`}
        >
          {status.label}
        </span>
      </div>

      {/* Description */}
      <p className="text-xs leading-relaxed text-[#94a3b8]">
        {plugin.description}
      </p>

      {/* Tools count */}
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] text-[#475569]">
          <Wrench className="h-3 w-3" />
          <span>{plugin.tools.length} tools</span>
        </div>
        <div className="flex items-center gap-1">
          {plugin.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded bg-[#1e293b] px-1.5 py-0.5 text-[10px] text-[#64748b]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Hover arrow */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100">
        <ChevronRight className="h-4 w-4 text-[#06b6d4]" />
      </div>
    </button>
  );
}

function PluginDetail({
  plugin,
  onClose,
}: {
  plugin: PluginInfo;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const Icon = iconMap[plugin.icon] || Package;
  const status = statusColors[plugin.status];

  const handleCopy = () => {
    navigator.clipboard.writeText(plugin.installCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#1e293b] bg-[#0f0f18] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-[#475569] transition-colors hover:bg-[#1e293b] hover:text-[#94a3b8]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-4">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${plugin.color}15` }}
          >
            <Icon className="h-7 w-7" color={plugin.color} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#e2e8f0]">
                {plugin.name}
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.bg} ${status.text}`}
              >
                {status.label}
              </span>
              <span className="font-mono text-xs text-[#475569]">
                v{plugin.version}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-[#06b6d4]">
              {plugin.packageName}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#94a3b8]">
              {plugin.longDescription}
            </p>
          </div>
        </div>

        {/* Install command */}
        <div className="mt-5 rounded-lg border border-[#1e293b] bg-[#0a0a0f] p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] text-[#475569]">
            <Terminal className="h-3 w-3" />
            <span>安装命令</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <code className="font-mono text-sm text-[#10b981]">
              $ {plugin.installCommand}
            </code>
            <button
              onClick={handleCopy}
              className="shrink-0 rounded-md p-1.5 text-[#475569] transition-colors hover:bg-[#1e293b] hover:text-[#94a3b8]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-4 flex gap-3">
          <a
            href={`https://www.npmjs.com/package/${plugin.packageName}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-500/10 px-4 py-2.5 text-sm font-medium text-cyan-400 transition-all hover:bg-cyan-500/20"
          >
            <Package className="h-4 w-4" />
            npm
          </a>
          <a
            href={`/api/download/${plugin.id}`}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#1e293b] bg-[#12121a] px-4 py-2.5 text-sm font-medium text-[#e2e8f0] transition-all hover:border-cyan-500/50 hover:bg-[#1a1a2e]"
          >
            <Download className="h-4 w-4" />
            下载源码
          </a>
        </div>

        {/* Tools list */}
        <div className="mt-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#e2e8f0]">
            <Wrench className="h-4 w-4 text-[#06b6d4]" />
            注册工具 ({plugin.tools.length})
          </h3>
          <div className="space-y-2">
            {plugin.tools.map((tool) => (
              <div
                key={tool.name}
                className="flex items-start gap-3 rounded-lg border border-[#1e293b] bg-[#12121a] p-3"
              >
                <code className="shrink-0 rounded bg-[#06b6d4]/10 px-2 py-0.5 font-mono text-xs text-[#06b6d4]">
                  {tool.name}
                </code>
                <p className="text-xs leading-relaxed text-[#94a3b8]">
                  {tool.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="mt-5 flex flex-wrap gap-1.5">
          {plugin.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-[#1e293b] px-2 py-1 text-xs text-[#64748b]"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* cordis.patch.yml */}
        <div className="mt-5 rounded-lg border border-[#1e293b] bg-[#0a0a0f] p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] text-[#475569]">
            <GitBranch className="h-3 w-3" />
            <span>cordis.patch.yml 配置</span>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[#94a3b8]">
            <code>{`plugins:
  - insert:
      - id: ${plugin.id}
        name: ${plugin.packageName}`}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

function ArchitectureDiagram() {
  return (
    <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-6">
      <h3 className="mb-4 text-sm font-semibold text-[#e2e8f0]">
        架构总览：DSH + 金融插件
      </h3>
      <div className="space-y-3 font-mono text-xs">
        {/* Agent Layer */}
        <div className="rounded-lg border border-[#06b6d4]/30 bg-[#06b6d4]/5 p-3">
          <div className="mb-1 text-[#06b6d4]">DeepSeek Harness Agent</div>
          <div className="text-[#475569]">
            Model + Harness = Agent | Everything is a Plugin
          </div>
        </div>

        {/* Arrow */}
        <div className="flex justify-center text-[#1e293b]">
          <div className="h-4 w-px bg-[#1e293b]" />
        </div>

        {/* Plugin Layer */}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {[
            { name: "Market Data", color: "#06b6d4" },
            { name: "Financial Report", color: "#10b981" },
            { name: "Risk Engine", color: "#f59e0b" },
            { name: "Quant Indicators", color: "#8b5cf6" },
            { name: "Market Sentiment", color: "#ec4899" },
            { name: "KYC Compliance", color: "#14b8a6" },
            { name: "Portfolio", color: "#f97316" },
          ].map((p) => (
            <div
              key={p.name}
              className="rounded-md border p-2 text-center"
              style={{
                borderColor: `${p.color}30`,
                backgroundColor: `${p.color}08`,
              }}
            >
              <div style={{ color: p.color }}>{p.name}</div>
            </div>
          ))}
        </div>

        {/* Arrow */}
        <div className="flex justify-center text-[#1e293b]">
          <div className="h-4 w-px bg-[#1e293b]" />
        </div>

        {/* Data Layer */}
        <div className="grid grid-cols-3 gap-2">
          {["Tushare / AKShare", "OFAC / UN Sanctions", "新闻 API / LLM"].map(
            (d) => (
              <div
                key={d}
                className="rounded-md border border-[#1e293b] bg-[#0a0a0f] p-2 text-center text-[#475569]"
              >
                {d}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// --- Chat Demo Types & Component ---
interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  tool?: string;
}

const chatResponses: Record<string, { tool: string; content: string }> = {
  "行情": {
    tool: "dsh-tool-market-data",
    content: `📊 **贵州茅台 (600519.SH) 实时行情**

| 指标 | 数值 |
|------|------|
| 最新价 | ¥1,688.00 |
| 涨跌幅 | +1.25% |
| 成交量 | 3.2万手 |
| 成交额 | 54.1亿 |
| 市盈率(TTM) | 28.6x |
| 市净率 | 8.9x |

数据更新时间：2024-01-15 15:00:00`,
  },
  "财报": {
    tool: "dsh-skill-financial-report",
    content: `📄 **财报解析结果**

已提取关键财务指标：
- **营业收入**: ¥1,505.6亿 (YoY +16.8%)
- **净利润**: ¥747.3亿 (YoY +19.2%)
- **毛利率**: 91.5% (行业均值 45.2%)
- **资产负债率**: 22.3% (安全)
- **经营性现金流**: ¥682.1亿

⚠️ 风险点：应收账款周转天数同比上升 12%，需关注回款质量。`,
  },
  "风险": {
    tool: "dsh-plugin-risk-engine",
    content: `🛡️ **交易风险评估报告**

| 维度 | 评分 | 等级 |
|------|------|------|
| 交易金额 | 85/100 | 中风险 |
| 交易频率 | 72/100 | 低风险 |
| 地域异常 | 15/100 | 低风险 |
| 设备指纹 | 90/100 | 高风险 |
| **综合评分** | **65/100** | **中风险** |

建议：设备指纹异常，建议触发二次验证（短信+人脸识别）。`,
  },
  "MACD": {
    tool: "dsh-tool-quant-indicators",
    content: `📈 **技术指标分析 (600519.SH)**

**MACD (12,26,9)**
- DIF: +12.35
- DEA: +10.82
- MACD柱: +3.06 (红柱放大)
- 信号: 多头趋势延续

**RSI (14)**
- RSI: 62.5
- 信号: 中性偏强，未进入超买区

**布林带 (20,2)**
- 上轨: ¥1,720
- 中轨: ¥1,665
- 下轨: ¥1,610
- 当前价位于中轨上方，趋势健康`,
  },
  "组合": {
    tool: "dsh-tool-portfolio",
    content: `💼 **投资组合建议 (稳健型)**

| 资产类别 | 配置比例 | 预期收益 |
|----------|----------|----------|
| 沪深300指数 | 30% | 8-12% |
| 国债/利率债 | 25% | 3-4% |
| 黄金ETF | 15% | 5-8% |
| 可转债基金 | 15% | 6-10% |
| 货币基金 | 15% | 2-3% |

**组合特征**
- 预期年化收益: 6.5-8.2%
- 最大回撤: ≤8%
- 夏普比率: 1.2
- 相关性分散度: 良好`,
  },
  "汇率": {
    tool: "dsh-tool-forex",
    content: `💱 **外汇汇率查询**

| 货币对 | 汇率 | 日涨跌 |
|--------|------|--------|
| USD/CNY | 7.1685 | -0.12% |
| EUR/CNY | 7.8234 | +0.08% |
| GBP/CNY | 9.0812 | +0.15% |
| JPY/CNY | 0.0482 | -0.05% |

更新时间：2024-01-15 15:30:00`,
  },
  "KYC": {
    tool: "dsh-tool-kyc-compliance",
    content: `🔍 **KYC 合规筛查结果**

- **身份核验**: ✅ 通过
- **制裁名单筛查**: ✅ 未命中 OFAC/UN 名单
- **PEP 筛查**: ✅ 非政治敏感人物
- **反洗钱风险**: 🟡 中等 (需补充资金来源证明)

建议：补充客户近 6 个月银行流水后完成审核。`,
  },
  "ESG": {
    tool: "dsh-tool-esg",
    content: `🌱 **ESG 评级分析**

| 维度 | 评分 | 等级 |
|------|------|------|
| 环境 (E) | 78/100 | A |
| 社会 (S) | 82/100 | A+ |
| 治理 (G) | 71/100 | B+ |
| **综合** | **77/100** | **A** |

亮点：碳排放同比下降 15%，员工 Diversity 指标行业领先。
关注点：董事会独立性有待提升。`,
  },
  "税": {
    tool: "dsh-tool-tax",
    content: `🧮 **税务计算结果**

**个人所得税 (综合所得)**
- 年收入: ¥500,000
- 减除费用: ¥60,000
- 专项扣除: ¥48,000
- 应纳税所得额: ¥392,000
- 适用税率: 25%
- 速算扣除数: ¥31,920
- **应缴税额: ¥66,080**

💡 筹划建议：可考虑增加专项附加扣除（子女教育、住房贷款等），预计可节税 ¥8,000-12,000。`,
  },
};

function getChatResponse(input: string): { tool: string; content: string } {
  const lower = input.toLowerCase();
  for (const [keyword, response] of Object.entries(chatResponses)) {
    if (lower.includes(keyword.toLowerCase())) {
      return response;
    }
  }
  return {
    tool: "dsh-tool-market-data",
    content: `我已收到您的问题："${input}"

当前已加载 15 个金融插件、37 个工具能力。我可以帮您：

- 📊 查询实时行情、财务数据
- 📄 解析财报、合同文档
- 🛡️ 评估交易风险等级
- 📈 计算 MACD/RSI 等技术指标
- 💼 生成投资组合建议
- 💱 查询外汇汇率
- 🔍 KYC 合规筛查
- 🌱 ESG 评级分析
- 🧮 税务计算与筹划

请告诉我您具体需要什么帮助？`,
  };
}

function ChatDemo() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "你好！我是 DSH 金融 Agent，已加载 15 个金融插件。你可以问我行情查询、财报分析、风险评估、技术指标计算等问题。试试下方的快捷提问，或直接输入你的问题。",
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const quickQuestions = [
    "查一下贵州茅台最新行情",
    "分析这份财报的风险点",
    "计算 MACD 和 RSI 指标",
    "建议一个稳健的投资组合",
    "查询美元兑人民币汇率",
  ];

  const handleSend = (text?: string) => {
    const msg = text || input;
    if (!msg.trim()) return;

    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const response = getChatResponse(msg);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: response.content, tool: response.tool },
      ]);
      setIsTyping(false);
    }, 1000);
  };

  return (
    <>
      {/* Floating chat button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#06b6d4] text-white shadow-lg shadow-cyan-500/25 transition-all hover:scale-105 hover:bg-[#0891b2] hover:shadow-xl hover:shadow-cyan-500/30"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex w-[380px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-[#1e293b] bg-[#0a0a0f] shadow-2xl shadow-black/50">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-[#1e293b] p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#06b6d4]/15">
              <Bot className="h-5 w-5 text-[#06b6d4]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#e2e8f0]">DSH 金融 Agent</h3>
              <p className="text-xs text-[#475569]">15 plugins · 37 tools · Online</p>
            </div>
          </div>

          {/* Messages */}
          <div className="h-[400px] overflow-y-auto p-4">
            <div className="space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    msg.role === "user"
                      ? "bg-[#06b6d4]/15"
                      : "bg-[#10b981]/15"
                  }`}>
                    {msg.role === "user" ? (
                      <User className="h-3.5 w-3.5 text-[#06b6d4]" />
                    ) : (
                      <Bot className="h-3.5 w-3.5 text-[#10b981]" />
                    )}
                  </div>
                  <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 ${
                    msg.role === "user"
                      ? "bg-[#06b6d4]/10 text-[#e2e8f0]"
                      : "bg-[#12121a] text-[#e2e8f0]"
                  }`}>
                    {msg.tool && (
                      <div className="mb-2 flex items-center gap-1.5">
                        <span className="rounded bg-[#06b6d4]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#06b6d4]">
                          {msg.tool}
                        </span>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap text-xs leading-relaxed">
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10b981]/15">
                    <Bot className="h-3.5 w-3.5 text-[#10b981]" />
                  </div>
                  <div className="rounded-xl bg-[#12121a] px-3.5 py-2.5">
                    <div className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#475569]" style={{ animationDelay: "0ms" }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#475569]" style={{ animationDelay: "150ms" }} />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#475569]" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick questions */}
          {messages.length <= 1 && (
            <div className="border-t border-[#1e293b] px-4 py-3">
              <p className="mb-2 text-[10px] text-[#475569]">快捷提问</p>
              <div className="flex flex-wrap gap-1.5">
                {quickQuestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => handleSend(q)}
                    className="rounded-md border border-[#1e293b] bg-[#12121a] px-2 py-1 text-[11px] text-[#94a3b8] transition-colors hover:border-[#334155] hover:text-[#e2e8f0]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="border-t border-[#1e293b] p-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#1e293b] bg-[#12121a] px-3 py-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="输入你的问题..."
                className="flex-1 bg-transparent text-xs text-[#e2e8f0] placeholder:text-[#475569] focus:outline-none"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#06b6d4] text-white transition-colors hover:bg-[#0891b2] disabled:opacity-30"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlugin, setSelectedPlugin] = useState<PluginInfo | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const filteredPlugins = plugins.filter((p) => {
    const matchCategory =
      activeCategory === "all" || p.category === activeCategory;
    const matchSearch =
      !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.includes(searchQuery) ||
      p.tags.some((t) => t.includes(searchQuery));
    return matchCategory && matchSearch;
  });

  const totalTools = plugins.reduce((sum, p) => sum + p.tools.length, 0);

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      {/* Grid background */}
      <div className="fixed inset-0 grid-bg opacity-40" />

      <div className="relative">
        {/* Header */}
        <header className="border-b border-[#1e293b] bg-[#0a0a0f]/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#06b6d4]/10">
                <Package className="h-4 w-4 text-[#06b6d4]" />
              </div>
              <div>
                <span className="text-sm font-bold text-[#e2e8f0]">
                  DSH Finance
                </span>
                <span className="ml-1.5 rounded bg-[#06b6d4]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#06b6d4]">
                  Plugin Suite
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="#plugins"
                className="text-xs text-[#94a3b8] transition-colors hover:text-[#e2e8f0]"
              >
                插件列表
              </a>
              <a
                href="#architecture"
                className="text-xs text-[#94a3b8] transition-colors hover:text-[#e2e8f0]"
              >
                架构
              </a>
              <a
                href="#quickstart"
                className="text-xs text-[#94a3b8] transition-colors hover:text-[#e2e8f0]"
              >
                快速开始
              </a>
              <a
                href="https://7z47dqxz34.coze.site/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-md bg-[#06b6d4]/10 px-2 py-1 text-xs text-[#06b6d4] transition-colors hover:bg-[#06b6d4]/20"
              >
                <ExternalLink className="h-3 w-3" />
                在线演示
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-16">
          <div className="flex items-center gap-2 text-xs text-[#475569]">
            <span className="inline-block h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-400" />
            <span className="font-mono">
              DeepSeek Harness v0.1 Developer Preview
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#e2e8f0] md:text-4xl">
            为 DSH Agent 打造的
            <br />
            <span className="text-gradient">金融场景插件套件</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#94a3b8]">
            7 个核心插件，{totalTools} 个工具能力。覆盖行情数据、财报分析、风控引擎、量化指标、舆情监控、KYC
            合规、投资组合分析。
            <br />
            遵循 DSH &quot;Everything is a Plugin&quot;
            架构，即插即用，自由组合。
          </p>

          {/* Stats */}
          <div className="mt-8 flex flex-wrap gap-6">
            {[
              {
                label: "插件",
                value: `${plugins.length}`,
                color: "#06b6d4",
              },
              {
                label: "工具",
                value: `${totalTools}`,
                color: "#10b981",
              },
              {
                label: "场景",
                value: "7",
                color: "#f59e0b",
              },
              { label: "协议", value: "MIT", color: "#8b5cf6" },
            ].map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-2">
                <span
                  className="font-mono text-2xl font-bold"
                  style={{ color: stat.color }}
                >
                  {isMounted ? stat.value : "0"}
                </span>
                <span className="text-xs text-[#475569]">{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Plugin Marketplace */}
        <section id="plugins" className="mx-auto max-w-6xl px-4 pb-16">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#e2e8f0]">
              <Zap className="h-5 w-5 text-[#06b6d4]" />
              插件市场
            </h2>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
              <input
                type="text"
                placeholder="搜索插件..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#1e293b] bg-[#12121a] pl-9 pr-3 font-mono text-xs text-[#e2e8f0] placeholder:text-[#475569] focus:border-[#06b6d4]/50 focus:outline-none focus:ring-1 focus:ring-[#06b6d4]/30 sm:w-64"
              />
            </div>
          </div>

          {/* Category tabs */}
          <div className="mb-6 flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  activeCategory === cat.id
                    ? "bg-[#06b6d4]/15 text-[#06b6d4]"
                    : "bg-[#12121a] text-[#64748b] hover:bg-[#1a1a2e] hover:text-[#94a3b8]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Plugin grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlugins.map((plugin) => (
              <PluginCard
                key={plugin.id}
                plugin={plugin}
                onClick={() => setSelectedPlugin(plugin)}
              />
            ))}
          </div>

          {filteredPlugins.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="mb-3 h-10 w-10 text-[#1e293b]" />
              <p className="text-sm text-[#475569]">
                未找到匹配的插件
              </p>
              <button
                onClick={() => {
                  setActiveCategory("all");
                  setSearchQuery("");
                }}
                className="mt-2 text-xs text-[#06b6d4] hover:underline"
              >
                清除筛选
              </button>
            </div>
          )}
        </section>

        {/* Architecture */}
        <section id="architecture" className="mx-auto max-w-6xl px-4 pb-16">
          <ArchitectureDiagram />
        </section>

        {/* Quick Start */}
        <section id="quickstart" className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="mb-6 flex items-center gap-2 text-lg font-bold text-[#e2e8f0]">
            <Terminal className="h-5 w-5 text-[#10b981]" />
            快速开始
          </h2>

          {/* Environment Requirements */}
          <div className="mb-6 rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/5 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#f59e0b]" />
              <span className="text-sm font-medium text-[#f59e0b]">环境要求</span>
            </div>
            <ul className="space-y-1 text-xs text-[#94a3b8]">
              <li>• Node.js &gt;= 22.16.0（推荐 24.x）</li>
              <li>• 操作系统：macOS / Linux / Windows (WSL)</li>
              <li>• DeepSeek API Key（<a href="https://platform.deepseek.com" target="_blank" rel="noopener noreferrer" className="text-[#06b6d4] hover:underline">获取地址</a>）</li>
            </ul>
          </div>

          <div className="space-y-4">
            {/* Step 1 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  1
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  安装 DSH
                </span>
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 全局安装 DSH</div>
                <div>$ npm install -g @deepseek-ai/dsh</div>
                <div className="mt-2 text-[#475569]"># 或直接使用 npx 运行</div>
                <div>$ npx @deepseek-ai/dsh --version</div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  2
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  配置 DeepSeek API Key
                </span>
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 方式一：环境变量</div>
                <div>$ export DEEPSEEK_API_KEY=&quot;sk-your-api-key&quot;</div>
                <div className="mt-2 text-[#475569]"># 方式二：写入配置文件</div>
                <div>$ mkdir -p ~/.dsh</div>
                <div>$ echo &apos;DEEPSEEK_API_KEY=sk-your-api-key&apos; &gt; ~/.dsh/.env</div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  3
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  启动 DSH Web UI
                </span>
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 启动 DSH Web 界面</div>
                <div>$ dsh web</div>
                <div className="mt-2 text-[#475569]"># 或指定端口</div>
                <div>$ dsh web --port 8080</div>
                <div className="mt-2 text-[#475569]"># 访问 http://127.0.0.1:8080</div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  4
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  安装必装插件
                </span>
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 安装必装插件（推荐）</div>
                <div className="text-[#475569]"># modlens - 让模型可以读图</div>
                <div>$ dsh plugin add @liustack/modlens@latest</div>
                <div className="mt-1 text-[#475569]"># dsh-at-file - 输入框 @ 引用文件</div>
                <div>$ dsh plugin add dsh-at-file</div>
                <div className="mt-1 text-[#475569]"># dshmarket - 插件市场</div>
                <div>$ dsh plugin add dshmarket</div>
              </div>
            </div>

            {/* Step 5 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  5
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  安装金融插件
                </span>
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 进入 DSH 配置目录</div>
                <div>$ cd ~/.dsh/profiles/web</div>
                <div className="mt-2 text-[#475569]"># 从 npm 安装金融插件</div>
                <div>$ pnpm add @hanjixin/dsh-tool-market-data -w</div>
                <div>$ pnpm add @hanjixin/dsh-tool-a-stock -w</div>
                <div>$ pnpm add @hanjixin/dsh-tool-forex -w</div>
                <div>$ pnpm add @hanjixin/dsh-plugin-risk-engine -w</div>
                <div className="text-[#475569]"># ... 按需安装更多插件</div>
              </div>
            </div>

            {/* Step 6 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  6
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  配置 cordis.patch.yml
                </span>
              </div>
              <div className="rounded-lg bg-[#0a0a0f] p-3">
                <pre className="font-mono text-xs leading-relaxed text-[#94a3b8]">
                  <code>{`# ~/.dsh/profiles/web/cordis.patch.yml
- insert:
    - id: dsh-tool-market-data
      name: ./node_modules/@hanjixin/dsh-tool-market-data/src/index.js
    - id: dsh-tool-a-stock
      name: ./node_modules/@hanjixin/dsh-tool-a-stock/src/index.js
    - id: dsh-tool-forex
      name: ./node_modules/@hanjixin/dsh-tool-forex/src/index.js
    - id: dsh-plugin-risk-engine
      name: ./node_modules/@hanjixin/dsh-plugin-risk-engine/src/index.js
    - id: dsh-tool-quant-indicators
      name: ./node_modules/@hanjixin/dsh-tool-quant-indicators/src/index.js
    - id: dsh-tool-portfolio
      name: ./node_modules/@hanjixin/dsh-tool-portfolio/src/index.js
    - id: dsh-tool-datasource-config
      name: ./node_modules/@hanjixin/dsh-tool-datasource-config/src/index.js
    # ... 更多插件`}</code>
                </pre>
              </div>
            </div>

            {/* Step 7 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  7
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  配置数据源（可选）
                </span>
              </div>
              <div className="mb-3 text-xs text-[#94a3b8]">
                配置收费数据源可获取更精准的金融数据。支持 Tushare、Wind、东方财富 Choice、聚宽等。
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 通过 DSH 对话配置</div>
                <div>&gt; 帮我配置 Tushare，token 是 your-tushare-token</div>
                <div className="mt-2 text-[#475569]"># 查看已配置的数据源</div>
                <div>&gt; 查看我配置了哪些数据源</div>
              </div>
              <div className="mt-3 text-xs text-[#475569]">
                💡 数据源优先级：收费数据源（Tushare等）&gt; 免费数据源（新浪/腾讯/世界银行）
              </div>
            </div>

            {/* Step 8 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  8
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  验证安装
                </span>
              </div>
              <div className="space-y-2 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div className="text-[#475569]"># 检查插件是否加载</div>
                <div>$ dsh --profile web --dump-config | grep dsh-tool</div>
                <div className="mt-2 text-[#475569]"># 在 DSH Web UI 中测试</div>
                <div>&gt; 查一下苹果公司(AAPL)的股票价格</div>
                <div>&gt; 把 1000 美元换算成人民币</div>
                <div>&gt; 查一下贵州茅台(600519)的股价</div>
              </div>
            </div>

            {/* Web UI Settings Guide */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#f59e0b]" />
                <span className="text-sm font-medium text-[#e2e8f0]">
                  DSH Web UI 设置界面
                </span>
              </div>
              <p className="mb-3 text-xs text-[#94a3b8]">
                启动 DSH Web UI 后，可以通过设置界面管理插件和配置：
              </p>
              <div className="space-y-3">
                <div className="rounded-lg bg-[#0a0a0f] p-3">
                  <div className="mb-1 text-xs font-medium text-[#e2e8f0]">设置 → 模型</div>
                  <div className="text-xs text-[#94a3b8]">配置 DeepSeek API Key、选择模型、调整参数</div>
                </div>
                <div className="rounded-lg bg-[#0a0a0f] p-3">
                  <div className="mb-1 text-xs font-medium text-[#e2e8f0]">设置 → 插件</div>
                  <div className="text-xs text-[#94a3b8]">查看已安装插件、启用/禁用插件、配置插件参数</div>
                </div>
                <div className="rounded-lg bg-[#0a0a0f] p-3">
                  <div className="mb-1 text-xs font-medium text-[#e2e8f0]">设置 → 插件市场（一键安装）</div>
                  <div className="text-xs text-[#94a3b8]">
                    浏览 800+ 社区插件，点击即可安装，无需重启 DSH。包含四个标签页：
                    <span className="text-cyan-400">发现</span>、
                    <span className="text-cyan-400">主题</span>、
                    <span className="text-cyan-400">已安装</span>、
                    <span className="text-cyan-400">备份与恢复</span>
                  </div>
                </div>
                <div className="rounded-lg bg-[#0a0a0f] p-3">
                  <div className="mb-1 text-xs font-medium text-[#e2e8f0]">设置 → Agent 预设</div>
                  <div className="text-xs text-[#94a3b8]">配置 Agent 行为、系统提示词、工具权限</div>
                </div>
              </div>
              <div className="mt-3 rounded-lg border border-[#f59e0b]/20 bg-[#f59e0b]/5 p-3">
                <div className="text-xs text-[#f59e0b]">
                  💡 提示：金融插件的数据源配置可以通过对话完成，例如：&quot;配置 Tushare，token 是 xxx&quot;
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10b981]/15 font-mono text-xs text-[#10b981]">
                  <ArrowRight className="h-3 w-3" />
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  开始对话
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#94a3b8]">
                安装完成后，Agent 自动获得金融数据查询、风控评估、技术分析等能力。试试问：
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  "帮我查一下贵州茅台最新行情",
                  "分析这份财报的风险点",
                  "评估这笔交易的风险等级",
                  "计算 MACD 和 RSI 指标",
                  "建议一个稳健的投资组合",
                ].map((q) => (
                  <span
                    key={q}
                    className="rounded-md border border-[#1e293b] bg-[#0a0a0f] px-2.5 py-1.5 text-xs text-[#94a3b8]"
                  >
                    &quot;{q}&quot;
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#1e293b] bg-[#0a0a0f]">
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#06b6d4]" />
                <span className="text-xs text-[#475569]">
                  DSH Finance Plugin Suite
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#475569]">
                <span>MIT License</span>
                <span>DeepSeek Harness v0.1</span>
                <span className="font-mono">
                  {plugins.length} plugins / {totalTools} tools
                </span>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Plugin detail modal */}
      {selectedPlugin && (
        <PluginDetail
          plugin={selectedPlugin}
          onClose={() => setSelectedPlugin(null)}
        />
      )}

      {/* Chat Demo */}
      <ChatDemo />
    </div>
  );
}
