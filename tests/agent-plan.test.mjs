// parseAgentPlan 回归测试：三条 JSON 提取路径 + 工具资源合并 + 降级构建
import assert from 'node:assert/strict';

class StorageMock {
  constructor() { this.data = new Map(); }
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
}
globalThis.localStorage = new StorageMock();

const { parseAgentPlan, buildFallbackPlan } = await import('../js/services/llmService.js');

const basePlan = {
  title: '测试攻略',
  summary: '一句话总结',
  reasoning: '推理说明',
  recommendations: [
    { name: '西湖', type: 'park', lat: 30.2, lng: 120.1, reason: '经典', matchScore: 90 }
  ]
};

// 1. 直接 JSON
{
  const plan = parseAgentPlan(JSON.stringify(basePlan), [], {});
  assert.equal(plan.title, '测试攻略');
  assert.equal(plan.summary, '一句话总结');
  assert.ok(Array.isArray(plan.recommendations) && plan.recommendations.length === 1);
  assert.equal(plan.recommendations[0].name, '西湖');
  console.log('✓ 直接 JSON 解析');
}

// 2. markdown 代码块包裹
{
  const raw = '好的，这是攻略：\n```json\n' + JSON.stringify(basePlan) + '\n```\n以上仅供参考。';
  const plan = parseAgentPlan(raw, [], {});
  assert.equal(plan.title, '测试攻略');
  console.log('✓ markdown 代码块提取');
}

// 3. 裸 JSON 埋在文本中
{
  const raw = '攻略如下 ' + JSON.stringify(basePlan) + ' 请查收';
  const plan = parseAgentPlan(raw, [], {});
  assert.equal(plan.title, '测试攻略');
  console.log('✓ 裸 JSON 提取');
}

// 4. 无法解析时从工具结果降级构建（不抛异常）
{
  const toolCalls = [
    { name: 'search_places', result: { results: [{ name: '公园A', lat: 1, lng: 2, type: 'park', address: '某地' }] } }
  ];
  const plan = parseAgentPlan('完全不是 JSON 的回复', toolCalls, {});
  assert.ok(plan && typeof plan === 'object');
  assert.ok(Array.isArray(plan.recommendations));
  console.log('✓ 降级构建不抛异常');
}

// 5. 工具调用中的链接资源合并进 plan
{
  const toolCalls = [
    { name: 'search_tickets', result: { results: [{ label: '12306', url: 'https://www.12306.cn' }] } },
    { name: 'search_hotels', result: { results: [{ label: '携程', url: 'https://hotels.ctrip.com' }] } }
  ];
  const plan = parseAgentPlan(JSON.stringify({ ...basePlan, tickets: [] }), toolCalls, {});
  assert.ok(plan.tickets.length === 1 && plan.tickets[0].url === 'https://www.12306.cn');
  assert.ok(plan.hotels.length === 1 && plan.hotels[0].label === '携程');
  console.log('✓ 工具链接资源合并');
}

// 6. buildFallbackPlan 独立调用返回可用结构
{
  const plan = buildFallbackPlan([], {});
  assert.ok(plan && typeof plan === 'object');
  assert.ok(Array.isArray(plan.recommendations));
  console.log('✓ buildFallbackPlan 空入参安全');
}

console.log('agent-plan: all assertions passed');
