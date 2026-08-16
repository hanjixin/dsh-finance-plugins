import { defineTool } from '@deepseek-ai/dsh-tools';
import fs from 'fs';
import path from 'path';

const name = 'dsh-tool-datasource-config';
const inject = ['tools'];

const CONFIG_FILE = path.join(process.env.COZE_WORKSPACE_PATH || '/workspace/projects', '.datasource-config.json');

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    }
  } catch (e) {}
  return {};
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function apply(ctx) {
  // Tool 1: 配置数据源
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
      const config = loadConfig();
      const source = args.source.toLowerCase();
      
      const validSources = ['tushare', 'wind', 'eastmoney', 'joinquant'];
      if (!validSources.includes(source)) {
        return { success: false, error: `不支持的数据源: ${source}`, validSources };
      }
      
      // Save config
      config[source] = {
        token: args.api_key,
        enabled: args.enabled
      };
      saveConfig(config);
      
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

  // Tool 2: 查询已配置的数据源
  ctx.tools.register(defineTool({
    name: 'get_datasource_config',
    description: '查询当前已配置的数据源列表和状态',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { count: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute() {
      const config = loadConfig();
      const sources = [];
      
      const sourceNames = {
        tushare: 'Tushare Pro',
        wind: 'Wind 万得',
        eastmoney: '东方财富 Choice',
        joinquant: '聚宽 JoinQuant'
      };
      
      for (const [key, label] of Object.entries(sourceNames)) {
        if (config[key]) {
          const maskedKey = config[key].token 
            ? config[key].token.slice(0, 6) + '****' + config[key].token.slice(-4)
            : '未配置';
          sources.push({
            source: key,
            name: label,
            enabled: config[key].enabled,
            apiKey: maskedKey,
            configured: !!config[key].token
          });
        }
      }
      
      const enabledCount = sources.filter(s => s.enabled).length;
      
      return {
        count: sources.length,
        enabledCount,
        sources: sources.length > 0 ? sources : '暂无配置',
        priority: enabledCount > 0 ? '收费数据源优先' : '使用免费数据源',
        note: '配置收费数据源可获取更精准的金融数据'
      };
    },
  }));

  // Tool 3: 删除数据源配置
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
      const config = loadConfig();
      const source = args.source.toLowerCase();
      
      if (config[source]) {
        delete config[source];
        saveConfig(config);
        return { success: true, message: `数据源 ${source} 配置已删除` };
      }
      
      return { success: false, error: `未找到数据源 ${source} 的配置` };
    },
  }));
}

export { apply, inject, name };
