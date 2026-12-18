// 在 Node 里用假的模型跑完一部，确认引擎离开网页也能用（不连网、不扣点）。
//   node packages/web/engine/test-node.mjs
import assert from 'node:assert/strict';
import { loadEngine, memoryStore } from './node-host.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const EP = n => `${n}-1 日／律所（内）／林晚、周岑\n音乐提示：低音提琴\n△ 林晚把卷宗摔在桌上。\n林晚：你要我假扮你女友？\n周岑：只演到开庭那天。\n△ 两人对视，谁都没退。`;

// 假模型：照提示词种类回答，用串流（SSE）回传，跟真的一样一段一段来
const calls = [];
function fakeRequest(body) {
  const p = body.messages[0].content, model = body.model;
  const json = /JSON|json/.test(p);
  let out;
  if (/分集大纲|"outline"/.test(p) && json) out = JSON.stringify({ title: '假女友证词', logline: 'x', cast: [{ name: '林晚', role: '女主', age: 26 }, { name: '周岑', role: '女主', age: 30 }],
    outline: Array.from({ length: 6 }, (_, k) => ({ title: '集' + (k + 1), event: '事件' + (k + 1), hook: '钩子', love: '', must: '' })) });
  else if (json) out = JSON.stringify({ issues: [], mustMiss: [], edits: [], items: [], scenes: [] });
  else { const m = p.match(/第 (\d+) 集/); out = EP(m ? m[1] : 1); }
  calls.push(model);
  const enc = new TextEncoder();
  const stream = new ReadableStream({ async start(c) {
    for (const piece of out.match(/[\s\S]{1,40}/g)) { await sleep(5); c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: piece } }] }) + '\n\n')); }
    c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n')); c.close();
  } });
  return Promise.resolve(new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
}

const ol = Array.from({ length: 6 }, (_, k) => ({ title: '集' + (k + 1), event: '事件' + (k + 1), hook: '钩子', love: '两人亲热', must: '' }));
const db = memoryStore([{ id: 'wnode1', title: '', W: { heat: '高尺度', depth: '重度', mins: 1, eps: 6, pair: '女女（GL）', writer: 'yinye-v4' },
  gen: { engine: 'yq', status: 'writing', data: { title: '假女友证词', outline: ol, eps: [], cast: [{ name: '林晚', role: '女主', bio: '26 岁' }, { name: '周岑', role: '女主', bio: '30 岁' }] } } }]);
const live = [];
const eng = loadEngine({ ...db, request: fakeRequest, liveText: (wid, t) => live.push(t) });

const t0 = Date.now();
await eng.yqDrive('wnode1');
await sleep(300); // 最后一集的场记本在标完成后才存
const w = db.getWork('wnode1'), g = w.gen, d = g.data;
assert.equal(g.status, 'done', '应该写完：' + g.err);
assert.equal(d.eps.filter(Boolean).length, 6);
assert.equal(Object.keys(g.epS || {}).length, 6, '每集都要记开始时间（两集同时写时用时才算得对）');
assert.ok(Object.keys(g.epS).every(k => g.epS[k] <= g.epAt[k]), '开始时间要早于完成时间');
assert.equal((d.logs || []).filter(Boolean).length, 6, '6 集场记本都要有');
assert.ok(g.tm && g.tm['写稿'] > 0 && g.tm['审稿'] > 0, '要有各步骤计时');
assert.ok(live.length > 0, '写稿时要有边写边显示');

// 后台远端停止：第 8 次请求起后端回 409（这部被停），引擎要停在「后台已停止写作」，之后不再送请求，也不自动重试
const db2 = memoryStore([{ id: 'wstop', title: '', W: { heat: '正常', mins: 1, eps: 6, writer: 'yinye-v4' },
  gen: { engine: 'yq', status: 'writing', data: { title: 'x', outline: ol, eps: [], cast: [{ name: '林晚', role: '女主', bio: '26 岁' }] } } }]);
let n2 = 0, after = 0, wids = new Set();
const eng2 = loadEngine({ ...db2, request: (body, signal, o) => { n2++; wids.add(o && o.wid); if (n2 >= 8) { after++; return Promise.resolve(new Response('{"error":"stopped"}', { status: 409, headers: { 'Content-Type': 'application/json' } })); } return fakeRequest(body); } });
await eng2.yqDrive('wstop'); await sleep(300);
const g2 = db2.getWork('wstop').gen;
assert.equal(g2.status, 'error'); assert.equal(g2.err, '后台已停止写作');
assert.ok(after <= 3, '停止后最多再送几个同时在跑的请求，实际 ' + after);
assert.deepEqual([...wids], ['wstop'], '每个请求都要带作品 ID');
console.log(`OK：远端停止，停在第 ${n2 - after} 次请求后，之后被挡 ${after} 次，状态「${g2.err}」`);
console.log(`OK：6 集、6 份场记本，${Date.now() - t0} 毫秒；模型调用 ${calls.length} 次；步骤 ${Object.keys(g.tm).join('、')}；边写边显示 ${live.length} 次`);
