/* 引擎与画面共用的纯函数（后台化 1-b：从 site-template.html 搬出；不碰画面与储存，Node 也能用） */
/* 长篇（超过 40 万字）：全文只存在这台电脑的 IndexedDB，作品里只记 novelRef（id、字数、文件名），云端同步不带全文 */
const NV_BIG=400000, NV_MAX=2000000, NV_TXT={};
const hasRef=W=>!!(W&&W.mode==='novel'&&W.novelRef&&W.novelRef.id);   // 全文在本机 IndexedDB（精品剧分页）
const novelSrc=W=>!W?'':W.mode==='novel'?String(W.novel||(hasRef(W)&&NV_TXT[W.novelRef.id])||''):W.mode==='paste'?String(W.doc||''):'';
const nvLen=W=>hasRef(W)?+W.novelRef.len||0:novelSrc(W).trim().length;
const isLong=W=>hasRef(W)&&nvLen(W)>NV_BIG;   // 超过 40 万字：分季
const isNovel=W=>!!W&&(hasRef(W)||novelSrc(W).trim().length>=(W.mode==='paste'?100:2000));
const WZ_DEF = {mode:'paste', doc:'', novel:'', title:'', aud:'女性向', pair:'男女', genre:'都市', pitch:'', hooks:[],
  lang:'简中词库', glyph:'简体', eps:10, epsCustom:'', mins:3, minsCustom:'', wpm:400, sequel:true, ai:'Claude',
  core:'', diff:'', hero:'', rival:'', world:'', adult:false, dup:null};
/* 规格上限：新算力到位前先限 20 集、每集 5 分钟以内，长跑才不会断线。到位后放宽这里与 WZ_OPT 即可 */
const TJ_CAP={eps:20, mins:5, premEps:30};
const wzEps = W => { const n = W.eps==='自定义' ? (+W.epsCustom||0) : W.eps; return n ? Math.min(W.premium?TJ_CAP.premEps:TJ_CAP.eps, n) : n; };
const wzMins = W => { const m = W.mins==='自定义' ? (+W.minsCustom||0) : W.mins; return m ? Math.min(W.premium?15:TJ_CAP.mins, m) : m; };
/* 精品剧的剧本风格：原著＝照原著改编（顺序、场景、对白照原著）；短剧＝天玑原本的短剧节奏（钩子、提前冲突、高尺度每集一场） */
const isFaith = W => !!(W && W.premium && W.adapt==='原著');
const nfmt = n => n.toLocaleString('en-US');
const SC_HOT=/探入|探进|手指[^。\n]{0,6}(进去|深处|抽动)|跳蛋|震动棒|情趣玩具|阴蒂|花核|高潮|呻吟|赤裸|裸露|插入|顶入|挺进|撞击|律动|湿透|腿间|乳|性器|做爱|射在|褪下|扯开[^。\n]{0,3}(衣|裤|裙)|进入(她|他)/g;
const SC_WARM=/吻|唇|拥抱|抱紧|相拥|喘|耳垂|锁骨|贴近|贴上|指尖|衣扣|解开|缠绵|暧昧|心跳|呼吸|腰|怀里|床/g;
const sxHeatOf=t=>(t.match(SC_HOT)||[]).length>=2?2:(t.match(SC_WARM)||[]).length>=3?1:0;
function sxScenes(txt){ const out=[]; let cur=[]; String(txt||'').split('\n').forEach(l=>{ if(/^\d+-\d+\s/.test(l)&&cur.some(x=>x.trim())){ out.push(cur.join('\n')); cur=[]; } cur.push(l); }); if(cur.length) out.push(cur.join('\n')); return out; }
const bOff=(W,k)=>((W&&W.benchOff)||[]).includes(k), bOn=(W,k)=>((W&&W.benchOn)||[]).includes(k);
