import { defineTool } from '@deepseek-ai/dsh-tools';

const name = 'dsh-tool-fund-data';
const inject = ['tools'];

const EASTMONEY_FUND_BASE = 'https://fundgz.1234567.com.cn/js';

function apply(ctx) {
  ctx.tools.register(defineTool({
    name: 'get_fund_nav',
    description: '查询基金净值和估值，输入基金代码如 000001、110011、519068',
    parameters: {
      fund_code: { type: 'string', required: true, description: '基金代码，如 000001、110011' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { nav: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      try {
        const fundCode = args.fund_code.replace(/\s/g, '');
        
        // Try East Money fund API
        const res = await fetch(`https://fund.eastmoney.com/pingzhongdata/${fundCode}.js`, {
          headers: {
            'Referer': 'https://fund.eastmoney.com/',
            'User-Agent': 'Mozilla/5.0'
          }
        });
        
        if (!res.ok) {
          // Fallback to 1234567 API
          const res2 = await fetch(`${EASTMONEY_FUND_BASE}/${fundCode}.js`);
          if (!res2.ok) throw new Error(`API error: ${res2.status}`);
          const text2 = await res2.text();
          const match2 = text2.match(/jsonpgz\((.*)\)/);
          if (match2) {
            const data = JSON.parse(match2[1]);
            return {
              fundCode: data.fundcode,
              name: data.name,
              nav: parseFloat(data.dwjz), // 单位净值
              estimatedNav: parseFloat(data.gsz), // 估算净值
              estimatedChange: data.gszzl + '%', // 估算涨幅
              date: data.jzrq, // 净值日期
              time: data.gztime, // 估值时间
              source: '天天基金'
            };
          }
          return { error: `未找到基金 ${fundCode} 的数据` };
        }
        
        const text = await res.text();
        // Parse fund data
        const nameMatch = text.match(/fS_name="([^"]+)"/);
        const navMatch = text.match(/Data_netWorthTrend = (\[.*?\]);/s);
        
        if (!nameMatch) return { error: `未找到基金 ${fundCode} 的数据` };
        
        let navData = null;
        if (navMatch) {
          try {
            const data = JSON.parse(navMatch[1]);
            if (data.length > 0) {
              const latest = data[data.length - 1];
              navData = {
                nav: latest.y,
                date: new Date(latest.x).toISOString().split('T')[0]
              };
            }
          } catch (e) {}
        }
        
        return {
          fundCode,
          name: nameMatch[1],
          nav: navData?.nav,
          date: navData?.date,
          source: '东方财富',
          timestamp: new Date().toISOString()
        };
      } catch (e) {
        return { error: `获取基金数据失败: ${e.message}` };
      }
    },
  }));

  ctx.tools.register(defineTool({
    name: 'search_fund',
    description: '搜索基金，输入关键词如"沪深300"、"新能源"、"医药"',
    parameters: {
      keyword: { type: 'string', required: true, description: '搜索关键词' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { count: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      try {
        // Use East Money fund search API
        const res = await fetch(`https://fundsuggest.eastmoney.com/FundSearch/api/FundSearchAPI.ashx?m=10&t=700&IsNeedBaseInfo=0&IsNeedZTInfo=0&Key=${encodeURIComponent(args.keyword)}&callback=`, {
          headers: {
            'Referer': 'https://fund.eastmoney.com/',
            'User-Agent': 'Mozilla/5.0'
          }
        });
        
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        const text = await res.text();
        
        // Parse JSONP response
        const match = text.match(/\((.*)\)/);
        if (!match) return { error: '搜索失败' };
        
        const data = JSON.parse(match[1]);
        if (!data.Datas || data.Datas.length === 0) {
          return { error: `未找到与"${args.keyword}"相关的基金` };
        }
        
        const results = data.Datas.slice(0, 10).map(item => ({
          code: item.CODE,
          name: item.NAME,
          type: item.FundBaseType,
          nav: item.NAV,
          date: item.PDate
        }));
        
        return {
          keyword: args.keyword,
          count: results.length,
          funds: results,
          source: '东方财富'
        };
      } catch (e) {
        return { error: `搜索失败: ${e.message}` };
      }
    },
  }));
}

export { apply, inject, name };
