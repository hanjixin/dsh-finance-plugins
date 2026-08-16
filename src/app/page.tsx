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
              <div className="rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                $ npx @deepseek-ai/dsh web
              </div>
            </div>

            {/* Step 2 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  2
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  安装金融插件
                </span>
              </div>
              <div className="space-y-1.5 rounded-lg bg-[#0a0a0f] p-3 font-mono text-xs text-[#10b981]">
                <div>$ dsh plugin install dsh-tool-market-data</div>
                <div>$ dsh plugin install dsh-plugin-risk-engine</div>
                <div>$ dsh plugin install dsh-tool-quant-indicators</div>
                <div className="text-[#475569]"># ... 按需安装更多插件</div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-xl border border-[#1e293b] bg-[#12121a] p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#06b6d4]/15 font-mono text-xs text-[#06b6d4]">
                  3
                </span>
                <span className="text-sm font-medium text-[#e2e8f0]">
                  配置 cordis.patch.yml
                </span>
              </div>
              <div className="rounded-lg bg-[#0a0a0f] p-3">
                <pre className="font-mono text-xs leading-relaxed text-[#94a3b8]">
                  <code>{`# $DSH_HOME/cordis.patch.yml
plugins:
  - insert:
      - id: market-data
        name: dsh-tool-market-data
      - id: risk-engine
        name: dsh-plugin-risk-engine
      - id: quant-indicators
        name: dsh-tool-quant-indicators
      - id: financial-report
        name: dsh-skill-financial-report
      - id: market-sentiment
        name: dsh-tool-market-sentiment
      - id: kyc-compliance
        name: dsh-tool-kyc-compliance
      - id: portfolio
        name: dsh-tool-portfolio`}</code>
                </pre>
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
    </div>
  );
}
