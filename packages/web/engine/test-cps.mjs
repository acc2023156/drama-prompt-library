// 语速与集长估算（12-18）。node packages/web/engine/test-cps.mjs
import assert from 'node:assert/strict';
import { loadEngine, memoryStore } from './node-host.mjs';
const eng = loadEngine({ ...memoryStore([]), request: () => { throw new Error('不该叫模型'); } });

assert.equal(eng.yqEmo('怒吼'), '激动'); assert.equal(eng.yqEmo('低声'), '低落'); assert.equal(eng.yqEmo(''), '平常'); assert.equal(eng.yqEmo('笑'), '平常');
// 一句 55 字的平常台词：5.5 字/秒 → 10 秒；激动 7 字/秒 → 约 7.9 秒；低落 3 字/秒 → 约 18.3 秒
const L55 = '字'.repeat(55);
const ep = e => `1-1 日／客厅（内）／甲、乙\n音乐提示：钢琴\n甲（${e}）：${L55}`;
assert.equal(eng.yqEstSec(ep('平静')).sec, 10);
assert.equal(eng.yqEstSec(ep('吼')).sec, 8);
assert.equal(eng.yqEstSec(ep('哽咽')).sec, 18);
// 动作行至少 1.5 秒；场头、音乐提示、字卡不算
const act = '1-1 日／客厅（内）／甲\n音乐提示：钢琴\n△ 字卡：三年后\n△ 门开了。\n△ ' + '字'.repeat(30);
assert.equal(eng.yqEstSec(act).act, 7); // 1.5 + 30/6
// 一句台词最少要几秒：按该档上限（平常 6 字/秒）
assert.equal(Math.round(eng.yqLineSec('字'.repeat(60), '平常')), 10);
console.log('test-cps ok');
