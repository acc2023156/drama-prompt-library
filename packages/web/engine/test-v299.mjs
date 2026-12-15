// v2.99（12-15 瑶依然《百万相亲局》评分报告）：亲密戏占比、轻点没回应、真实品牌、还没收的线、体位重复、同时写 6 路。
//   node packages/web/engine/test-v299.mjs
import assert from 'node:assert/strict';
import { loadEngine, memoryStore } from './node-host.mjs';

const J = x => JSON.parse(JSON.stringify(x)); // 引擎跑在 vm 里，回传的阵列原型不同，先转成本地的再比
const sleep = ms => new Promise(r => setTimeout(r, ms));
const db0 = memoryStore([]);
const E = loadEngine({ ...db0, request: () => { throw new Error('不该叫模型'); } });

// 占比目标
assert.equal(E.yqLoveTarget({ heat: '高尺度' }), 0.45);
assert.equal(E.yqLoveTarget({ heat: '正常' }), 0);
assert.equal(E.yqLoveTarget({ heat: '点到为止', core: '亲密戏 60%' }), 0);
assert.equal(E.yqLoveTarget({ heat: '正常', core: '肉戏要占 50%以上' }), 0.5);
assert.equal(E.yqLoveTarget({ heat: '高尺度', core: '床戏约 30％' }), 0.3);
assert.equal(E.yqLoveTarget({ heat: '高尺度', style: 'faith', premium: true, mode: 'novel' }) >= 0, true);

// 各场字数：亲密场分到占比
const W = { heat: '高尺度', mins: 5, wpm: 400 };
const plan = [{ beat: '对峙' }, { beat: '试探' }, { beat: '两人上床', love: true }, { beat: '收尾' }];
const L = E.yqSceneLens(W, plan), tot = L.reduce((n, x) => n + x.per, 0);
assert.ok(Math.abs(L[2].per / tot - 0.45) < 0.02, '亲密场约 45%：' + L[2].per + '/' + tot);
assert.equal(L[0].per, L[1].per);
assert.deepEqual(J(E.yqSceneLens({ heat: '正常', mins: 5 }, plan).map(x => x.per)), [500, 500, 500, 500]);
const bp = E.yqBatchPrompt({ title: '剧', logline: 'x', cast: [], outline: [{ event: 'e', hook: 'h' }], eps: [] }, W, 0, plan, 2, 4, '');
assert.match(bp, /1-3 约 \d+ 字（不超过 \d+），亲密戏照尺度完整展开/);

// 占比量测：只算亲密场
const HOT = '1-2 夜／卧室（内）／甲、乙\n△ 两人赤裸相拥，律动加快。\n甲（喘息）：别停。\n△ 她在高潮里呻吟。';
const PLAIN = '1-1 日／客厅（内）／甲、乙\n△ 甲把文件摔在桌上。\n甲：你骗我。\n乙：我没有。\n△ 乙转身走向门口，停住。';
const s1 = E.yqLoveShare(PLAIN + '\n\n' + HOT);
assert.ok(s1 > 0.3 && s1 < 0.7, '占比 ' + s1);
assert.equal(E.yqLoveShare(PLAIN), 0);

// 轻点没被回应
const EASE = '2-5 夜／卧室（内）／佩珊、子昂\n△ 两人赤裸，律动越来越快。\n佩珊：啊——轻一点……太重了——\n△ 子昂换个角度，顶得更深，她在高潮里呻吟。';
const HEED = '2-5 夜／卧室（内）／佩珊、子昂\n△ 两人赤裸，律动越来越快。\n佩珊：轻一点……\n△ 子昂放慢，低声问：疼吗？她摇头，在高潮里呻吟。';
assert.equal(E.yqEaseMiss(EASE).length, 1);
assert.equal(E.yqEaseMiss(EASE)[0].head, '2-5');
assert.equal(E.yqEaseMiss(HEED).length, 0);
assert.equal(E.yqEaseMiss(PLAIN.replace('你骗我', '轻点，你更快了')).length, 0, '不是亲密场不算');

// 真实品牌
assert.deepEqual(J(E.yqBrands('他开着保时捷，手上戴劳力士，喝星巴克。')), ['保时捷', '劳力士', '星巴克']);
assert.deepEqual(J(E.yqBrands('她回了微信，宝马驹在草原上跑')), []);
const soft = E.yqSoft(EASE + '\n\n3-1 日／车库（内）／子昂\n△ 子昂坐进保时捷。');
assert.deepEqual(J(soft.map(x => x.problem.slice(0, 4))), ['同意节奏', '用了真实']);
assert.ok(E.yqAdvice(EASE).some(x => /轻点或慢点没被回应/.test(x)));

// 体位、场合重复 → 下一集提示换
const used = { title: '剧', outline: Array(5).fill({ event: 'e', hook: 'h' }), eps: [
  '1-4 夜／浴室（内）／甲、乙\n△ 她跨坐在他身上，两人赤裸，节奏渐快，她在高潮里呻吟。',
  '2-4 夜／卧室（内）／甲、乙\n△ 她跨坐上去，赤裸的腰律动，节奏越来越快，高潮时呻吟。'] };
const lock = E.yqLoveLock(used, { heat: '高尺度' }, 2);
assert.match(lock, /跨坐／女上/); assert.match(lock, /节奏由慢到快/); assert.match(lock, /轻点/);

// 还没收的线：最后三集与最后一集的要求
const D = { outline: Array(10).fill({}), logs: [{ events: ['甲知道了身世'], open: ['三年前城东地皮的旧怨（第 2 集起）'] }] };
assert.match(E.yqLogText(D, 1), /本集提到的话要往前推进/);
assert.doesNotMatch(E.yqLogText(D, 1), /场记本[^\n]*\n[^\n]*还没收的线：/);
const D2 = { ...D, logs: Array(8).fill(null).concat([{ open: ['周六家宴（第 10 集起）'] }]) };
assert.match(E.yqLogText(D2, 9), /这是最后一集：这些线全部要在本集交代/);
assert.match(E.yqLogText({ ...D2, logs: Array(7).fill(null).concat([{ open: ['x'] }]) }, 8), /已经是最后三集/);

// 同时写 6 路：精品剧 10 分钟一集 13 场 → 7 批，最多 6 批同时写
assert.equal(E.YQ_PAR, 6);
let inflight = 0, peak = 0;
const fake = body => {
  const p = body.messages[0].content;
  let out;
  if (/排分场大纲/.test(p)) out = JSON.stringify({ scenes: Array.from({ length: 12 }, (_, k) => ({ time: '夜', place: '房' + k, io: '内', people: ['甲'], beat: k === 5 ? '两人上床' : '对峙' + k, love: k === 5 })) });
  else if (/JSON/.test(p)) out = JSON.stringify({ issues: [], items: [] });
  else { const m = p.match(/第 (\d+)–(\d+) 场/) || [0, 1, 1]; out = Array.from({ length: m[2] - m[1] + 1 }, (_, k) => `1-${+m[1] + k} 夜／房（内）／甲\n△ 甲站着。\n甲：好。`).join('\n\n'); }
  inflight++; peak = Math.max(peak, inflight);
  const enc = new TextEncoder();
  return Promise.resolve(new Response(new ReadableStream({ async start(c) { await sleep(30); inflight--; c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n')); c.close(); } }), { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
};
const db = memoryStore([]);
const E2 = loadEngine({ ...db, request: fake });
const d = { title: '剧', logline: 'x', cast: [{ name: '甲', role: '女主', bio: '30 岁' }], outline: [{ title: '一', event: 'e', hook: 'h' }], eps: [] };
await E2.yqWriteEpisode(d, { ...E2.WZ_DEF, heat: '正常', depth: '轻度', premium: true, mins: 10, eps: 1 }, 0, {});
assert.equal(peak, 6, '同时写的批数 ' + peak);
// 一般 5 分钟一集只有 6 场：改成一场一批，6 场同时写（原本两场一批只有 3 路）
peak = 0;
const d5 = { ...d, eps: [], part: {} };
await E2.yqWriteEpisode(d5, { ...E2.WZ_DEF, heat: '正常', depth: '轻度', mins: 5, eps: 1 }, 0, {});
assert.equal(peak, 6, '5 分钟一集同时写的批数 ' + peak);

console.log('OK：v2.99 亲密戏占比、轻点回应、品牌、还没收的线、体位重复、同时写 6 路');
