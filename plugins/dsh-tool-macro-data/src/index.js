import { defineTool } from '@deepseek-ai/dsh-tools';

const name = 'dsh-tool-macro-data';
const inject = ['tools'];

const WORLD_BANK_BASE = 'https://api.worldbank.org/v2';

// Common economic indicators
const INDICATORS = {
  'GDP': 'NY.GDP.MKTP.CD',
  'GDP_GROWTH': 'NY.GDP.MKTP.KD.ZG',
  'GDP_PER_CAPITA': 'NY.GDP.PCAP.CD',
  'CPI': 'FP.CPI.TOTL.ZG',
  'UNEMPLOYMENT': 'SL.UEM.TOTL.ZS',
  'POPULATION': 'SP.POP.TOTL',
  'EXPORTS': 'NE.EXP.GNFS.CD',
  'IMPORTS': 'NE.IMP.GNFS.CD',
  'DEBT_GDP': 'GC.DOD.TOTL.GD.ZS',
  'FDI': 'BX.KLT.DINV.CD.WD',
};

const COUNTRIES = {
  'CN': 'CHN', 'US': 'USA', 'JP': 'JPN', 'DE': 'DEU', 'GB': 'GBR',
  'FR': 'FRA', 'IN': 'IND', 'KR': 'KOR', 'BR': 'BRA', 'CA': 'CAN',
};

function apply(ctx) {
  ctx.tools.register(defineTool({
    name: 'get_economic_indicator',
    description: '查询世界银行宏观经济指标，支持GDP、CPI、失业率、人口等，覆盖全球200+国家',
    parameters: {
      indicator: { type: 'string', required: true, description: '指标名称：GDP/GDP_GROWTH/CPI/UNEMPLOYMENT/POPULATION/EXPORTS/IMPORTS等' },
      country: { type: 'string', required: true, description: '国家代码：CN/US/JP/DE/GB/FR/IN等' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { value: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      try {
        const indicatorCode = INDICATORS[args.indicator.toUpperCase()];
        if (!indicatorCode) {
          return { error: `不支持的指标: ${args.indicator}`, available: Object.keys(INDICATORS) };
        }
        
        const countryCode = COUNTRIES[args.country.toUpperCase()] || args.country.toUpperCase();
        
        const res = await fetch(`${WORLD_BANK_BASE}/country/${countryCode}/indicator/${indicatorCode}?format=json&per_page=5&date=2020:2025`);
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        
        const data = await res.json();
        if (!data[1] || data[1].length === 0) {
          return { error: `未找到 ${args.country} 的 ${args.indicator} 数据` };
        }
        
        const latest = data[1].find(d => d.value !== null);
        if (!latest) {
          return { error: '暂无有效数据' };
        }
        
        return {
          indicator: args.indicator,
          indicatorName: latest.indicator.value,
          country: args.country,
          countryName: latest.country.value,
          year: latest.date,
          value: latest.value,
          unit: latest.unit || '',
          source: 'World Bank',
          timestamp: new Date().toISOString()
        };
      } catch (e) {
        return { error: `获取经济数据失败: ${e.message}` };
      }
    },
  }));

  ctx.tools.register(defineTool({
    name: 'compare_countries',
    description: '对比多个国家的经济指标',
    parameters: {
      indicator: { type: 'string', required: true, description: '指标名称' },
      countries: { type: 'string', required: true, description: '逗号分隔的国家代码，如 CN,US,JP,DE' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { count: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      try {
        const indicatorCode = INDICATORS[args.indicator.toUpperCase()];
        if (!indicatorCode) {
          return { error: `不支持的指标: ${args.indicator}` };
        }
        
        const countries = args.countries.split(',').map(c => c.trim().toUpperCase());
        const results = [];
        
        for (const country of countries) {
          const countryCode = COUNTRIES[country] || country;
          const res = await fetch(`${WORLD_BANK_BASE}/country/${countryCode}/indicator/${indicatorCode}?format=json&per_page=1`);
          if (res.ok) {
            const data = await res.json();
            if (data[1] && data[1].length > 0) {
              const latest = data[1].find(d => d.value !== null);
              if (latest) {
                results.push({
                  country: latest.country.value,
                  year: latest.date,
                  value: latest.value
                });
              }
            }
          }
        }
        
        return {
          indicator: args.indicator,
          count: results.length,
          comparison: results,
          source: 'World Bank'
        };
      } catch (e) {
        return { error: `对比失败: ${e.message}` };
      }
    },
  }));
}

export { apply, inject, name };
