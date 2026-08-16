'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, Save, CheckCircle, AlertCircle, Key, Database } from 'lucide-react';
import Link from 'next/link';

interface DataSourceStatus {
  enabled: boolean;
  configured: boolean;
  token?: string;
}

interface ConfigState {
  tushare: DataSourceStatus & { token?: string };
  wind: DataSourceStatus & { account?: string; password?: string };
  eastmoney: DataSourceStatus & { token?: string };
  joinquant: DataSourceStatus & { token?: string };
  custom: { name: string; apiKey: string; baseUrl: string; enabled: boolean }[];
}

export default function SettingsPage() {
  const [config, setConfig] = useState<ConfigState>({
    tushare: { enabled: false, configured: false, token: '' },
    wind: { enabled: false, configured: false, account: '', password: '' },
    eastmoney: { enabled: false, configured: false, token: '' },
    joinquant: { enabled: false, configured: false, token: '' },
    custom: []
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/datasource');
      const data = await res.json();
      setConfig(prev => ({
        ...prev,
        tushare: { ...prev.tushare, ...data.tushare },
        wind: { ...prev.wind, ...data.wind },
        eastmoney: { ...prev.eastmoney, ...data.eastmoney },
        joinquant: { ...prev.joinquant, ...data.joinquant },
        custom: data.custom || []
      }));
    } catch (e) {
      console.error('Failed to fetch config:', e);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/datasource', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (res.ok) {
        setMessage({ type: 'success', text: '配置已保存' });
        fetchConfig();
      } else {
        setMessage({ type: 'error', text: '保存失败' });
      }
    } catch (e) {
      setMessage({ type: 'error', text: '保存失败' });
    } finally {
      setSaving(false);
    }
  };

  const dataSources = [
    {
      id: 'tushare',
      name: 'Tushare Pro',
      description: '国内最全面的金融数据接口，覆盖股票、基金、期货、期权、外汇、数字货币等',
      icon: '📊',
      fields: [
        { key: 'token', label: 'API Token', type: 'password', placeholder: '请输入 Tushare Token' }
      ],
      docsUrl: 'https://tushare.pro/document/2',
      pricing: '基础版免费，高级版 ¥500/年起'
    },
    {
      id: 'wind',
      name: 'Wind 万得',
      description: '专业金融数据终端，机构级数据服务',
      icon: '💼',
      fields: [
        { key: 'account', label: '账号', type: 'text', placeholder: 'Wind 账号' },
        { key: 'password', label: '密码', type: 'password', placeholder: 'Wind 密码' }
      ],
      docsUrl: 'https://www.wind.com.cn',
      pricing: '机构版，需联系销售'
    },
    {
      id: 'eastmoney',
      name: '东方财富 Choice',
      description: '东方财富金融数据终端，覆盖 A 股全市场数据',
      icon: '💰',
      fields: [
        { key: 'token', label: 'API Token', type: 'password', placeholder: 'Choice API Token' }
      ],
      docsUrl: 'https://choice.eastmoney.com',
      pricing: '个人版 ¥2000/年起'
    },
    {
      id: 'joinquant',
      name: '聚宽 JoinQuant',
      description: '量化研究平台，提供丰富的金融数据和回测引擎',
      icon: '📈',
      fields: [
        { key: 'token', label: 'API Token', type: 'password', placeholder: '聚宽 Token' }
      ],
      docsUrl: 'https://www.joinquant.com',
      pricing: '基础版免费，专业版 ¥999/年'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="animate-pulse text-cyan-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e2e8f0]">
      {/* Header */}
      <header className="border-b border-[#1e293b] sticky top-0 bg-[#0a0a0f]/95 backdrop-blur-sm z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 hover:bg-[#1a1a2e] rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">数据源配置</h1>
              <p className="text-sm text-[#94a3b8]">配置收费数据源，获取更精准的金融数据</p>
            </div>
          </div>
          <button
            onClick={saveConfig}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? '保存中...' : '保存配置'}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Message */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}>
            {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {message.text}
          </div>
        )}

        {/* Info Banner */}
        <div className="mb-8 p-4 bg-[#12121a] border border-[#1e293b] rounded-xl">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-cyan-400 mt-0.5" />
            <div>
              <h3 className="font-medium text-[#e2e8f0]">数据源优先级</h3>
              <p className="text-sm text-[#94a3b8] mt-1">
                系统会优先使用已配置的收费数据源。如果收费数据源未配置或请求失败，将自动回退到免费数据源（新浪财经、腾讯财经、世界银行等）。
              </p>
            </div>
          </div>
        </div>

        {/* Data Sources */}
        <div className="space-y-6">
          {dataSources.map(ds => {
            const dsConfig = config[ds.id as keyof ConfigState] as DataSourceStatus & Record<string, string>;
            return (
              <div key={ds.id} className="bg-[#12121a] border border-[#1e293b] rounded-xl overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{ds.icon}</span>
                      <div>
                        <h3 className="text-lg font-semibold">{ds.name}</h3>
                        <p className="text-sm text-[#94a3b8]">{ds.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {dsConfig.configured && (
                        <span className="px-2 py-1 text-xs bg-emerald-500/10 text-emerald-400 rounded">已配置</span>
                      )}
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dsConfig.enabled}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            [ds.id]: { ...prev[ds.id as keyof ConfigState] as object, enabled: e.target.checked }
                          }))}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-[#1e293b] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[#94a3b8] after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500 peer-checked:after:bg-white"></div>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {ds.fields.map(field => (
                      <div key={field.key}>
                        <label className="block text-sm text-[#94a3b8] mb-1">{field.label}</label>
                        <input
                          type={field.type}
                          placeholder={field.placeholder}
                          value={(dsConfig as Record<string, string>)[field.key] || ''}
                          onChange={(e) => setConfig(prev => ({
                            ...prev,
                            [ds.id]: { ...prev[ds.id as keyof ConfigState] as object, [field.key]: e.target.value }
                          }))}
                          className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#1e293b] rounded-lg focus:border-cyan-500 focus:outline-none transition-colors"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-sm">
                    <a href={ds.docsUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:text-cyan-300">
                      查看文档 →
                    </a>
                    <span className="text-[#94a3b8]">{ds.pricing}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Data Source */}
        <div className="mt-8 bg-[#12121a] border border-[#1e293b] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Key className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-semibold">自定义数据源</h3>
          </div>
          <p className="text-sm text-[#94a3b8] mb-4">
            如果您使用其他数据服务，可以添加自定义数据源配置。
          </p>
          <button
            onClick={() => setConfig(prev => ({
              ...prev,
              custom: [...prev.custom, { name: '', apiKey: '', baseUrl: '', enabled: false }]
            }))}
            className="px-4 py-2 border border-[#1e293b] hover:border-cyan-500 rounded-lg transition-colors text-sm"
          >
            + 添加自定义数据源
          </button>

          {config.custom.length > 0 && (
            <div className="mt-4 space-y-4">
              {config.custom.map((item, idx) => (
                <div key={idx} className="p-4 bg-[#0a0a0f] border border-[#1e293b] rounded-lg">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="数据源名称"
                      value={item.name}
                      onChange={(e) => {
                        const newCustom = [...config.custom];
                        newCustom[idx] = { ...newCustom[idx], name: e.target.value };
                        setConfig(prev => ({ ...prev, custom: newCustom }));
                      }}
                      className="px-3 py-2 bg-[#12121a] border border-[#1e293b] rounded focus:border-cyan-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="API Base URL"
                      value={item.baseUrl}
                      onChange={(e) => {
                        const newCustom = [...config.custom];
                        newCustom[idx] = { ...newCustom[idx], baseUrl: e.target.value };
                        setConfig(prev => ({ ...prev, custom: newCustom }));
                      }}
                      className="px-3 py-2 bg-[#12121a] border border-[#1e293b] rounded focus:border-cyan-500 focus:outline-none"
                    />
                    <input
                      type="password"
                      placeholder="API Key"
                      value={item.apiKey}
                      onChange={(e) => {
                        const newCustom = [...config.custom];
                        newCustom[idx] = { ...newCustom[idx], apiKey: e.target.value };
                        setConfig(prev => ({ ...prev, custom: newCustom }));
                      }}
                      className="px-3 py-2 bg-[#12121a] border border-[#1e293b] rounded focus:border-cyan-500 focus:outline-none"
                    />
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(e) => {
                          const newCustom = [...config.custom];
                          newCustom[idx] = { ...newCustom[idx], enabled: e.target.checked };
                          setConfig(prev => ({ ...prev, custom: newCustom }));
                        }}
                        className="w-4 h-4 accent-cyan-500"
                      />
                      <span className="text-sm">启用</span>
                    </label>
                  </div>
                  <button
                    onClick={() => {
                      const newCustom = config.custom.filter((_, i) => i !== idx);
                      setConfig(prev => ({ ...prev, custom: newCustom }));
                    }}
                    className="mt-2 text-sm text-rose-400 hover:text-rose-300"
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
