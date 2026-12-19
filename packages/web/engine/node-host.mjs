// 写作引擎的 Node 外接（后台化 1-b）：把 shared.js＋writing.js 载进 vm，接上后台版 TJ_HOST。
// 跟网页版同一份引擎，差别只在 TJ_HOST：作品存哪里、模型怎么叫、进度往哪里送。
//
//   import { loadEngine, upstreamRequest } from './node-host.mjs';
//   const eng = loadEngine({ getWork, save, request: upstreamRequest(process.env) });
//   await eng.yqDrive(wid);
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = ['shared.js', 'writing.js'].map(f => readFileSync(join(HERE, f), 'utf8')).join('\n');
const EXPORTS = ['yqDrive', 'yqRefusal', 'yqAdultAge', 'yqEstSec', 'yqEmo', 'yqLineSec', 'yqMovesWorn', 'yqRun', 'yqLive', 'yqWriteEpisode', 'yqChat', 'yqJSON', 'YQ_STEPS', 'WZ_DEF',
  // 12-15 测试用：亲密戏占比、轻点回应、品牌、伏笔、体位重复
  'yqLoveTarget', 'yqLoveShare', 'yqSceneLens', 'yqEaseMiss', 'yqBrands', 'yqSoft', 'yqAdvice', 'yqLoveLock', 'yqLogText', 'yqBatchPrompt', 'YQ_PAR', 'yqLoveWc', 'yqTrim', 'yqIsLove',
  // v3.06：场号、收线、人称连戏
  'yqRenum', 'yqEpWord', 'yqLogParse', 'yqOpen', 'yqEpPrompt', 'yqCheckPrompt', 'yqLieFilter', 'yqPatchPrompt', 'parseJSON', 'yqReplay', 'yqTidy', 'yqDedupe'];

/**
 * host 需要的：
 *   getWork(wid) → 作品物件（{id, W, gen:{status, data, ...}}）
 *   save(wid, patch) → 把 patch 合并进作品的 gen
 *   request(body, signal) → fetch 的 Response（OpenAI 格式；stream:true 时回 SSE）
 * 其他（logCall、liveText、refresh…）没给就当作不做事。
 */
export function loadEngine(host) {
  const noop = () => {};
  const H = {
    logCall: noop, points: noop, needLogin: noop, noPoints: noop, liveText: noop, refresh: noop, firstEpisode: noop,
    hasPoints: async () => true, novelText: async () => null,
    ...host,
  };
  for (const k of ['getWork', 'save', 'request']) if (typeof H[k] !== 'function') throw new Error('TJ_HOST.' + k + ' 必须提供');
  const ctx = vm.createContext({
    TJ_HOST: H, console, setTimeout, clearTimeout, setInterval, clearInterval,
    AbortController, TextDecoder, TextEncoder, Response, ReadableStream, URL, structuredClone,
  });
  vm.runInContext(SRC + `\n;globalThis.__eng={${EXPORTS.join(',')}};`, ctx, { filename: 'engine' });
  return ctx.__eng;
}

/**
 * 后台直接叫上游模型（规则同 Cloudflare Worker 的 /yq 转发）：
 *   gp:<模型>      → GPTPROTO_BASE（预设 https://gptproto.com/v1）＋ GPTPROTO_KEY；gpt-*／o* 用 max_completion_tokens
 *   yinye-*、qwen38-* → QWEN_BASE ＋ QWEN_KEY
 *   其他            → YQ_BASE ＋ YQ_KEY
 */
export function upstreamRequest(env) {
  return (body, signal) => {
    const model = String(body.model || '');
    const gp = model.startsWith('gp:'), own = /^(yinye|qwen38)-/.test(model);
    const b = { ...body };
    if (gp) {
      b.model = model.slice(3);
      if (/^(gpt-|o\d)/.test(b.model) && b.max_tokens) { b.max_completion_tokens = b.max_tokens; delete b.max_tokens; delete b.temperature; }
    }
    const base = (gp ? (env.GPTPROTO_BASE || 'https://gptproto.com/v1') : own ? env.QWEN_BASE : env.YQ_BASE || '').replace(/\/v1\/?$/, '');
    const key = gp ? env.GPTPROTO_KEY : own ? env.QWEN_KEY : env.YQ_KEY;
    if (!base || !key) throw new Error('缺上游设定：' + (gp ? 'GPTPROTO' : own ? 'QWEN' : 'YQ') + '_BASE／_KEY');
    return fetch(base + '/v1/chat/completions', {
      method: 'POST', signal, body: JSON.stringify(b),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    });
  };
}

/** 记忆体里的作品库（测试用；正式后台换成资料库） */
export function memoryStore(works = []) {
  const m = new Map(works.map(w => [w.id, w]));
  return {
    getWork: wid => m.get(wid),
    // 跟网页版 updateGen 一样：patch 为 null 就清掉 gen；作品没自订剧名时沿用大纲产生的剧名
    save: (wid, patch) => {
      const w = m.get(wid); if (!w) return null;
      w.gen = patch === null ? null : { ...(w.gen || {}), ...patch };
      if (w.gen && w.gen.data && w.gen.data.title && !String((w.W || {}).title || '').trim()) w.title = w.gen.data.title;
      return w;
    },
    all: () => [...m.values()],
  };
}
