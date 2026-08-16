import { defineTool } from '@deepseek-ai/dsh-tools';

const name = 'dsh-tool-a-stock';
const inject = ['tools'];

function apply(ctx) {
  ctx.tools.register(defineTool({
    name: 'get_a_stock_quote',
    description: '获取A股实时行情，支持沪深股票代码如 600519(茅台)、000001(平安银行)、300750(宁德时代)',
    parameters: {
      code: { type: 'string', required: true, description: 'A股代码，如 600519、000001、300750' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { code: { type: 'string' }, price: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      try {
        const code = args.code.replace(/\s/g, '');
        // Determine market prefix
        let prefix = '';
        if (code.startsWith('6')) prefix = 'sh';
        else if (code.startsWith('0') || code.startsWith('3')) prefix = 'sz';
        else return { error: `无效的A股代码: ${code}` };

        const res = await fetch(`https://qt.gtimg.cn/q=${prefix}${code}`);
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        const text = await res.text();
        
        // Parse Tencent format
        const match = text.match(/"([^"]+)"/);
        if (!match) return { error: `未找到股票 ${code} 的数据` };
        
        const parts = match[1].split('~');
        if (parts.length < 50) return { error: '数据格式错误' };
        
        return {
          code: parts[2],
          name: parts[1],
          price: parseFloat(parts[3]),
          change: parseFloat(parts[31]),
          changePercent: parseFloat(parts[32]) + '%',
          open: parseFloat(parts[5]),
          high: parseFloat(parts[33]),
          low: parseFloat(parts[34]),
          prevClose: parseFloat(parts[4]),
          volume: parseInt(parts[6]), // 手
          amount: parseFloat(parts[37]), // 万元
          turnover: parseFloat(parts[38]) + '%',
          pe: parseFloat(parts[39]),
          marketCap: parseFloat(parts[45]), // 亿
          date: parts[30],
          source: 'Tencent Finance',
          timestamp: new Date().toISOString()
        };
      } catch (e) {
        return { error: `获取A股数据失败: ${e.message}` };
      }
    },
  }));

  ctx.tools.register(defineTool({
    name: 'get_a_stock_batch',
    description: '批量获取A股行情',
    parameters: {
      codes: { type: 'string', required: true, description: '逗号分隔的股票代码，如 600519,000001,300750' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true, properties: { count: { type: 'number' } } },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args) {
      try {
        const codes = args.codes.split(',').map(c => c.trim());
        const symbols = codes.map(code => {
          const prefix = code.startsWith('6') ? 'sh' : 'sz';
          return `${prefix}${code}`;
        }).join(',');
        
        const res = await fetch(`https://qt.gtimg.cn/q=${symbols}`);
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        const text = await res.text();
        
        const results = [];
        const lines = text.split(';').filter(l => l.trim());
        for (const line of lines) {
          const match = line.match(/"([^"]+)"/);
          if (match) {
            const parts = match[1].split('~');
            if (parts.length >= 35) {
              results.push({
                code: parts[2],
                name: parts[1],
                price: parseFloat(parts[3]),
                changePercent: parseFloat(parts[32]) + '%'
              });
            }
          }
        }
        
        return { count: results.length, stocks: results, source: 'Tencent Finance' };
      } catch (e) {
        return { error: `批量获取失败: ${e.message}` };
      }
    },
  }));
}

export { apply, inject, name };
