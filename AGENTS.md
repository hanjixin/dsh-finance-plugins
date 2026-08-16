# AGENTS.md

## 项目概览

DSH Finance Plugin Suite - 为 DeepSeek Harness (DSH) Agent 框架开发的金融场景插件套件，包含一个 DSH Market 展示前端。

## 技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI**: shadcn/ui + Tailwind CSS 4
- **DSH Plugins**: TypeScript, Cordis 框架

## 目录结构

```
├── plugins/                          # DSH 金融插件（15个）
│   ├── dsh-tool-market-data/         # 金融数据查询
│   ├── dsh-skill-financial-report/   # 财报/合同解析
│   ├── dsh-plugin-risk-engine/       # 风控规则引擎
│   ├── dsh-tool-quant-indicators/    # 量化技术指标
│   ├── dsh-tool-market-sentiment/    # 市场舆情监控
│   ├── dsh-tool-kyc-compliance/      # KYC/合规筛查
│   ├── dsh-tool-portfolio/           # 投资组合分析
│   ├── dsh-tool-forex/               # 外汇汇率查询与换算
│   ├── dsh-tool-crypto/              # 加密货币行情与链上数据
│   ├── dsh-tool-credit-scoring/      # 信用评分模型
│   ├── dsh-tool-esg/                 # ESG 评级分析
│   ├── dsh-skill-due-diligence/      # 尽职调查报告
│   ├── dsh-tool-fund-analysis/       # 基金分析
│   ├── dsh-tool-regulatory/          # 监管政策追踪
│   └── dsh-tool-tax/                 # 税务计算与筹划
├── src/
│   ├── app/                          # Next.js 页面
│   │   ├── layout.tsx                # 根布局
│   │   ├── page.tsx                  # DSH Market 主页
│   │   └── globals.css               # 全局样式（暗色金融主题）
│   ├── components/ui/                # shadcn/ui 组件
│   └── lib/
│       ├── plugin-data.ts            # 插件元数据
│       └── utils.ts                  # 工具函数
├── DESIGN.md                         # 设计规范
└── package.json
```

## 开发命令

- `pnpm dev` - 启动开发服务器
- `pnpm build` - 构建生产版本
- `pnpm ts-check` - TypeScript 类型检查
- `pnpm lint` - ESLint 检查

## DSH 插件开发规范

每个插件遵循 DSH Cordis 框架规范：
- 导出 `name` (string) 和 `apply(ctx: Context)` 函数
- 通过 `ctx.tools.register()` 注册工具
- 配置文件 `cordis.patch.yml` 声明插件加载
- `package.json` 声明 peerDependency `@deepseek-ai/cordis`

## 编码规范

- TypeScript strict 模式
- 禁止隐式 any
- 函数参数必须标注类型
- 使用 pnpm 管理依赖
