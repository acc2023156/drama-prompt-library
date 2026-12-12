/* 自研新版的全站排队：GPU 实测同时只撑得住 4～5 路，多送只会在 GPU 前面挤、谁都变慢。
   这里用一个 Durable Object 当计数器：同时最多 CAP 路，留 RESERVE 路给正式写作（测试台不能用），
   每个帐号最多 PER_USER 路；排队时优先级高的先上（2 写稿等主要步骤 ＞ 1 精简、场记本 ＞ 0 测试台），同级先来先上。
   状态只放记忆体：物件被回收时队伍清空，顶多短暂多放几路，不会卡死。 */
const CAP = 32, RESERVE = 2, PER_USER = 8;  // 12-12 主管定：模型端并发开到 32，先放宽压测（原 5／1／2）
const HOLD = 15000;           // 排队中每 15 秒回报一次位置（Worker 每次调用的子请求有上限，不能每秒问）
const STALE = 30000;          // 排队的人 30 秒没再来问，当作已经离开
const LEASE = 8 * 60000;      // 拿到名额 8 分钟还没归还（Worker 被强制结束），收回

export class Gate {
  constructor() { this.slots = new Map(); this.wait = new Map(); }

  order() { return [...this.wait.values()].sort((a, b) => b.prio - a.prio || a.t - b.t); }
  used(uid) { let n = 0; for (const s of this.slots.values()) if (s.uid === uid) n++; return n; }
  grant() {
    const now = Date.now();
    for (const [k, s] of this.slots) if (now - s.t > LEASE) this.slots.delete(k);
    for (const [k, x] of this.wait) if (!x.wake && now - x.seen > STALE) this.wait.delete(k);
    while (this.slots.size < CAP) {
      const c = this.order().find(x => (x.prio > 0 || this.slots.size < CAP - RESERVE) && this.used(x.uid) < PER_USER);
      if (!c) break;
      this.wait.delete(c.ticket);
      this.slots.set(c.ticket, { uid: c.uid, prio: c.prio, t: now });
      if (c.wake) c.wake();
    }
  }
  leave(ticket) {
    this.slots.delete(ticket);
    const x = this.wait.get(ticket); if (x) { this.wait.delete(ticket); if (x.wake) x.wake(); }
    this.grant();
  }

  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1);
    if (op === 'stats') { this.grant(); return Response.json({ busy: this.slots.size, waiting: this.wait.size, cap: CAP }); }
    const { ticket, prio = 2, uid = '?', hold = true } = await req.json().catch(() => ({}));
    if (!ticket) return Response.json({ error: 'no ticket' }, { status: 400 });
    if (op === 'leave') { this.leave(ticket); return Response.json({ ok: true }); }
    // enter：拿到名额回 {ok:true}；还在排就最多等 HOLD，回 {pos: 前面还有几个}
    if (this.slots.has(ticket)) return Response.json({ ok: true });
    let x = this.wait.get(ticket);
    if (!x) { x = { ticket, prio: prio === 0 || prio === 1 ? prio : 2, uid: String(uid), t: Date.now() }; this.wait.set(ticket, x); }
    x.seen = Date.now();
    this.grant();
    if (this.slots.has(ticket)) return Response.json({ ok: true });
    if (!hold) return Response.json({ pos: this.order().findIndex(y => y.ticket === ticket) });
    await new Promise(res => { const tm = setTimeout(res, HOLD); x.wake = () => { clearTimeout(tm); res(); }; });
    x.wake = null; x.seen = Date.now();
    if (this.slots.has(ticket)) return Response.json({ ok: true });
    if (!this.wait.has(ticket)) return Response.json({ error: 'gone' }, { status: 410 });
    return Response.json({ pos: this.order().findIndex(y => y.ticket === ticket) });
  }
}
