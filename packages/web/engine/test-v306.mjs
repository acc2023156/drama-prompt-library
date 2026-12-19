// v3.06（12-16、12-17 用户回报 19 条）：场记本多记往事／数字／外观、最后一集收线、人称连戏规则、场号与空场、台词说出「第几集」、第 1 集整集审。
//   node packages/web/engine/test-v306.mjs
import assert from 'node:assert/strict';
import { loadEngine, memoryStore } from './node-host.mjs';
const J = x => JSON.parse(JSON.stringify(x));
const E = loadEngine({ ...memoryStore([]), request: () => { throw new Error('不该叫模型'); } });

// 场号重复、只有字卡的场（回报 #64）
const dup = '【角色年龄】都成年\n\n1-3 日／家（内）／甲\n△ 甲签字。\n\n1-4 日／民政局（外）\n字卡：次日\n\n1-5 日／台阶（外）／甲、乙\n△ 两人背影。\n\n1-5 夜／厨房（内）／甲\n甲：你来了。';
const rn = E.yqRenum(dup, 0);
assert.deepEqual(rn.match(/^\d+-\d+/gm), ['1-1', '1-2', '1-3']);
assert.match(rn, /1-2 日／台阶（外）／甲、乙\n△ 字卡：次日\n△ 两人背影/);
assert.match(rn, /^【角色年龄】都成年/);
const good = '2-1 日／家（内）／甲\n△ 甲签字。\n\n2-2 夜／家（内）／甲\n甲：好。';
assert.equal(E.yqRenum(good, 1), good, '没问题的稿一字不动');
assert.equal(E.yqRenum('没有场头的稿', 0), '没有场头的稿');
assert.match(E.yqRenum(good + '\n\n2-3 夜／门口（外）\n△ 字卡：全剧终', 1), /全剧终/, '最后一场只有字卡要留着');

// 台词说出「第几集」（回报 #69）；聊剧、收集、集团不算
const w = t => E.yqEpWord(t).length;
assert.equal(w('宋绍钧（声线平稳）：你藏了五集了。'), 1);
for (const t of ['甲：我昨晚追剧追到第三集。', '甲：两集团合并了。', '甲：证据都收集好了。', '△ 字卡：第五集', '甲：你藏了五天了。']) assert.equal(w(t), 0, t);
assert.ok(E.yqSoft('甲：你藏了五集了。').some(x => /第几集/.test(x.problem)));

// 场记本：新栏位存得下、写得出来；旧作品没有新栏位也不坏
const D = { title: '剧', logline: 'x', cast: [], outline: Array.from({ length: 6 }, () => ({ event: 'e', hook: 'h' })), eps: ['1-1 日／家（内）／甲\n甲：好。'],
  logs: [J(E.yqLogParse({ past: ['外婆是夏明漪的外婆'], nums: ['汇款 两千六百万'], looks: ['沈星左手缠纱布'], open: ['王董是谁（第 1 集起）'], items: 'x' }))] };
assert.match(E.yqLogText(D, 1), /关系与往事：外婆是夏明漪的外婆[\s\S]*数字与名称：汇款 两千六百万[\s\S]*外观与伤：沈星左手缠纱布/);
assert.deepEqual(J(E.yqOpen(D, 1)), ['王董是谁（第 1 集起）']);
assert.doesNotThrow(() => E.yqLogText({ ...D, logs: [{ events: ['旧'] }] }, 1));

// 规则进了写稿与审稿
const W = { ...E.WZ_DEF, heat: '正常', mins: 1 };
assert.match(E.yqEpPrompt(D, W, 1), /【人称与连戏】[\s\S]*不把上一集最后一场重演一遍/);
assert.doesNotMatch(E.yqEpPrompt({ ...D, eps: [] }, W, 0), /上一集最后一场重演/);
assert.match(E.yqCheckPrompt(D, W, 1, '稿'), /同一件事在两场各演一次[\s\S]*主客写反/);

// 审稿过滤：角色的谎话照旧不算；编剧写错的金额、期限（slip）要留下来改（回报 #30、#67、#71）
const iss = (slip) => [{ where: '5-1', line: '戚铮（慢条斯理）：俞工，三天到了。', problem: '期限前后不一致', fix: '改成还剩两天', slip }];
assert.equal(E.yqLieFilter(iss(false)).length, 0);
assert.equal(E.yqLieFilter(iss(undefined)).length, 0);
assert.equal(E.yqLieFilter(iss(true)).length, 1);
assert.match(E.yqPatchPrompt(D, W, 1, '稿', iss(true)), /1\. 【写错】5-1/);
assert.doesNotMatch(E.yqPatchPrompt(D, W, 1, '稿', iss(false)), /1\. 【写错】/);

// 12-19 实测：审稿意见格式坏掉，整集等于没审
const PJ = t => J(E.parseJSON(t));
assert.equal(PJ('[{"where":"2-1","problem":"重演"},{"where":"2-5","problem":"重复"}]').issues.length, 2, '最外层是清单');
assert.equal(PJ('```json\n{"issues":[{"where":"5-3","line":"闷声："林砚。"他一滞","problem":"叫"林砚"太早","slip":false}]}\n```').issues[0].line, '闷声："林砚。"他一滞');
assert.equal(PJ('{"issues":[{"line":"她叫住他："林砚。"","fix":"删"}]}').issues[0].fix, '删');
assert.equal(PJ('{"edits":[{"old":"甲：好。\n乙：行","new":""}]}').edits[0].old, '甲：好。\n乙：行');
assert.deepEqual(PJ('{"a":["x","y"],"b":{"c":1}}'), { a: ['x', 'y'], b: { c: 1 } }, '好的 JSON 原样');
assert.throws(() => E.parseJSON('没有 JSON'));
// 混进拼音、女性喉结
assert.equal(E.yqTidy('邹衡：明天dé材料，谁担de责任？'), '邹衡：明天的材料，谁担的责任？');
assert.equal(E.yqTidy('△ 他吻她喉结下方，他喉结动了一下。code de 不动'), '△ 他吻她喉咙下方，他喉结动了一下。code de 不动');
// 同集重演的场
const A1 = '2-4 夜／茶室（内）／甲、乙\n△ 她低头把那份合同从头到尾看了一遍，笔尖停在签名栏上方。\n△ 他从口袋里掏出一张纸巾递给她，自己把衬衫扣子重新系好。\n△ 窗外的灯一盏一盏亮起来，映在她手边的玻璃杯上。';
const B1 = A1.replace('2-4', '2-5').replace('从头到尾看了一遍', '又看了一遍').replace('一盏一盏亮起来', '次第亮起');
const C1 = '2-6 夜／茶室（内）／甲、乙\n△ 他推门走出去，铁门合上的闷响在走廊里弹回来很久。\n△ 她把凉掉的茶一口喝完，杯子倒扣在桌面正中间。\n△ 手机屏幕亮了，陌生号码发来一张三年前的照片。';
assert.deepEqual(E.yqDedupe([A1, B1, C1].join('\n\n'), '').match(/^\d+-\d+/gm), ['2-1', '2-2']);
assert.equal(E.yqReplay(C1, A1), false);

// 整条流程：假模型
const sse = out => { const enc = new TextEncoder(); return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: out }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n')); c.close(); } }), { status: 200, headers: { 'Content-Type': 'text/event-stream' } }); };
const FIX = '戚铮：王董就是当年收走地皮的人，今天他到案了。';
async function run(mins, n, miss, over = {}) {
  const ev = [];
  const request = body => { const p = body.messages[0].content, ep = +(p.match(/第 (\d+) 集/) || [0, 0])[1]; let out;
    if (/你是短剧场记/.test(p)) { ev.push('log' + ep); out = JSON.stringify({ events: ['e' + ep], open: ['王董是谁'] }); }
    else if (/最后一集，以及写这集之前还没收的线/.test(p)) { ev.push('close?'); out = JSON.stringify({ miss }); }
    else if (/还没交代：/.test(p)) { ev.push('close!'); out = `${n}-1 夜／房（内）／甲、戚铮\n△ 甲站着，看向窗外的灯。\n甲：好，我等你把话说完。\n${FIX}`; }
    else if (/你是短剧审稿/.test(p)) { ev.push('check' + ep + ':' + (p.split('剧本：\n').pop().match(/^\d+-\d+\s/gm) || []).length); out = '{"issues":[]}'; }
    else if (/排分场大纲/.test(p)) out = JSON.stringify({ scenes: Array.from({ length: 6 }, (_, k) => ({ time: '夜', place: '房' + k, io: '内', people: ['甲'], beat: '对峙' + k })) });
    else { const m = p.match(/第 (\d+)–(\d+) 场/) || [0, 1, 1]; ev.push('draft' + ep); out = Array.from({ length: m[2] - m[1] + 1 }, (_, k) => `${ep}-${+m[1] + k} 夜／房（内）／甲\n△ 甲站着，看向窗外的灯${ep}${k}。\n甲：好，我等你把话说完${ep}。`).join('\n\n'); }
    return Promise.resolve(sse(out)); };
  const outline = Array.from({ length: n }, (_, k) => ({ title: '集' + (k + 1), event: '事件' + (k + 1), hook: '钩子', love: '', must: '' }));
  const db = memoryStore([{ id: 'w', title: '', W: { heat: '正常', depth: '重度', mins, eps: n, ...over }, gen: { engine: 'yq', status: 'writing', data: { title: '剧', logline: 'x', outline, eps: [], cast: [{ name: '甲', role: '女主', bio: '30 岁' }], ...(over.data || {}) } } }]);
  await loadEngine({ ...db, request }).yqDrive('w');
  const g = db.getWork('w').gen; assert.equal(g.status, 'done', g.err); assert.equal(g.data.eps.filter(Boolean).length, n);
  return { ev, eps: g.data.eps };
}
const [a, b, c, s, long] = await Promise.all([run(1, 6, ['王董是谁']), run(1, 6, []), run(1, 3, ['x']), run(1, 6, ['王董是谁'], { data: { season: { k: 0, S: 2, title: '一' } } }), run(5, 6, ['王董是谁'])]);
assert.ok(a.eps[5].includes(FIX), '没交代的线要补进最后一集');
assert.ok(!a.eps.slice(0, 5).some(t => t.includes(FIX)));
assert.ok(a.ev.indexOf('draft6') > a.ev.indexOf('log5'), '最后一集要等第 5 集的场记本：' + a.ev.join(','));
assert.ok(a.ev.indexOf('draft3') < a.ev.indexOf('log2'), '中间集照旧两集同时写');
assert.ok(b.ev.includes('close?') && !b.ev.includes('close!'), '都交代了就不补');
assert.ok(!c.ev.includes('close?'), '没有场记本的短剧不问');
assert.ok(!s.ev.includes('close?'), '还有下一季就不硬收');
assert.ok(long.eps[5].includes(FIX), '长集也收线');
assert.ok(long.ev.includes('check1:6'), '长集第 1 集要整集审一次：' + long.ev.filter(x => /check1/.test(x)));
assert.equal(long.ev.filter(x => /^check1:/.test(x)).length, 1);
console.log('test-v306 ok');
