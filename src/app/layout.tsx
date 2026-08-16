import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import './globals.css';

export const metadata: Metadata = {
  title: 'DSH Finance Plugins | DeepSeek Harness 金融插件套件',
  description:
    '为 DeepSeek Harness Agent 打造的金融场景插件套件，涵盖行情数据、财报分析、风控引擎、量化指标、舆情监控、KYC合规、投资组合分析七大核心能力。',
  keywords: [
    'DSH',
    'DeepSeek Harness',
    '金融插件',
    'Agent',
    '风控',
    '量化',
    'KYC',
    '投资组合',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="zh-CN" className="dark">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        {children}
      </body>
    </html>
  );
}
