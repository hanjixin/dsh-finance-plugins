import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const CONFIG_FILE = path.join(process.env.COZE_WORKSPACE_PATH || '/workspace/projects', '.datasource-config.json');

interface DataSourceConfig {
  tushare?: { token: string; enabled: boolean };
  wind?: { account: string; password: string; enabled: boolean };
  eastmoney?: { token: string; enabled: boolean };
  joinquant?: { token: string; enabled: boolean };
  custom?: { name: string; apiKey: string; baseUrl: string; enabled: boolean }[];
}

function loadConfig(): DataSourceConfig {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    }
  } catch (e) {
    console.error('Failed to load datasource config:', e);
  }
  return {};
}

function saveConfig(config: DataSourceConfig): void {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export async function GET() {
  const config = loadConfig();
  // Mask sensitive data for response
  const maskedConfig = {
    tushare: config.tushare ? { 
      enabled: config.tushare.enabled,
      token: config.tushare.token ? `${config.tushare.token.slice(0, 6)}****${config.tushare.token.slice(-4)}` : '',
      configured: !!config.tushare.token
    } : { enabled: false, configured: false },
    wind: config.wind ? {
      enabled: config.wind.enabled,
      configured: !!config.wind.account
    } : { enabled: false, configured: false },
    eastmoney: config.eastmoney ? {
      enabled: config.eastmoney.enabled,
      configured: !!config.eastmoney.token
    } : { enabled: false, configured: false },
    joinquant: config.joinquant ? {
      enabled: config.joinquant.enabled,
      configured: !!config.joinquant.token
    } : { enabled: false, configured: false },
    custom: (config.custom || []).map(c => ({
      name: c.name,
      enabled: c.enabled,
      configured: !!c.apiKey
    }))
  };
  return NextResponse.json(maskedConfig);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const config = loadConfig();
    
    // Update config with new values
    if (body.tushare !== undefined) {
      config.tushare = { ...config.tushare, ...body.tushare };
    }
    if (body.wind !== undefined) {
      config.wind = { ...config.wind, ...body.wind };
    }
    if (body.eastmoney !== undefined) {
      config.eastmoney = { ...config.eastmoney, ...body.eastmoney };
    }
    if (body.joinquant !== undefined) {
      config.joinquant = { ...config.joinquant, ...body.joinquant };
    }
    if (body.custom !== undefined) {
      config.custom = body.custom;
    }
    
    saveConfig(config);
    return NextResponse.json({ success: true, message: '配置已保存' });
  } catch (e) {
    return NextResponse.json({ error: '保存失败' }, { status: 500 });
  }
}
