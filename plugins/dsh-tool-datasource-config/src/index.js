import { defineTool } from '@deepseek-ai/dsh-tools';
import z from '@deepseek-ai/schemastery';

const name = 'dsh-tool-datasource-config';
const inject = ['tools', 'settings'];

// Settings schema for datasource configuration
const settingsSchema = z.object({
  tushare: z.object({
    enabled: z.boolean().default(false).description('启用 Tushare Pro 数据源'),
    token: z.string().role('secret').description('Tushare API Token'),
  }).description('Tushare Pro 配置'),
  wind: z.object({
    enabled: z.boolean().default(false).description('启用 Wind 万得数据源'),
    account: z.string().description('Wind 账号'),
    password: z.string().role('secret').description('Wind 密码'),
  }).description('Wind 万得配置'),
  eastmoney: z.object({
    enabled: z.boolean().default(false).description('启用东方财富 Choice 数据源'),
    token: z.string().role('secret').description('Choice API Token'),
  }).description('东方财富 Choice 配置'),
  joinquant: z.object({
    enabled: z.boolean().default(false).description('启用聚宽数据源'),
    token: z.string().role('secret').description('聚宽 API Token'),
  }).description('聚宽 JoinQuant 配置'),
}).description('金融数据源配置');

function apply(ctx) {
  // Register settings section
  let settingsScope = null;
  ctx.inject(['settings'], (sctx) => {
    settingsScope = sctx.settings.register('finance-datasource', settingsSchema, {
      base: {
        tushare: { enabled: false, token: '' },
        wind: { enabled: false, account: '', password: '' },
        eastmoney: { enabled: false, token: '' },
        joinquant: { enabled: false, token: '' },
      }
    });
  });

  function getSettings() {
    return settingsScope?.get() || {};
  }

  function setSettings(value) {
    settingsScope?.set(value);
  }

  // Tool 1: Configure datasource
  ctx.tools.register(defineTool({
    name: 'configure_datasource',
    description: '配置金融数据源的 API Key。支持的数据源：tushare（Tushare Pro）、wind（万得）、eastmoney（东方财富Choice）、joinquant（聚宽）。配置后，金融数据插件会优先使用收费数据源获取更精准的数据。',
    parameters: {
      source: { type: 'string', required: true, description: '数据源名称：tushare / wind / eastmoney / joinquant' },
      api_key: { type: 'string', required: true, description: 'API Key 或 Token' },
      enabled: { type: 'boolean', required: true, description: '是否启用该数据源' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { success: { type: 'boolean' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      const source = args.source.toLowerCase();
      const validSources = ['tushare', 'wind', 'eastmoney', 'joinquant'];
      
      if (!validSources.includes(source)) {
        return { success: false, error: `不支持的数据源: ${source}`, validSources };
      }
      
      const settings = getSettings();
      settings[source] = {
        ...settings[source],
        token: args.api_key,
        enabled: args.enabled
      };
      setSettings(settings);
      
      const maskedKey = args.api_key.length > 10 
        ? args.api_key.slice(0, 6) + '****' + args.api_key.slice(-4)
        : '****';
      
      return {
        success: true,
        message: `数据源 ${source} 已${args.enabled ? '启用' : '禁用'}`,
        source,
        apiKey: maskedKey,
        enabled: args.enabled,
        note: args.enabled ? '金融数据插件将优先使用此数据源' : '已禁用，将使用免费数据源'
      };
    },
  }));

  // Tool 2: Get datasource config
  ctx.tools.register(defineTool({
    name: 'get_datasource_config',
    description: '查询当前已配置的数据源列表和状态',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { count: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute() {
      const settings = getSettings();
      const sources = [];
      
      const sourceNames = {
        tushare: 'Tushare Pro',
        wind: 'Wind 万得',
        eastmoney: '东方财富 Choice',
        joinquant: '聚宽 JoinQuant'
      };
      
      for (const [key, label] of Object.entries(sourceNames)) {
        const config = settings[key];
        if (config) {
          const maskedKey = config.token 
            ? config.token.slice(0, 6) + '****' + config.token.slice(-4)
            : '未配置';
          sources.push({
            source: key,
            name: label,
            enabled: config.enabled || false,
            apiKey: maskedKey,
            configured: !!config.token
          });
        }
      }
      
      const enabledCount = sources.filter(s => s.enabled).length;
      
      return {
        count: sources.length,
        enabledCount,
        sources: sources.length > 0 ? sources : '暂无配置',
        priority: enabledCount > 0 ? '收费数据源优先' : '使用免费数据源',
        note: '可在 DSH 设置页面 → 插件配置 中查看和修改数据源配置'
      };
    },
  }));

  // Tool 3: Delete datasource config
  ctx.tools.register(defineTool({
    name: 'delete_datasource_config',
    description: '删除指定数据源的配置',
    parameters: {
      source: { type: 'string', required: true, description: '要删除的数据源名称' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { success: { type: 'boolean' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      const source = args.source.toLowerCase();
      const settings = getSettings();
      
      if (settings[source]) {
        settings[source] = { enabled: false, token: '' };
        setSettings(settings);
        return { success: true, message: `数据源 ${source} 配置已删除` };
      }
      
      return { success: false, error: `未找到数据源 ${source} 的配置` };
    },
  }));
}

export { apply, inject, name };
