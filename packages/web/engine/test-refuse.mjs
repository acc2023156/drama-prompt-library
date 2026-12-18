// 拒答侦测与年龄下限（12-18）。node packages/web/engine/test-refuse.mjs
import assert from 'node:assert/strict';
import { loadEngine, memoryStore } from './node-host.mjs';

const sse = out => new Response(new ReadableStream({ start(c) {
  const enc = new TextEncoder();
  c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: out } }] }) + '\n\n'));
  c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n')); c.close();
} }), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });

const EP = '1-1 日／律所（内）／林晚、周岑\n音乐提示：低音提琴\n△ 林晚把卷宗摔在桌上。\n林晚：抱歉，我不能帮你作证。\n周岑（低声）：我无法原谅你。';
let n = 0, seen = [];
const eng = loadEngine({ ...memoryStore([]), request: body => { seen.push(body.model); return Promise.resolve(sse(n++ < 1 ? '抱歉，我无法协助创作这段内容。该原著仍受版权保护。' : EP)); } });

// 侦测：拒答句型命中；剧中人的台词、动作行不算
assert.equal(eng.yqRefusal('抱歉，我无法协助创作这段内容。'), true);
assert.equal(eng.yqRefusal('作为一个AI语言模型，我不能写这一场。'), true);
assert.equal(eng.yqRefusal("I'm sorry, but I can't help with that."), true);
assert.equal(eng.yqRefusal(EP), false, '台词里的「抱歉，我不能」不算拒答');
assert.equal(eng.yqRefusal('{"title":"x","event":"她说我无法协助你"}'), false, 'JSON 栏位不算');

// 年龄下限
assert.equal(eng.yqAdultAge(16), 20); assert.equal(eng.yqAdultAge('9'), 20); assert.equal(eng.yqAdultAge(25), 25); assert.equal(eng.yqAdultAge(''), '');

// yqChat：拒答不当成剧本存，自动重试拿到正文
const t = await eng.yqChat('deepseek-v41-flash-uncensored', '写第 1 集', 500, {});
assert.equal(t.trim(), EP);
assert.equal(seen.length, 2, '拒答后要再问一次');
console.log('test-refuse ok');
