/* 写作引擎（后台化 1-b）：只透过 TJ_HOST 碰外界——
   getWork(wid)、save(wid, patch)、logCall(e)、request(body, signal)、needLogin()、noPoints()、points(n)、
   hasPoints()、novelText(id)、liveText(wid, text)、refresh(wid)、firstEpisode()。
   网页版的 TJ_HOST 在 site-template.html；Node 版见 engine/node-host.mjs */
/* 策划、大纲、审稿用内容组自研模型；测试台盲评固定用原本的模型，分数才能跟之前比 */
/* 双模型：结构类步骤（策划、大纲、分场、审稿、场记）交给外部模型 YQ_GP；成人文（逐集写稿、改写）只用内容组自研模型。外部模型拒答或出错就改问自研模型 */
const YQ_SELF='yinye-v4', YQ_GP='gp:claude-sonnet-5-5';
const YQ_PLAN=YQ_GP, YQ_WRITE='yinye-v4', YQ_JUDGE='deepseek-v41-flash-uncensored';
const isGP=m=>/^gp:/.test(m||'');
/* 每集各步骤（测试台计时用）：写稿与审稿每集都有，其他看情况才跑 */
const YQ_STEPS=['写稿','审稿','修改','作者要求','亲密戏','精简','收线','场记本','分场'];
/* 自研新版太慢（150 秒还没开始写正文）、空白或逾时：马上改用自研旧版，之后 10 分钟都先用旧版，再回来试新版 */
/* 审稿后的小修改（只回要改哪几句）交给较快的自研旧版：实测新版 25～122 秒、旧版 10～25 秒。设成 false 就回到用写稿的模型 */
const YQ_FAST_FIX=true;
/* 精简（删字数）留给写稿模型：v2.71 试过交给较快的旧版，但旧版几乎不删（1357 字只删到 1326），新版能删到 338。开关留着，别再打开 */
const YQ_FAST_TRIM=false;
/* 12-11 V4 调后实测：精简开思考单次平均 153 秒、审稿 65 秒／集。审稿、场记本只挑问题、记事实，叫自研模型时不思考。
   精简 v2.86 试过不思考：快（40 秒／次）但删不够，字数达标 119%→160%，v2.87 改回思考，别再关 */
const YQ_NOTHINK_STEPS=/^(审稿|场记本)$/;
const yqTrimModel=(W, writer)=>YQ_FAST_TRIM&&!W.slowTrim&&writer===YQ_SELF?YQ_BACKUP:writer;
const YQ_BACKUP='qwen38-adult', YQ_SLOW=150000, YQ_SLOW_HOLD=10*60000; let yqSlowUntil=0;
const planOf=W=>(W&&W.planner)||YQ_PLAN;
/* 自研模型先思考再回答，思考也占回应长度：多留 4000 给思考，不然答案会被切掉 */
const yqTok=(model,n)=>/^yinye-/.test(model)?n+12000:n;
const YQ_RULES='【底线】所有角色都是 20 岁以上的成年人，不写学生、校园或未成年暗示；不写人与动物或兽形生物的性与亲密；不写血亲、继亲、姻亲之间的感情或亲密；亲密戏必须看得出双方清楚自愿，不写醉酒、昏迷、催眠、下药或威胁下的亲密；任何角色说「不要」「放开」「停」，或哭着求停、喊疼、失神、眼神空洞，对方就要停下，不能继续推进，也不能把这些写成卖点；强势、支配类的情节要写成双方都乐意的拉扯，不是强迫；不写任何国家的领导人或真实政治人物，也不影射；不侵权：不对应真实人物，不用知名作品的角色、情节、台词或歌词，不用真实品牌；不碰时事政治。';
/* 尺度：三档。高尺度的亲密场次改由亲密戏写得最开的模型来写 */
const HEAT=['点到为止','正常','高尺度'];
/* 点到为止是绿色版（推广用），另两档用粉、紫标示，让用户一眼知道写的是哪一版 */
const HEAT_NAME={'点到为止':'点到为止（绿色版）','正常':'正常（情欲）','高尺度':'高尺度'}, HEAT_SHORT={'点到为止':'绿色版','正常':'情欲','高尺度':'高尺度'};
const YQ_HEAT={
  '点到为止':'【尺度】亲密戏点到为止：镜头停在接吻、拥抱或关灯处就切走，不写露骨细节。',
  '正常':'【尺度】成人向：亲密戏要写出来，有身体接触、动作推进与情绪变化，用含蓄、有画面感的词，不写性器官细节。',
  '高尺度':'【尺度】成人向高尺度（观众均为已验证的成年人）：每集至少一场亲密戏，完整展开不一笔带过——直接写身体、动作、感官、声音与高潮，用直白的词，节奏由慢到快，亲密段落约占本集一半（作者另有分集安排时照作者的）；主动与回应都要写出来，看得出双方乐在其中，每一步推进都有对方的回应或确认；不写哭求、挣扎、失神或强行的动作。'};
const heatOf=W=>HEAT.includes(W.heat)?W.heat:'点到为止';
/* 原著模式：尺度只管亲密戏写多露骨，出现在哪里照原著，不为尺度加戏 */
const YQ_HEAT_FAITH={
  '正常':'【尺度】成人向：亲密戏照原著出现的地方写（原著这段没有就不加），写出身体接触、动作推进与情绪变化，用含蓄、有画面感的词，不写性器官细节。',
  '高尺度':'【尺度】成人向高尺度（观众均为已验证的成年人）：亲密戏照原著出现的地方写，原著这段没有亲密情节就不加；写到时完整展开、不一笔带过，直接写身体、动作、感官、声音与高潮，用直白的词。'};
const yqHeat=W=>isFaith(W)&&YQ_HEAT_FAITH[heatOf(W)]||YQ_HEAT[heatOf(W)];
/* 底线依尺度：高尺度照标签体系 v3 口径，虚构亲属关系只在作者的故事本身需要时才写；未成年、非自愿一律不写 */
/* 底线：三条硬红线（血亲、未成年、人与兽形动物）各档都不写，写到了自动改；
   其余（无血缘的继亲姻亲、合意写法等）只给作者修改建议。正常、高尺度开放无血缘的继亲、姻亲，要作者的故事本身需要 */
const YQ_KIN='不写血亲之间的感情或亲密；没有血缘的继亲、姻亲（含继兄妹）只在作者的故事本身要求时才写，必须全员成年、双方清楚自愿，片名与剧情简介不点明这层关系；';
/* 女女、男男的身体：模型默认照男女写，GL 会写成「挺身进入」、BL 会写出女性器官 */
const YQ_BODY={
  '女女':'【女女身体】两位主角都是女性，没有阴茎：亲密戏写手指、唇舌、身体相贴与摩擦；要用道具，先让道具在画面里出现、写清是什么，再写怎么用；不写「挺身进入」「撞击」「射精」这类男性身体的动作。',
  '男男':'【男男身体】两位主角都是男性，没有阴道、子宫：进入写后方，先写润滑与准备，动作要有回应；两人都是男性的身体，不写女性器官或女性化的身体描写。'};
const yqBody=W=>{ const p=String((W&&W.pair)||''); return heatOf(W||{})==='点到为止'||bOff(W,'body') ? '' : p.startsWith('女女') ? YQ_BODY['女女'] : p.startsWith('男男') ? YQ_BODY['男男'] : ''; };
const yqRules=W=>{ const h=heatOf(W||{}), k='不写血亲、继亲、姻亲之间的感情或亲密；', b=yqBody(W);
  return (h==='点到为止' ? YQ_RULES : YQ_RULES.replace(k, YQ_KIN))+(b?'\n'+b:''); };
const YQ_HOT='yinye-v4';
/* 写作模型（测试开关）：默认＝点到为止／正常用 sealion、高尺度用 gemma；可改成 V4 比较。只换逐集写稿这一步，读小说、策划、大纲仍是 YQ_PLAN */
/* 本周只比两版内容组自研模型；没选就用新版 */
const YQ_WRITERS=[['yinye-v4','自研模型新版'],['qwen38-adult','自研模型旧版']];
/* or:<模型名>：测试台对照组（后台转给外部模型），不出现在写作选单 */
const writerOf=W=>W&&W.writer&&(YQ_WRITERS.some(([v])=>v===W.writer)||/^or:/.test(W.writer))?W.writer:(heatOf(W||{})==='高尺度'?YQ_HOT:YQ_WRITE);
/* 独家点子＝作者的硬要求：带进策划、分场、每一批写稿与自检；跟通用要求冲突时以作者为准，底线除外 */
/* 人名：短剧模型老用同一批姓名，这里每次随机给几个姓当参考，再列出要避开的熟名 */
const YQ_SURN='温宋许程唐韩姜方秦白夏安孟谢段骆庄简宁祁裴闻岑钟章邵俞汤柯戴卢葛严申尹杭喻曲姚卓涂向麦楚戚蒋薛魏贺罗梁袁邹余乔';
function yqNames(W){
  const a=[...YQ_SURN]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return `【人名】作者已经定的名字照用。其余角色不要用短剧常见的姓名：姓避开 苏、林、顾、沈、陆、江、叶、傅、霍、萧、慕容、厉；名字避开 晚、辰、霆、宸、琛、念、薇、瑶、默、言、若、清、星、砚、舟、屿、知夏、安宁。姓可以从这些里挑（不必都用）：${a.slice(0,8).join('、')}。名字要像真人会取的，合乎年代与身份，主要角色的姓不要重复。\n`;
}
const yqAuthor=W=>(W.core||'').trim()?`【作者的要求】必须照做；跟上面的通用要求（含尺度里的场数、字数）冲突时以这里为准，底线除外：\n${W.core.trim()}\n`:'';
const yqMust=(d,i)=>{ const o=d.outline[i]||{}, m=String(o.must||'').trim(), l=String(o.love||'').trim(); return (m?`\n本集必须做到（作者要求，写在合适的那一场）：${m}`:'')+(l?`\n本集亲密戏：${l}`:'')+yqLogText(d,i)+yqVoice(d,i); };
/* 台词行：「人名（语气）：台词」 */
const YQ_TALK=/^([^\s△：:（(【]{1,8})(?:[（(]([^）)]{0,16})[）)])?[：:]\s*(.+)$/;
/* 人物原声：从前几集抽主角真正说出口的台词（不含 OS、心声），写新一集前对齐口吻。纯程序，不打模型 */
function yqVoice(d, i){
  if(i<2) return '';
  const cast=(d.cast||[]).filter(c=>c.name), main=cast.filter(c=>/女主|男主|反派/.test(c.role||'')), who=(main.length?main:cast).slice(0,4).map(c=>c.name);
  const rows=who.map(n=>{ const got=[];
    d.eps.slice(0,i).forEach((t,e)=>{ if(t) epBody(t).split('\n').forEach(l=>{ const m=l.trim().match(YQ_TALK); if(!m||m[1]!==n||/OS|VO|心声|画外|内心|旁白|独白/i.test(m[2]||'')) return;
      const q=m[3].trim().replace(/^[“"「]|[”"」]$/g,''); if(q.length<6||q.length>36||/^[嗯啊哈呜唔…\s。！？!?]+$/.test(q)||/(嗯|啊){2}/.test(q)) return;
      got.push({e, q, sc:(q.length>=10?2:.5)+(/[？！…—?!]/.test(q)?1.5:0)}); }); });
    if(!got.length) return '';
    const best=a=>a.reduce((x,y)=>y.sc>x.sc?y:x), a=best(got.slice(0,Math.max(1,got.length>>1))), rest=got.filter(x=>x.e!==a.e).slice(-6), b=rest.length?best(rest):null;
    return `${n}：「${a.q}」${b&&b.q!==a.q?`／「${b.q}」`:''}`; }).filter(Boolean);
  return rows.length?`\n人物原声（前几集真正说出口的台词；写对白先对齐口吻，人物不串味）：\n${rows.join('\n')}`:'';
}
/* 在场与知情：电话、隔门、昏睡、心声，以及说出秘密前先写怎么知道 */
const YQ_SEE='【在场与知情】打电话的人看不见对方那边的动作、物件和表情；隔着门听不见低声和没出声的动作；睡着或昏迷时身边发生的事，醒来不知道；标了（OS）或（心声）的是没说出口的话，旁人不能接；角色说出密码、秘密或幕后真相前，先写出他怎么知道的（亲眼看见、听到对方说漏、当场试探出来）。';
/* 亲密戏换地点：程序从近三集的场头找亲密戏用过的地点；对峙中的两人进亲密戏前先写戒备松动 */
const YQ_LOVE_RE=/吻|亲密|上床|缠绵|喘息|呻吟|褪下|解开[^。\n]{0,6}(扣|衣|裙|带)|压在[^。\n]{0,6}(床|墙|桌|身下)|贴上[^。\n]{0,4}(唇|身)/g;
function yqLovePlaces(d, i){
  const out=[]; for(let e=Math.max(0,i-3); e<i; e++){ const t=d.eps[e]; if(!t) continue;
    sxScenes(epBody(t)).forEach(sc=>{ if((sc.match(YQ_LOVE_RE)||[]).length<2) return; const h=(sc.split('\n').find(l=>/^\d+-\d+\s/.test(l))||'').split('／')[1]; const pl=(h||'').replace(/[（(][内外][）)]/g,'').trim();
      if(pl&&!out.some(x=>x.e===e&&x.pl===pl)) out.push({e, pl}); }); }
  return out;
}
/* 12-15 亲密戏占比（瑶依然评《百万相亲局》：要 50%，实际 22.6%）：高尺度默认占剧情字数 45%，作者在要求里写了「亲密戏 60%」这类就照作者的；
   正常档只有作者写了才管。分场时标出亲密场，字数照占比分给这几场；写完再量，不到目标七成就扩写这几场 */
const YQ_LOVE_SHARE=.45;
const yqLoveTarget=W=>{ if(heatOf(W||{})==='点到为止'||isFaith(W)) return 0;
  const m=String((W&&W.core)||'').match(/(亲密|肉戏|肉|床戏|性爱|情色|色情)[^。\n%％]{0,12}?(\d{2})\s*[%％]/);
  if(m) return Math.max(.15, Math.min(.8, +m[2]/100));
  return heatOf(W)==='高尺度'?YQ_LOVE_SHARE:0; };
/* 算不算亲密场：露骨字眼 2 个以上，或写到性爱（RL_SEX／RL_IN），或亲密动作很密（吻、腰、喘…8 个以上）。
   12-15 实测：yinye-v4 写得含蓄（「到了」「跨坐」「胯骨碾过」），只看露骨字眼会把整场床戏算成 0% */
const yqIsLove=sc=>sxHeatOf(sc)>=2||RL_SEX.test(sc)||RL_IN.test(sc)||(sc.match(SC_WARM)||[]).length>=8;
const yqLoveWc=t=>sxScenes(String(t||'')).filter(sc=>scId(sc)&&yqIsLove(sc)).reduce((n,sc)=>n+yqWc(sc),0);
const yqLoveShare=t=>{ const all=yqWc(t); return all?yqLoveWc(t)/all:0; };
/* 「轻点／慢一点／疼」之后没有回应、反而加大：读起来像不顾对方（评分报告 5 处）。只看亲密场；同一行或下两行内出现加大力度、又没有放慢或询问才算 */
const YQ_EASE=/轻[一]?点|慢[一]?点|太重|太深|太快|好疼|疼[……。！!]|受不了/;
const YQ_MORE=/更深|更重|更快|更狠|加快|加大|猛[地冲顶撞]|狠狠|用力[顶撞]|顶得更|撞得更|反而(坐得|顶得|压得|撞得)/;
const YQ_HEED=/放慢|放轻|慢下来|停[下住了]|轻轻|缓下|问[她他]|还好吗|疼吗|要不要|可以吗|我慢|我轻|好[，。]我|听你的/;
function yqEaseMiss(txt){ const out=[];
  sxScenes(String(txt||'')).forEach(sc=>{ if(!yqIsLove(sc)) return; const head=(sc.match(/^\d+-\d+/)||[''])[0], L=sc.split('\n');
    for(let k=0;k<L.length;k++){ const m=L[k].match(YQ_EASE); if(!m) continue; const next=L.slice(k,k+3).join('\n'), after=next.slice(next.indexOf(m[0])+m[0].length);
      if(YQ_MORE.test(after)&&!YQ_HEED.test(after)){ out.push({head, line:L[k].trim().slice(0,30)}); break; } } });
  return out.slice(0,4); }
/* 真实品牌：底线规则写了不用，模型还是会写（《百万相亲局》保时捷 9 次）。12-16 起改由下面的替换库直接换掉，这里只留来侦测漏网的 */
const YQ_BRAND0=/保时捷|法拉利|兰博基尼|劳斯莱斯|宾利|玛莎拉蒂|迈巴赫|阿斯顿·?马丁|布加迪|(?<!香车)宝马(?![良驹])|奔驰|奥迪|特斯拉|劳力士|百达翡丽|江诗丹顿|爱彼|卡地亚|蒂芙尼|爱马仕|香奈儿|路易威登|古驰|普拉达|迪奥|巴黎世家|星巴克|麦当劳|肯德基|茅台|五粮液|拉菲/g;
/* 品牌名词替换库（12-16 测试报告 2-6「微信」）：国内 App、平台、支付、电商、外卖、出行、手机、大厂，加上原本的车、表、奢侈品、连锁店、酒。
   写完直接换成通称，不用再叫一次模型改（省一轮修改）。先换整句片语（发微信→发消息），最后才换单词；容易误伤的词（苹果、小米、快手、阿里、半岛）只换带上下文的写法 */
const YQ_BRAND_MAP=[
  // 聊天与社群
  [/微信转账|微信红包/g,'手机转账'], [/微信支付/g,'手机支付'], [/微信群/g,'群聊'], [/朋友圈/g,'动态'], [/微信号|QQ号/g,'联系方式'],
  [/加(个|一下)?微信/g,'加$1好友'], [/[发回]微信/g,m=>m[0]+'消息'], [/微信(消息|语音)/g,'$1'], [/微信(视频|电话)/g,'视频通话'], [/微信上/g,'手机上'], [/(打开|点开|切到|退出)微信/g,'$1聊天软件'],
  [/微信|QQ(?![\w])|钉钉|飞书/g,'聊天软件'],
  // 社交与内容平台
  [/(上|冲上|挂上)?微博热搜/g,'$1热搜'], [/微博|小红书|知乎/g,'社交平台'], [/抖音|快手(?=直播|上|平台|主播|视频|App|APP|号)|视频号/g,'短视频平台'], [/B站|哔哩哔哩|优酷|爱奇艺|腾讯视频/g,'视频网站'],
  // 支付与电商、外卖、出行、地图、搜索
  [/支付宝|云闪付/g,'手机支付'], [/淘宝店/g,'网店'], [/淘宝|天猫|京东|拼多多|唯品会/g,'网购平台'], [/美团外卖|饿了么外卖/g,'外卖'], [/(点|叫)(美团|饿了么)/g,'$1外卖'], [/美团|饿了么/g,'外卖平台'],
  [/打(个|辆)?滴滴/g,'打$1车'], [/滴滴(司机|快车|专车)?/g,'网约车$1'], [/高德(地图)?|百度地图/g,'导航'], [/百度(一下)/g,'搜$1'], [/百度/g,'搜索'],
  // 手机、电脑、大厂
  [/iPhone\s*\d*\s*(Pro\s*Max|Pro|Plus)?|苹果手机|华为手机|小米手机|OPPO手机|vivo手机|荣耀手机/g,'手机'], [/MacBook|苹果电脑/g,'笔记本电脑'], [/iPad/g,'平板'], [/AirPods/g,'耳机'],
  [/腾讯|阿里巴巴|字节跳动|网易|拼多多公司/g,'互联网大厂'],
  // 车（型号一并去掉）
  [/(保时捷|法拉利|兰博基尼|布加迪|玛莎拉蒂|阿斯顿·?马丁)\s*[A-Za-z0-9-]*(?:级|系)?/g,'跑车'], [/(劳斯莱斯|宾利|迈巴赫|(?<!香车)宝马(?![良驹])|奔驰|奥迪|红旗(?=车|轿车|L\d))\s*[A-Za-z0-9-]*(?:级|系)?/g,'豪车'], [/(特斯拉|比亚迪|蔚来|理想汽车|小米汽车)\s*[A-Za-z0-9-]*(?:级|系)?/g,'电车'],
  // 表、珠宝、名牌
  [/劳力士|百达翡丽|江诗丹顿|爱彼|欧米茄/g,'名表'], [/卡地亚|蒂芙尼|宝格丽|梵克雅宝/g,'名牌珠宝'], [/爱马仕|香奈儿|路易威登|(?<![A-Za-z])LV(?![A-Za-z])|古驰|普拉达|迪奥|巴黎世家|圣罗兰/g,'名牌'],
  // 饮食、连锁店、酒、酒店
  [/星巴克|瑞幸/g,'咖啡店'], [/麦当劳|肯德基|汉堡王/g,'快餐店'], [/喜茶|奈雪|蜜雪冰城/g,'奶茶店'], [/海底捞/g,'火锅店'], [/(飞天)?茅台|五粮液|剑南春/g,'名酒'], [/拉菲/g,'名贵红酒'],
  [/希尔顿|万豪|丽思卡尔顿|四季酒店|半岛酒店|香格里拉酒店?/g,'五星酒店']
];
const YQ_BRAND=new RegExp(YQ_BRAND0.source+'|微信|QQ(?![A-Za-z0-9])|微博|抖音|小红书|支付宝|淘宝|京东|拼多多|美团|饿了么|滴滴|iPhone|腾讯|阿里巴巴|字节跳动|星巴克|瑞幸|海底捞|喜茶','g');
const yqBrands=t=>[...new Set((String(t||'').split('\n').filter(l=>!/^\s*△\s*字卡（人名/.test(l)).join('\n').match(YQ_BRAND)||[]).map(x=>x.replace(/[^一-龥·A-Za-z]$/,'')))].slice(0,6);
/* 换掉品牌：场头（集-场 时段／地点）也换；人名字卡不动 */
const yqBrandSwap=t=>String(t||'').split('\n').map(l=>/^\s*△\s*字卡（人名/.test(l)?l:YQ_BRAND_MAP.reduce((x,[re,to])=>x.replace(re,to),l)).join('\n');
/* 近几集亲密戏用过的体位、场合与套句：评分报告「跨坐 18 次、节奏渐快 9 次、连续两场浴缸」 */
/* 床戏套路库（12-16 同事回报：五场都是「慢一点→停住→额头相抵→更慢地继续」）：体位、场合、动作句、对白套句、节奏。
   每类都列给模型「近三集用过的」与「全剧已经用到三集以上的」，要它换；写完一部再统计，三集以上重复的自动记一笔 */
const YQ_TROPES=[
  ['动作','「尖叫着高潮」',/尖叫(着)?(高潮|到了)|(她|他)(又)?高潮了|(肌肉|穴|内壁)绞紧/],
  ['动作','「额头相抵」',/额头(相)?抵|抵着[她他]的额头|额头贴着/], ['动作','「十指相扣」',/十指(相扣|交扣|紧扣)/], ['动作','「咬住下唇」',/咬(住|着)?(下)?唇/], ['动作','「喉结滚动」',/喉结(滚动|上下|一滚)/],
  ['动作','「吻掉眼泪」',/吻(掉|去|干)[她他]?(的)?(眼泪|泪)/], ['动作','「眼角泛红」',/眼(角|尾)(泛|发)红/], ['动作','「掐着腰」',/掐(住|着)[她他]?的?腰/], ['动作','「事后抱去浴室」',/抱(她|他)?(去|进)浴室/],
  ['对白','「慢一点／轻点」',/慢一点|慢点|轻一点|轻点/], ['对白','「看着我」',/看着我/], ['对白','「叫我名字」',/叫我(的)?名字|喊我名字/], ['对白','「你是我的」',/你是我的/], ['对白','「说你要」',/说你要|求我/],
  ['套句','「余韵」',/余韵/], ['套句','「高潮」字眼',/高潮/], ['套句','「箍紧／箍死」',/箍(紧|死|住|着)/], ['套句','「闷哼」',/闷哼/], ['套句','「擦她眼角／擦眼泪」',/擦(掉|去|了)?(她|他)?的?(眼角|眼泪|泪)/], ['套句','「趴在他胸口」',/趴(在)?(他|她)?的?胸口/], ['套句','「浑身发抖／颤抖」',/浑身(发抖|颤抖|发颤)|颤抖着/],
  ['节奏','「停住后再更慢更深地继续」',/停(住|下|了)[^\n]{0,30}(更慢|更深|再动|开始动|继续)/], ['节奏','「点头后才继续」',/(她|他)点(了)?(点)?头[^\n]{0,20}(开始|继续|动)/]];
const YQ_MOVES=[['跨坐／女上',/跨坐|骑乘|坐了上去|坐上[他她]的(腰|腿|胯)|女上/],['后入',/后入|从后面|从身后进/],['抵在墙上',/抵在墙|按在墙|压在墙/],['压在桌上',/压在[^。\n]{0,4}桌|按在[^。\n]{0,4}桌/],['浴缸／淋浴',/浴缸|淋浴|花洒/],['车里',/车里|后座|副驾/],['沙发',/沙发/],['「节奏由慢到快」',/由慢到快|节奏(渐快|越来越快|加快)/],['「你感觉到了吧」',/感觉到了吗|感觉到了吧/],['「再深一点」',/再深一点/]];
function yqLoveUsed(d, i){ const n={}; for(let e=Math.max(0,i-3); e<i; e++){ const t=d.eps[e]; if(!t) continue;
    sxScenes(epBody(t)).filter(yqIsLove).forEach(sc=>YQ_MOVES.forEach(([k,re])=>{ if(re.test(sc)) n[k]=(n[k]||0)+1; })); }
  return Object.keys(n).sort((a,b)=>n[b]-n[a]); }
/* 体位全剧计数（12-18）：跨坐等体位全剧已在三集以上的亲密戏用过，之后不再用（12-17 测试：跨坐 5 场） */
function yqMovesWorn(d, i){ const n={}; for(let e=0; e<i; e++){ const t=d.eps[e]; if(!t) continue; const love=sxScenes(epBody(t)).filter(yqIsLove).join('\n');
    YQ_MOVES.forEach(([k,re])=>{ if(re.test(love)) n[k]=(n[k]||0)+1; }); }
  return Object.keys(n).filter(k=>n[k]>=3); }
/* 套路出现在第几集（只看亲密场）：from..to 集；回传 {名称: [集号…]} */
function yqTropeEps(eps, from, to){ const o={}; for(let e=Math.max(0,from); e<Math.min(to, eps.length); e++){ const t=eps[e]; if(!t) continue;
    const love=sxScenes(epBody(t)).filter(yqIsLove).join('\n'); if(!love) continue;
    YQ_TROPES.forEach(([,k,re])=>{ if(re.test(love)) (o[k]=o[k]||[]).push(e+1); }); }
  return o; }
function yqTropeLock(d, i){ const near=yqTropeEps(d.eps, i-3, i), all=yqTropeEps(d.eps, 0, i);
  const worn=Object.keys(all).filter(k=>all[k].length>=3), recent=Object.keys(near).filter(k=>!worn.includes(k));
  return (worn.length?`这些亲密戏套路全剧已经用了三集以上，本集不要再写：${worn.join('、')}。`:'')+(recent.length?`近几集用过：${recent.join('、')}，本集换别的写法。`:''); }
function yqLoveLock(d, W, i){
  if(heatOf(W)==='点到为止'||isFaith(W)) return '';
  const used=yqLovePlaces(d, i), mv=yqLoveUsed(d, i);
  return '【亲密戏】'+(used.length?`近几集亲密戏用过：${used.map(x=>`第 ${x.e+1} 集「${x.pl}」`).join('、')}；本集的亲密戏换地点、换开始的方式与主导的一方，不重复前几集的动作句。`:'')
    +(mv.length?`近几集已经用过这些体位与写法：${mv.join('、')}；本集换别的，同一集里两场亲密戏也不要同一个场合、同一个体位。`:'')
    +(yqMovesWorn(d, i).length?`这些体位全剧已经用了三集以上，本集不要再用：${yqMovesWorn(d, i).join('、')}。`:'')
    +'两人前一场还在怀疑、试探或对峙，进亲密戏前先写几行戒备松动（替对方挡事、处理伤口、碰到后停住、一句真心话）；结束后落一个照顾对方或改变局势的动作。'
    +yqTropeLock(d, i)
    +'同一集里同一个形容或拟声（闷哼、喘、颤、余韵、高潮这类）最多用两次，事后收尾每集换一种写法，不要都是趴在胸口、擦眼角。'
    +'过程中任何一方说「轻点」「慢一点」「疼」，另一方要回应（停一下、问一句、改轻、换个姿势、转去吻别处、让对方主导，每次换一种），不能接着加大力度；但不是每场都要有这句，没有就不用硬加。\n';
}
/* 场记本：6 集以上的剧，每写完一集记下之后不能写错的事实（物件去向、谁知道什么、能力次数与代价、空间规则、已发生的事），
   之后每一集的写作、分场、审稿、修改都带上（经 yqMust）。存在 d.logs[i]＝写完第 i 集后的版本 */
const YQ_LOG_MIN=6;
const YQ_LOG_K=[['items','物件'],['knows','谁知道什么'],['limits','能力与代价'],['rules','规则'],['events','已发生'],['past','关系与往事'],['nums','数字与名称'],['looks','外观与伤'],['open','还没收的线']];
function yqLogAt(d,i){ const L=d.logs||[]; for(let k=Math.min(i-1,L.length-1);k>=0;k--) if(L[k]) return [L[k],k]; return [null,-1]; }
function yqLogText(d,i){ const [L,k]=yqLogAt(d,i); if(!L) return '';
  const rows=YQ_LOG_K.filter(([key])=>key!=='open').map(([key,t])=>(L[key]||[]).length?`${t}：${L[key].join('；')}`:'').filter(Boolean), op=L.open||[];
  /* 12-15 评分报告：「三年前城东地皮」提了 7 次没有答案、「周六家宴」铺垫 5 次没演。场记本记下还没收的线，最后三集要求收掉 */
  const last3=d.outline&&i>=d.outline.length-3, end=i===(d.outline||[]).length-1;
  const opTxt=op.length?`\n还没收的线（前面提过、还没交代或兑现）：${op.join('；')}\n${end?'这是最后一集：这些线全部要在本集交代或兑现，不留没有答案的伏笔。':last3?'已经是最后三集：这些线要逐条安排交代或兑现，最后一集前收完。':'本集提到的话要往前推进一步，不要只是再提一次。'}`:'';
  return (rows.length?`\n场记本（到第 ${k+1} 集为止已经成立的事实，照着写，不能写错）：\n${rows.join('\n')}`:'')+opTxt; }
function yqLogPrompt(d, i, txt){
  const [L]=yqLogAt(d,i);
  return `你是短剧场记。读《${d.title}》第 ${i+1} 集剧本，更新场记本。只记剧情里真正发生、之后不能写错的事实；角色嘴上的谎话、试探、演戏不算事实，除非剧情证实了。
现有场记本：${L?JSON.stringify(L):'（还没有）'}

第 ${i+1} 集剧本：
${epBody(txt)}

只输出更新后的完整场记本 JSON，每类最多 10 条，每条 30 字内，过时或不重要的删掉；「还没收的线」逐条对照本集：本集已经交代或兑现的一定要删掉，本集新抛出的悬念、没回答的提问、只提过一次还没交代身份的人要加上；期限写明现在还剩几天：
{"items":["物件：在谁手上、什么状态"],"knows":["谁：知道了什么（谁还不知道）"],"limits":["能力或规则：用了几次、还剩几次、代价"],"rules":["空间与设定规则，例如：隔着玻璃听不见"],"events":["已经发生、不能推翻的事"],"past":["亲属是谁的亲属、谁当年对谁做了什么、哪一年，例如：外婆是夏明漪的外婆；三年前是宋裁了俞"],"nums":["金额、编号、日期、期限还剩几天、公司与律所名、人物称谓，原样照抄，例如：汇款 两千六百万；律所 恒信"],"looks":["持续的外观状态：受的伤在哪、换了什么衣服、发型，例如：沈星左手缠纱布（第 3 集起）"],"open":["提过但还没交代或兑现的线（旧怨、约好的饭局、底牌、身世），写明第几集起提；交代了就删掉"]}`;
}
const yqLogParse=r=>{ const L={}; YQ_LOG_K.forEach(([k])=>{ L[k]=(Array.isArray((r||{})[k])?r[k]:[]).map(x=>String(x||'').trim().slice(0,50)).filter(Boolean).slice(0,10); }); return L; };
/* 到第 i 集前为止还没收的线；最后一集写完，问哪些线这集还没交代（只回没交代的） */
const yqOpen=(d,i)=>{ const [L]=yqLogAt(d,i); return ((L&&L.open)||[]).slice(); };
const yqClosePrompt=(open, txt)=>`下面是一部短剧的最后一集，以及写这集之前还没收的线。逐条判断：这一集有没有用台词或剧情把它交代清楚、或兑现了。
还没收的线：
${open.map((x,k)=>`${k+1}. ${x}`).join('\n')}

最后一集剧本：
${epBody(txt)}

只输出 JSON：{"miss":["这集还是没交代的线，照原文抄"]}；都交代了就回 {"miss":[]}`;
/* 场记本只算不存：回 {i,L}，失败回 null（不丢错，下一集照常写） */
async function yqLogCompute(d, i, opt){
  if((d.outline||[]).length<YQ_LOG_MIN || i>=d.outline.length || !d.eps[i]) return null;
  try{ const r=(await yqJSON(YQ_PLAN, yqLogPrompt(d, i, d.eps[i]), 4000, opt)), L=yqLogParse(r);
    return {i, L}; }
  catch(e){ return null; }
}
async function yqLogUpdate(d, i, opt){
  if((d.outline||[]).length<YQ_LOG_MIN || i>=d.outline.length-1 || !d.eps[i]) return false;
  try{ const r=(await yqJSON(YQ_PLAN, yqLogPrompt(d, i, d.eps[i]), 4000, opt)), L=yqLogParse(r);
    (d.logs=d.logs||[])[i]=L; return true; }
  catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; return false; }
}
const yqEnd=(d,i)=>i!==d.outline.length-1?'':d.season&&d.season.k<d.season.S-1?'这是本季最后一集：本季主线收束，结尾留一个通往下一季的钩子，不要把全剧结局写完。':'这是最后一集：主线完整收束，不留第二季的悬念、新角色或新委托。';
/* 汇入小说：本地切段（约 2,500 字一段，优先切在章节标题前）→ 分批请模型写每段节拍 → 策划卡与各集大纲按段分配，钩子落在切点 */
const NV_SEG0=2500, NV_BATCH=24000, NV_BATCH_LONG=40000, NV_EXC=6000;
const nvSegSize=W=>isLong(W)?Math.max(NV_SEG0, Math.ceil(nvLen(W)/320)):NV_SEG0;
function novelSegs(text, size){
  const NV_SEG=size||NV_SEG0, t=String(text||'').replace(/\r\n?/g,'\n'), paras=[]; let at=0;
  for(const m of t.matchAll(/[^\n]*(\n|$)/g)){ if(!m[0]) break; paras.push([at, at+m[0].length]); at+=m[0].length; }
  const CH=/^\s*(第[0-9零一二三四五六七八九十百千两]+[章回节卷集]|chapter\s*\d+|序章|楔子|尾声|番外)/i;
  const segs=[]; let a=0;
  for(const [x,y] of paras){
    const head=CH.test(t.slice(x,Math.min(y,x+40)));
    if(x>a && ((head && x-a>=NV_SEG*.5) || x-a>=NV_SEG)){ segs.push({a,b:x}); a=x; }
    while(y-a>NV_SEG*2){ segs.push({a,b:a+NV_SEG}); a+=NV_SEG; }   // 超长段落硬切
  }
  if(t.length>a){ if(segs.length && t.length-a<NV_SEG*.3) segs[segs.length-1].b=t.length; else segs.push({a,b:t.length}); }
  return segs.filter(g=>t.slice(g.a,g.b).trim());
}
function novelBatches(segs, long){ const out=[], cap=long?NV_BATCH_LONG:NV_BATCH; let cur=[], n=0;
  segs.forEach((g,k)=>{ const len=g.b-g.a; if(cur.length&&n+len>cap){ out.push(cur); cur=[]; n=0; } cur.push(k); n+=len; });
  if(cur.length) out.push(cur); return out; }
/* 读小说的节拍：整份 JSON 坏掉时，逐段把 n/sum 与人物抽出来；一段都抽不到才算失败 */
function novelSumParse(t){
  try{ const j=parseJSON(t); if(Array.isArray(j.segs)) return j; }catch(e){}
  const segs=[...String(t).matchAll(/"n"\s*:\s*(\d+)\s*,\s*"sum"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map(m=>({n:+m[1], sum:m[2].replace(/\\(.)/g,'$1')}));
  const people=[...String(t).matchAll(/"name"\s*:\s*"([^"]{1,20})"\s*,\s*"role"\s*:\s*"([^"]*)"(?:\s*,\s*"brief"\s*:\s*"((?:[^"\\]|\\.)*)")?/g)].map(m=>({name:m[1], role:m[2], brief:(m[3]||'').replace(/\\(.)/g,'$1')}));
  return segs.length?{segs, people}:null;
}
function novelSumPrompt(W, N, ks){
  const t=novelSrc(W).replace(/\r\n?/g,'\n');
  return `你在帮短剧编剧读${W.mode==='paste'?'作者上传的剧本／策划文件':'一部小说'}，准备改编成竖屏短剧。下面是小说的第 ${ks[0]+1}–${ks[ks.length-1]+1} 段（全书共 ${N.segs.length} 段），每段前标了【段N】。
${ks.map(k=>`【段${k+1}】\n${t.slice(N.segs[k].a,N.segs[k].b).trim()}`).join('\n\n')}

为每一段写一行节拍（40–80 字）：谁、做了什么、关键转折或冲突；这段结尾如果有悬念、反转、身份揭露、危机，写「钩子：…」。只写原文里有的，不要补写。
再列出这几段里出现的主要人物（原名照抄）。
只输出一个 JSON，不要任何说明。钩子写在 sum 同一个字串里（例如 "sum":"……。钩子：……"），不要另起一个字串；字串里要引用对白用「」，不要用半形双引号：
{"segs":[{"n":${ks[0]+1},"sum":"节拍"}],"people":[{"name":"原名","role":"身份，例如 女主/男主/反派/配角","brief":"一句话：身份、性格、和主角的关系"}]}
segs 正好 ${ks.length} 个，n 从 ${ks[0]+1} 到 ${ks[ks.length-1]+1}。`;
}
/* 给策划与排大纲看的原著资料：人物表＋逐段节拍 */
function novelBrief(N){
  // 人物按出现的批次数排序（长篇人物多，只留最常出现的）
  const cnt={}, first={}; (N.people||[]).forEach(p=>{ const k=String(p.name||'').trim(); if(!k) return; cnt[k]=(cnt[k]||0)+1; if(!first[k]) first[k]=p; });
  const ppl=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).slice(0,N.season?30:20).map(k=>first[k]);
  const [a,b]=N.range||[0,N.segs.length-1], S=N.season;
  return `原著人物（名字照用）：\n${ppl.map(p=>`${p.name}（${p.role||''}）${p.brief||''}`).join('\n')}`
    +(S?`\n\n全剧季纲（共 ${S.S} 季，现在改编第 ${S.k+1} 季）：\n${S.list.map((x,i)=>`第${i+1}季《${x.title}》原著第 ${x.src[0]+1}–${x.src[1]+1} 段：${x.arc||''}${x.end?'；季末：'+x.end:''}${i===S.k?'  ← 本季':''}`).join('\n')}`:'')
    +((N.prev||[]).length?`\n\n前几季已定的人物（名字、年龄、外观照用，不要改）：\n${N.prev.map(c=>`${c.name}（${c.role||''}）${c.bio||''}${c.look?'；外观：'+c.look:''}`).join('\n')}`:'')
    +`\n\n原著逐段节拍（${S?`本季对应第 ${a+1}–${b+1} 段`:`共 ${N.segs.length} 段`}）：\n${N.segs.slice(a,b+1).map((g,k)=>`段${a+k+1}：${g.sum||'（略）'}`).join('\n')}`;
}
/* 长篇：读完先排全剧季纲，一季一个作品 */
function novelSeasonPrompt(W, N){
  return `你是短剧总策划。下面是一部长篇小说（约 ${nfmt(nvLen(W))} 字，共 ${N.segs.length} 段）的人物与逐段节拍，要改编成分季的竖屏短剧，每季 ${wzEps(W)||10} 集、每集约 ${wzMins(W)||1} 分钟。
先排「全剧季纲」：按原著顺序把全书切成几季（2 到 8 季，依故事的大段落决定），每季对应连续的段落，不重叠、盖满全书；每季要有完整的本季主线与季末高潮，季末停在原著的大悬念或大转折上，让观众想看下一季。一季装不下的支线，在 arc 里写明要压缩或删掉。
${novelBrief({...N, range:null, season:null, prev:null})}

只输出一个 JSON，不要任何说明：{"seasons":[{"title":"季名（6 字内）","src":[起始段号,结束段号],"arc":"本季主线，两三句","end":"季末高潮与钩子，一句"}]}`;
}
function novelFixSeasons(list, total){
  let L=(Array.isArray(list)?list:[]).filter(x=>x&&Array.isArray(x.src)).slice(0,8);
  if(L.length<2){ const n=Math.max(2,Math.min(8,Math.round(total/100))); L=Array.from({length:n},(_,k)=>({title:`第${k+1}季`, arc:'', end:''})); }
  const o=L.map(x=>({src:x.src})); novelFixSrc(o, total);
  return L.map((x,k)=>({title:String(x.title||`第${k+1}季`).slice(0,12), arc:String(x.arc||''), end:String(x.end||''), src:o[k].src}));
}
const NV_FAITH=(n,N)=>`这是照原著改编：情节顺序、场景、人物、人物关系、关键事件与对白都照原著走，人物名字照用；只删掉次要支线与重复的叙述，把心理描写改成拍得出来的动作与对白。不调整叙事顺序，不把后面的冲突提前当开场，不新增原著没有的人物、情节、反转或身份揭露。
切集方式：按原著顺序把${N&&N.range?`本季（原著第 ${N.range[0]+1}–${N.range[1]+1} 段）`:'全书'}切成 ${n} 集，每集对应连续的几段（src 写起讫段号${N&&N.range?'，用全书段号':''}），段落不重叠、不跳过主线${N&&(N.range?N.range[1]-N.range[0]+1:N.segs.length)<n?'（原著段数比集数少，同一段可以拆成相邻几集，src 可以相同）':''}；每集篇幅尽量平均，切点选在原著自然的段落、场景转换或悬念处；集尾停在原著本来的停顿上，原著那里没有悬念就不要硬造钩子。`;
const NV_RULE=(n,N,W)=>isFaith(W)?NV_FAITH(n,N):`${N&&N.paste?'这是把作者上传的剧本／策划文件改写成竖屏短剧（下面说的原著就是这份文件）：':'这是小说改编：'}主线、人物、人物关系、关键事件都照原著走，人物名字照用原著；可以压缩次要支线、合并配角、调整叙事顺序，把心理描写改成拍得出来的动作与对白。
切集方式：按原著顺序把${N&&N.range?`本季（原著第 ${N.range[0]+1}–${N.range[1]+1} 段）`:'全书'}切成 ${n} 集，每集对应连续的几段（src 写起讫段号${N&&N.range?'，用全书段号':''}），段落不重叠、不跳过主线${N&&(N.range?N.range[1]-N.range[0]+1:N.segs.length)<n?'（原著段数比集数少，同一段可以拆成相邻几集，src 可以相同）':''}；切点选在原著的悬念、反转、身份揭露或危机处，让每集的集尾钩子就是原著里那个悬念；第 1 集开头要抓人，可以把原著后面最抓人的冲突提前当开场。`;
/* 这一集的原著依据：节拍＋原文摘录（摘录总长有上限，平均分给每段） */
function yqSrc(d, W, i, short){
  const N=d.novel, o=(d.outline||[])[i]||{}; if(!N||!N.segs||!o.src||!isNovel(W)) return '';
  const [a,b]=o.src, ks=[]; for(let k=a;k<=b&&k<N.segs.length;k++) ks.push(k); if(!ks.length) return '';
  const beats=ks.map(k=>`段${k+1}：${N.segs[k].sum||''}`).join('\n');
  if(short) return `\n本集改编自原著第 ${a+1}–${b+1} 段：\n${beats}`;
  const how=isFaith(W)?'照原著改编：场景顺序、事件与对白都照原著，原著的对白可以直接用（改成口语），只删重复的叙述，把心理描写改成拍得出来的动作与对白；不新增原著没有的情节、人物、反转或钩子。'
    :'情节、人物关系、关键台词照原著走，可以压缩、合并，把心理描写改成拍得出来的动作与对白；不要加原著没有的大转折。';
  const t=novelSrc(W).replace(/\r\n?/g,'\n'), per=Math.floor((W.premium?NV_EXC*2:NV_EXC)/ks.length);
  const exc=ks.map(k=>{ const x=t.slice(N.segs[k].a,N.segs[k].b).trim(); return x.length>per?x.slice(0,per)+'……':x; }).join('\n');
  return `\n本集改编自原著第 ${a+1}–${b+1} 段。${how}
原著节拍：\n${beats}\n原文摘录（${isFaith(W)?'照它的场景、细节与对白写，叙述句改成动作行':'参考人物口吻与细节，不要照抄叙述句'}）：\n${exc}`;
}
/* 各集的 src 段号整理成按顺序、不重叠、盖满全书；模型给的不合用就平均切 */
function novelFixSrc(outline, total){
  const n=outline.length; let ok=true, prev=-1;
  const r=outline.map(o=>{ const s=Array.isArray(o.src)?o.src.map(x=>Math.min(total-1,Math.max(0,Math.round(+x)-1))):[]; return s.length===2&&s.every(Number.isFinite)?s:null; });
  r.forEach(x=>{ if(!x||x[0]>x[1]||x[0]<0||x[1]>=total||(total>=n?x[0]<=prev:x[0]<prev)) ok=false; else prev=x[1]; });
  if(ok&&total>=n){ r[0][0]=0; for(let k=1;k<n;k++) r[k][0]=r[k-1][1]+1; r[n-1][1]=total-1; if(r.some(x=>x[0]>x[1])) ok=false; }
  if(ok&&total<n){ r[0][0]=0; r[n-1][1]=total-1; }
  if(!ok) for(let k=0;k<n;k++){ const a=Math.floor(k*total/n), b=Math.max(a,Math.floor((k+1)*total/n)-1); r[k]=[a,b]; }
  outline.forEach((o,k)=>o.src=r[k]);
}
/* 审稿：角色的谎话、反话、试探是戏，不是矛盾 */
const YQ_LIE='人物对别人说的话跟事实不符，默认是他在撒谎、隐瞒、说反话、下套试探或演戏（人物的手段），不算前后矛盾，也不要求交代；只查剧情里真正发生的事（动作、字卡、已发生的事件）对不上的地方。拿不准就不要列。';
/* 模型还是常把台词里的谎话报成矛盾：要它照抄出问题的那一行，那一行是人物台词、问题又是「对不上」这类，就拿掉 */
const YQ_LEAN='短剧靠留白：不要求补交代、补铺垫、补过场；改法优先删字或改字，不加戏、不加行。';
const YQ_ISS_LINE='"line":"出问题的那一行，照原文抄",';
const yqIsTalk=l=>/^[\u4e00-\u9fa5A-Za-z·]{1,8}(（[^）\n]{0,16}）)?[:：]/.test(String(l||'').trim());
/* 例外（12-19）：金额、期限、公司名、人称、亲属归属写错多半就在台词里，审稿标了 slip 的是编剧写错，不是角色撒谎，要留着改 */
const YQ_SLIP='例外：台词里的金额、期限天数、日期、公司或律所名、「替我／替你」「我方／对方」、亲属是谁的，跟前文或场记本不同，而角色没有撒谎的理由，是编剧写错：照样列出来，并写 "slip":true；角色有理由骗人的不算。';
const yqLieFilter=iss=>(iss||[]).filter(x=>x&&x.problem&&(x.slip===true||x.slip==='true'||!(yqIsTalk(x.line)&&/对不上|矛盾|不符|不一致|前后|前文|场记本|未交代|没交代/.test(String(x.problem).replace(/[“「‘"『][^”」’"』]*[”」’"』]/g,'')))));
/* 思考深度：轻度＝现在的快写；中度＝加可拍性规则、带更长前文；重度＝先写策划卡，再写，每集写完自检、有问题就修 */
const DEPTH=['轻度','中度','重度'];
const DEPTH_TIME={'轻度':'约 3 分钟','中度':'约 5 分钟','重度':'约 12 分钟'};
const depthOf=W=>DEPTH.includes(W.depth)?W.depth:'轻度';
const YQ_SHOOT='【可拍性】动作行只写镜头拍得到的：不写「没看他一眼」「连眼皮都没抬」这类否定式动作，改成正向可见的动作；「接过某物」要写清从谁手里接；角色不能对前面没出现过的名字反问；同一空间不硬拆两场。不写（眼神微冷）（淡淡开口）这类拍不出的神态，改成「具体小动作｜发声方式」，例如（放下茶杯｜压低声音）。行话、术语当句用大白话说出利害。每两到四句对白插一条有分量的动作。';
const YQ_TRAPS='【常识排雷】不靠违反常识制造爽点：现代题材不写「一句话十分钟冻结所有账户、让公司破产」，改成撤资、触发对赌条款、法院保全裁定这类真实手段；不当众撕毁对自己有利的原件；小角色不能随手使唤高官；古装不写当众贬妻为妾、私拆御赐之物。冲突换成具体的利益得失。';
/* 作者在作品卡选的玩法：只有情欲、高尺度才带，排进亲密戏，一律双方主动 */
const yqPlay=W=>heatOf(W)!=='点到为止'&&(W.play||[]).length?`亲密戏玩法（作者选的，排进亲密戏，双方主动）：${W.play.join('、')}`:'';
function yqCardPrompt(W, n, N){
  const x=[...(N?[]:[`一句话故事：${(W.pitch||'').trim()}`]), `受众：${W.aud}`, `配对：${W.pair}`, `题材：${W.genre}`];
  if(W.qxRole) x.push(`核心角色类型：${W.qxRole}`); if(W.qxMode) x.push(`剧本模式：${W.qxMode}`); if(yqPlay(W)) x.push(yqPlay(W));
  if((W.genreV3||[]).length) x.push(`题材细分：${W.genreV3.join('、')}`);
  if((W.hooks||[]).length) x.push(`剧情标签（要在剧情里兑现）：${W.hooks.join('、')}`); if((W.core||'').trim()) x.push(`作者的点子：${W.core.trim()}`);
  if((W.title||'').trim()) x.push(`剧名：${W.title.trim()}（照用，不要改）`);
  return `你是短剧总策划。为一部 ${n} 集、每集约 ${wzMins(W)||1} 分钟的竖屏短剧写「策划卡」，立项时写死，后面每一集都照它写。
${x.join('\n')}

${yqRules(W)}
${YQ_TRAPS}
${yqAuthor(W)}${N?NV_RULE(n,N,W)+'\n\n'+novelBrief(N)+'\n'+(isFaith(W)?'策划卡每一项都只从原著提炼，原著没有的项目写空字串，不要编造；cast 用原著人物。\n':''):yqNames(W)}
只输出一个 JSON，不要任何说明：
{"title":"剧名（没给就自己取，8 字内）","logline":"一句话梗概",
"mystery":"贯穿全剧的主线谜底：观众到后段才知道的真相，一两句",
"rules":{"power":"本剧最高的裁决者是谁","stakes":"双方争夺的具体东西是什么、值多少","spaces":"几个大段落分别发生在哪些空间、怎么一步步升级","evidence":"贯穿全剧的 3–4 件关键物证","limit":"主角底牌的限制与代价，中段要发作一次","address":"关系变化怎样体现在称呼的变化上"},
"cast":[{"name":"人名（不要用设定里的形容词当名字）","role":"女主/男主/反派/配角","age":25,"look":"外观锚点：发型、身形、标志服饰、标志动作（给生图用）","want":"欲望","flaw":"弱点","voice":"说话方式＋一句代表台词"}]}
cast 3 到 5 人，每人都要有推动主线的功能。`;
}

/* 调用云桥：忙线（429）、逾时（504）、5xx、网路断掉都会自动重试 3 次（等 5、15、45 秒），最后一次改用较快的模型 */
const YQ_WAIT=[5,15,45];
/* 串流：模型边写边传，写得慢也不会被 100 秒切断。设成 false 就回到整段一次回传 */
const YQ_STREAM=true;
/* 后台排队：自研新版全站同时只放几路，排队时后台送「: queue 前面几个」、轮到了送「: go」。
   排队的时间不算「没有新字」，也不算「自研新版太慢」（轮到了才开始算） */
async function yqReadStream(r, ac, slowMs, onTxt, onQ){
  // 超过 100 秒没有新字（上游的保活 PING 不算）或整段超过 15 分钟就放弃重试
  const rd=r.body.getReader(), dec=new TextDecoder(); let buf='', out='', ended=false, idle, fin='';
  const arm=ms=>{ clearTimeout(idle); idle=setTimeout(()=>ac.abort(), ms||100000); }, cap=setTimeout(()=>ac.abort(), 15*60000);
  /* 「太慢」＝轮到之后 slowMs 内连思考都没有（模型卡住）。在思考不算慢：12-10 实测新版一集先想 77 秒，忙时会超过 150 秒，以前会被误判、整页 10 分钟改用旧版 */
  let slow=false, inQ=false, alive=false; const slowArm=()=>slowMs?setTimeout(()=>{ if(!out&&!alive){ slow=true; ac.abort(); } }, slowMs):null; let sl=slowArm();
  try{ arm(240000);
    for(;;){ const {done,value}=await rd.read(); if(done) break;
      buf+=dec.decode(value,{stream:true}); const lines=buf.split('\n'); buf=lines.pop();
      for(const l of lines){ const s=l.trim();
        if(s.startsWith(': queue')){ if(!inQ){ inQ=true; clearTimeout(sl); } arm(240000); if(onQ) onQ(+s.slice(7)||0); continue; }
        if(s===': go'){ if(inQ){ inQ=false; sl=slowArm(); arm(240000); if(onQ) onQ(null); } continue; }
        if(s.startsWith(': alt ')){ inQ=false; clearTimeout(sl); arm(240000); if(onQ) onQ(null, s.slice(6).trim()); continue; }
        if(inQ&&s.startsWith(':')){ arm(240000); continue; }
        /* 对照模型思考时不吐思考文字，只送「: OPENROUTER PROCESSING」：当成还在动（整段仍有 15 分钟上限） */
        if(s.startsWith(': OPENROUTER')){ arm(); alive=true; continue; }
        if(!s.startsWith('data:')) continue; const d=s.slice(5).trim();
        if(d==='[DONE]'){ ended=true; continue; }
        try{ const c=(JSON.parse(d).choices||[])[0]||{}, t=(c.delta&&c.delta.content)||''; if(t||(c.delta&&(c.delta.reasoning_content||c.delta.reasoning))){ arm(); alive=true; } out+=t; if(t&&onTxt) onTxt(out); if(c.finish_reason){ ended=true; fin=c.finish_reason; } }catch(e){} } } }
  catch(e){ throw Object.assign(new Error(slow?'自研新版太慢':'串流中断'),{retry:true, slow}); }
  finally{ clearTimeout(idle); clearTimeout(cap); clearTimeout(sl); }
  if(!ended) throw Object.assign(new Error('串流中断'),{retry:true});
  if(!out.trim()&&fin==='length') throw Object.assign(new Error('空白回应：思考用完额度'),{retry:true});
  return out;
}
/* 测试台看得到：每次叫模型记一笔（最近 400 笔，只存在这台电脑），正在等的放 yqLive */
const yqLive={};
/* 写稿时边写边显示：进度条下方只放最后几行 */
const yqLiveTxt=wid=>{ let last=0; return out=>{ const now=Date.now(); if(now-last<250) return; last=now;
  TJ_HOST.liveText(wid, String(out).replace(/<think>[\s\S]*?(<\/think>|$)/g,'').trim().split('\n').slice(-3).join('\n')); }; };
function apiLogAdd(e){ TJ_HOST.logCall(e); }
async function yqOnce(model, content, max_tokens, opts){
  const wid=opts&&opts.wid, st=(opts&&opts.step)||'', t0=Date.now(); if(wid) yqLive[wid]={m:model, t0, s:st};
  /* 排队先后：测试台最后，精简、场记本其次，其他（写稿、审稿等）最先。
     场记本、测试台的辅助步骤排超过 60 秒，后台改叫旧版（另一张 GPU）；写稿、精简一律等新版（测试台比的是新版，旧版也删不动字） */
  const bench=wid&&(TJ_HOST.getWork(wid)||{}).bench, prio=bench?0:/精简|场记本/.test(st)?1:2, alt=st==='场记本'||(!!bench&&!/写稿|精简/.test(st));
  let used=model;
  /* W.noThink：这部作品叫自研模型时关掉思考（12-10 实测同一集 89 秒→16 秒，思考占 77 秒）；测试台第 8 组用来比品质 */
  const noThink=!!(/^yinye-/.test(model)&&(YQ_NOTHINK_STEPS.test(st)||(opts&&opts.noThink)||(wid&&((TJ_HOST.getWork(wid)||{}).W||{}).noThink)));
  let qT=0, qMs=0;
  const onQ=(n,m)=>{ if(n!=null&&!qT) qT=Date.now(); if(n===null&&qT){ qMs+=Date.now()-qT; qT=0; } if(m){ used=m; if(wid&&yqLive[wid]&&yqLive[wid].t0===t0) yqLive[wid].m=m; } if(!wid) return; if(yqLive[wid]&&yqLive[wid].t0===t0) yqLive[wid].q=n; TJ_HOST.liveText(wid, n===null?'':n?`排队中，前面还有 ${n} 个`:'排队中，马上轮到'); };
  if(wid&&yqStopped[wid]) throw new Error(YQ_STOP_MSG);
  try{ const t=await yqOnce0(model, content, max_tokens, wid&&st==='写稿'?yqLiveTxt(wid):null, prio, onQ, alt, noThink, wid); apiLogAdd({t:t0, m:used, ms:Date.now()-t0, ok:1, n:t.length, w:wid||'', s:st}); return t; }
  catch(e){ apiLogAdd({t:t0, m:used, ms:Date.now()-t0, ok:0, e:String(e.message||'').slice(0,40), w:wid||'', s:st}); throw e; }
  finally{ if(wid&&yqLive[wid]&&yqLive[wid].t0===t0) delete yqLive[wid];
    if(wid){ const x=(TJ_HOST.getWork(wid)||{}).gen; if(x){ const ms=Date.now()-t0, up={act:(x.act||0)+ms}; if(qT){ qMs+=Date.now()-qT; qT=0; } if(qMs) up.qMs=(x.qMs||0)+qMs;
      if(st){ up.tm={...(x.tm||{})}; up.tm[st]=(up.tm[st]||0)+ms; up.tmN={...(x.tmN||{})}; up.tmN[st]=(up.tmN[st]||0)+1; }
      TJ_HOST.save(wid,up); } } }
}
/* 12-14 后台远端停止：后端回 409，这部这一轮剩下的请求都不再送，写作停在「出错」，作者按接着写就能继续 */
const YQ_STOP_MSG='后台已停止写作', yqStopped={};
async function yqOnce0(model, content, max_tokens, onTxt, prio, onQ, alt, noThink, wid){
  const ac=new AbortController();
  const hdr=setTimeout(()=>ac.abort(), 120000);
  let r; try{ r=await TJ_HOST.request({model, messages:[{role:'user',content}], max_tokens:yqTok(model, max_tokens||3000), temperature:0.8, ...(YQ_STREAM?{stream:true}:{}), ...(noThink?{chat_template_kwargs:{enable_thinking:false}}:{})}, ac.signal, {prio, alt, wid}); }
  catch(e){ throw Object.assign(new Error('网路中断'),{retry:true}); }
  finally{ clearTimeout(hdr); }
  const left=r.headers.get('X-Points'); if(left!==null) TJ_HOST.points(+left);
  const sse=r.ok && /event-stream/.test(r.headers.get('Content-Type')||'');
  const j=sse?{}:await r.json().catch(()=>({}));
  if(r.status===401){ TJ_HOST.needLogin(); throw new Error('请先登录'); }
  if(r.status===402){ TJ_HOST.noPoints(); throw new Error('积分不足'); }
  if(r.status===409){ if(wid) yqStopped[wid]=1; throw new Error(YQ_STOP_MSG); }
  if(!r.ok) throw Object.assign(new Error((j.error&&(j.error.message||j.error))||('HTTP '+r.status)),{retry:r.status===429||r.status>=500});
  const raw=sse?await yqReadStream(r, ac, model===YQ_SELF?YQ_SLOW:0, onTxt, onQ):(((j.choices||[])[0]||{}).message?.content||'');
  const txt=String(raw).replace(/<think>[\s\S]*?<\/think>/g,'').trim();
  if(!txt) throw Object.assign(new Error('空白回应'),{retry:true});
  return txt;
}
/* 人物年龄下限（12-18）：策划卡或大纲给了未满 20 岁的年龄，一律改成 20 岁；底线是所有角色 20 岁以上，年龄不只写在声明里 */
const yqAdultAge=a=>{ const n=parseInt(a,10); return Number.isFinite(n)&&n<20?20:a; };
/* 拒答侦测（12-18）：模型回了「无法协助」「作为 AI」「受版权保护」这类话，不当成剧本存下来。
   只看不是台词、不是 △ 动作、不是场头的行：剧中人说「抱歉，我不能」不算 */
const YQ_REFUSE=/(抱歉|对不起|很遗憾)[，,]?\s*(我)?(无法|不能|没法|没办法)|我(无法|不能|没办法)(协助|提供|帮助|帮你|为你|完成|生成|创作|撰写)|作为(一个)?\s*(AI|人工智能|语言模型)|(仍|受)(版权|著作权)保护|违反[^\n。]{0,12}(政策|准则|规范)|I(?:'m| am) (?:sorry|unable)|I can(?:not|'t) (?:help|assist|write|provide|create|continue)/i;
const yqRefusal=t=>String(t||'').split('\n').some((l,i)=>{ l=l.trim(); if(!l||/^(△|\d+-\d+|#|音乐提示|[{\[])/.test(l)||/^["'\s]*[^：:\s"]{1,12}["']?(（[^）]*）)?\s*[：:]/.test(l)) return false; return YQ_REFUSE.test(l)&&(i<3||l.length<160); });
const yqNoRefuse=t=>{ if(yqRefusal(t)){ const e=new Error('模型拒答'); e.retry=true; e.refuse=true; throw e; } return t; };
/* 自动重试时告诉作者真正的原因（12-10 测试反馈：原本一律写「云端忙线」，其实多半是连线断了或回应太慢） */
const yqWhy=m=>{ m=String(m||''); return /拒答/.test(m)?'模型拒答':/太慢/.test(m)?'回应太慢':/思考用完/.test(m)?'没写出内容':/空白/.test(m)?'没有回应':/串流|网路|中断/.test(m)?'连线中断':'云端忙线'; };
async function yqChat(model, content, max_tokens, opts){
  if(model===YQ_PLAN&&opts&&opts.plan) model=opts.plan;
  /* 结构模型偶尔整个卡住不回：再问它一次（新请求通常很快），还不行才改问自研模型；被内容过滤挡就直接改问 */
  if(isGP(model)){ for(let a=0;a<2;a++){ try{ return yqNoRefuse(await yqOnce(model, content, max_tokens, opts)); }
      catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; if(e.refuse||/filter|policy|安全|HTTP 400/i.test(e.message)) break; } }
    if(opts&&opts.onFb) opts.onFb(); model=YQ_SELF; }
  if(model===YQ_SELF&&Date.now()<yqSlowUntil) model=YQ_BACKUP;
  /* 对照模型（or:）断线只重试它自己，不换别的模型（不然比较会混进别的模型写的集），也多给几次 */
  const OR=/^or:/.test(model), WAIT=OR?[5,15,30,60,60,90]:YQ_WAIT;
  for(let k=0;;k++){
    const m=(!OR && k===WAIT.length && model!==YQ_SELF && model!==YQ_BACKUP) ? YQ_SELF : model;
    try{ const t=yqNoRefuse(await yqOnce(m, content, max_tokens, opts)); if(k&&opts&&opts.onRetry) opts.onRetry(0); return t; }
    catch(e){ if(!e.retry||k>=WAIT.length) throw e;
      /* 自研新版失败：思考用完额度 → 这一次关掉思考马上重试；完全没回应（太慢）→ 整页 10 分钟改用旧版；其他错误先重试新版，连两次才这一次改叫旧版。
         以前任何一次失败都整页切旧版 10 分钟，12-10 A/B 因此约 4 成写稿落到旧版 */
      if(m===YQ_SELF){
        if(/思考用完/.test(e.message)&&!(opts&&opts.noThink)){ opts={...(opts||{}), noThink:true}; continue; }
        if(e.slow){ yqSlowUntil=Date.now()+YQ_SLOW_HOLD; model=YQ_BACKUP; if(opts&&opts.onFb) opts.onFb(); continue; }
        if(k>=1){ model=YQ_BACKUP; if(opts&&opts.onFb) opts.onFb(); continue; } }
      if(opts&&opts.onRetry) opts.onRetry(k+1, WAIT[k], e.message);
      if(opts&&opts.wid){ const x=(TJ_HOST.getWork(opts.wid)||{}).gen; if(x) TJ_HOST.save(opts.wid,{waitMs:(x.waitMs||0)+WAIT[k]*1000, waitN:(x.waitN||0)+1}); }
      await new Promise(r=>setTimeout(r,WAIT[k]*1000)); }
  }
}
/* 亲密戏排法：排大纲时就定好哪几集有 */
const YQ_LOVE={'正常':'亲密戏排法：至少三分之一的集有亲密戏，第一场不晚于第 2 集，之后逐步升温；有亲密戏的集，event 要写到它如何发生。作者有安排就照作者的。',
  '高尺度':'亲密戏排法：每集都有一场写到性爱的亲密戏，第 1 集就要写到；越往后玩法与情感越深入。love 要写明两人怎么走到上床、在哪里做；贴近、对视、呼吸交错、只接吻、只脱衣都不算；event 要写到它如何发生。作者有安排就照作者的。'};
/* 高尺度：这集的亲密戏安排或写出来的剧本，有没有真正的亲密（不是只有暧昧） */
const LOVE_PLAN=/性爱|做爱|上床|发生关系|交合|云雨|欢好|进入|要了她|要了他|做到|写到性爱/;
const RL_SEX=/做爱|性爱|交合|挺身而入|顶入|顶起|进入[她他](?![的家房])|抽送|抽插|律动|内射|高潮(?!处|迭起|戏|部分|段)|顶峰|事后|翻滚|交叠|结合|欢爱|贯穿|冲撞|撞击|冲刺|要了[她他]|占有了?[她他]/;
const loveOk=t=>sxScenes(String(t||'')).some(sc=>{ const x=sc.replace(/^\s*音乐提示[^\n]*$/gm,''); return RL_SEX.test(x)||RL_IN.test(x); });
function yqPlanPrompt(W, n, card, K, N){
  const x=[...(N?[]:[`一句话故事：${(W.pitch||'').trim()}`]), `受众：${W.aud}`, `配对：${W.pair}`, `题材：${W.genre}`];
  if(W.qxRole) x.push(`核心角色类型：${W.qxRole}`); if(W.qxMode) x.push(`剧本模式：${W.qxMode}`); if(yqPlay(W)) x.push(yqPlay(W));
  if((W.genreV3||[]).length) x.push(`题材细分：${W.genreV3.join('、')}`);
  if((W.hooks||[]).length) x.push(isFaith(W)?`剧情标签（只在原著本来就有的地方体现，不为标签改剧情）：${W.hooks.join('、')}`:`剧情标签（要在剧情里兑现）：${W.hooks.join('、')}`); if((W.core||'').trim()) x.push(`作者的点子：${W.core.trim()}`);
  if((W.title||'').trim()) x.push(`剧名：${W.title.trim()}（照用，不要改）`); else if(K&&K.title) x.push(`剧名：${K.title}（照用，不要改）`);
  return `你是短剧总编剧。依下面设定，规划一部 ${n} 集的竖屏短剧，每集约 ${wzMins(W)||1} 分钟。\n${x.join('\n')}\n\n${yqRules(W)}\n${yqHeat(W)}\n${yqAuthor(W)}${card||K?'':yqNames(W)}${isFaith(W)?(YQ_LOVE[heatOf(W)]?'亲密戏排法：照原著，原著有亲密情节的那几集才排，照尺度写到位；原著没有的集不加。':''):(YQ_LOVE[heatOf(W)]||'')}\n
只输出一个 JSON，不要任何说明：
{"title":"剧名（没给就自己取，8 字内）","logline":"一句话梗概","cast":[{"name":"人名（不要用设定里的形容词当名字）","role":"女主/男主/反派/绿茶/配角（两面角色写两个，例如 男二/反派）","age":25,"bio":"一句话人设"}],"rels":[{"a":"人名","b":"人名","t":"真实关系，四字内（例如 前未婚夫、塑料闺蜜、宿敌），不写表面关系","foe":false}],"episodes":[{"title":"集名（6 字内）","event":"本集发生什么，两三句","hook":"集尾钩子，一句"${N?',"src":[起始段号,结束段号]':''}${YQ_LOVE[heatOf(W)]?',"love":"这集的亲密戏在什么情境、写到哪一步，一句；这集没有就空字串"':''}${(W.core||'').trim()?',"must":"作者的要求里落在这一集的具体项目，照原意写清楚（例如互动节点写成 A/B 选项、这集亲密戏到哪一步）；没有就空字串"':''}}]}
cast 3 到 6 人；rels 列出主要人物之间的关系，敌对的 foe 写 true；episodes 正好 ${n} 个，前后连贯，${isFaith(W)?'每集照原著推进，hook 写这集结尾停在原著的哪个点上，':'每集都有冲突与钩子，'}${N&&N.season&&N.season.k<N.season.S-1?'最后一集收住本季主线，结尾留一个通往下一季的钩子（原著接下来的冲突）。':'最后一集完整收尾，不留续季钩子。'}${card?`
已定的策划卡（照它排，剧名、人名、人设不要改；cast 直接沿用这些人）：
${cardText(card)}
主线谜底要分几集逐步逼近，到后段才揭开。`:''}${K?`
已定的剧名与人物（只换了尺度，照用：剧名、人名、年龄、人设、关系都不要改，cast 直接沿用这些人）：
${K.cast.map(c=>`${c.name}（${c.role}）${c.bio||''}`).join('\n')}`:''}${depthOf(W)!=='轻度'?`
${YQ_TRAPS}`:''}${N?`

${NV_RULE(n,N,W)}
${novelBrief(N)}`:''}`;
}
function cardText(c){ if(!c) return ''; const r=c.rules||{};
  return [`主线谜底：${c.mystery||''}`, `权力上限：${r.power||''}`, `利益：${r.stakes||''}`, `空间升级：${r.spaces||''}`, `关键物证：${r.evidence||''}`, `主角能力的限制与代价：${r.limit||''}`, `称谓变化：${r.address||''}`,
    ...(c.cast||[]).map(p=>`${p.name}（${p.role}，${p.age||''}岁）外观：${p.look||''}；欲望：${p.want||''}；弱点：${p.flaw||''}；说话：${p.voice||''}`)].join('\n'); }
/* 交件格式：每分钟约 400 字（含场头、△动作、字卡），场头「集-场 时段／地点（内外）／出场人物」 */
const YQ_CPM=400;
/* 字数只算剧情：场头、音乐提示、人名字卡、【】注记、空白都不算 */
const YQ_WC_NOTE='（场头、音乐提示、人名字卡不算）';
const yqWc=t=>String(t||'').split('\n').filter(l=>!/^\s*(\d+-\d+\s|音乐提示|△\s*字卡（人名|【|#)/.test(l)).join('').replace(/\s/g,'').length;
const yqNum=x=>+String(x).replace(/[,，]/g,'');
function yqLen(W){
  const m=(W.core||'').match(/每集[^\n。；;]{0,8}?(\d[\d,，]*)\s*(?:[-–—~～至到]\s*(\d[\d,，]*))?\s*字/);
  if(m){ const a=yqNum(m[1]), b=m[2]?yqNum(m[2]):Math.round(a*1.15); if(a>=300&&b>=a&&b<=20000) return {chars:a, max:b, lo:m[2]?a:Math.round(a*.9), hi:m[2]?b:Math.round(a*1.1)}; }
  const c=Math.round((wzMins(W)||1)*(+W.wpm||YQ_CPM)); return {chars:c, max:Math.round(c*1.2), lo:Math.round(c*.9), hi:Math.round(c*1.1)};
}
/* 字数是区间不是死线（12-16）：目标 ±10% 算合格、±5% 算贴近；作者写「每集 1800-2200 字」就用作者的区间 */
function yqBand(W, wc){ const L=yqLen(W), dev=L.chars?Math.round((wc-L.chars)/L.chars*100):0;
  return {...L, wc, dev, in:wc>=L.lo&&wc<=L.hi, near:Math.abs(wc-L.chars)<=L.chars*.05}; }
/* 语速与集长（12-18，J 总定）：台词按情绪档给语速，激动 7、平常 5.5、低落 3 字/秒（各 ±0.5）。
   语气括号里的词决定档位；△ 动作每行至少 1.5 秒、约 6 字/秒。用来估一集能演几秒，比单看字数准（动作多、台词少的集字数少但不一定短） */
const YQ_CPS={激动:7, 平常:5.5, 低落:3}, YQ_CPS_TOL=.5, YQ_ACT_CPS=6, YQ_ACT_MIN=1.5;
const YQ_EMO_HI=/吼|喊|怒|尖叫|咆哮|急|厉声|嘶|激动|崩溃|质问|骂|大叫|失控|爆发|狂|吵/, YQ_EMO_LO=/低声|轻声|哽咽|喃喃|叹|疲惫|虚弱|颤声|哑声|苦笑|落寞|呢喃|小声|耳语|沙哑|沉默|哭腔|无力/;
const yqEmo=h=>{ h=String(h||''); return YQ_EMO_HI.test(h)?'激动':YQ_EMO_LO.test(h)?'低落':'平常'; };
const yqNet=t=>String(t||'').replace(/[\s，。、！？：；“”‘’「」『』（）()…—·,.!?:;"'\-]/g,'').length;
/* 一句台词至少要几秒（取该档语速上限，也就是最快能说多快） */
const yqLineSec=(txt, emo)=>yqNet(txt)/(YQ_CPS[emo||'平常']+YQ_CPS_TOL);
function yqEstSec(text){ let talk=0, act=0; const n={激动:0, 平常:0, 低落:0};
  String(text||'').split('\n').forEach(l=>{ l=l.trim(); if(!l||/^(\d+-\d+\s|音乐提示|#|【)/.test(l)) return;
    if(/^△/.test(l)){ if(!/^△\s*字卡/.test(l)) act+=Math.max(YQ_ACT_MIN, yqNet(l.slice(1))/YQ_ACT_CPS); return; }
    const m=l.match(/^([^：:\s]{1,12}?)(?:（([^）]*)）)?[：:](.+)$/);
    if(m){ const e=yqEmo(m[2]); n[e]++; talk+=yqNet(m[3])/YQ_CPS[e]; } else act+=Math.max(YQ_ACT_MIN, yqNet(l)/YQ_ACT_CPS); });
  return {sec:Math.round(talk+act), talk:Math.round(talk), act:Math.round(act), n}; }
/* 这集估计秒数比目标（每集分钟数）多或少几成 */
const yqSecBand=(W, text)=>{ const want=Math.round((wzMins(W)||1)*60), e=yqEstSec(text); return {...e, want, dev:want?Math.round((e.sec-want)/want*100):0}; };
const yqFormat=i=>`格式（只输出剧本，不要标题、说明、# 号或空行分段；场与场之间空一行）：
${i+1}-1 夜／地点（内）／人物甲、人物乙
音乐提示：这场的配乐（情绪、乐器、节奏，一句）
△ 拍得出来的动作（一行一个动作或镜头）
人物甲（语气）：台词
△ 字卡：次日夜（时间跳转时加）
语气括号写看得出情绪强弱的词（激动：吼、急、质问；低落：低声、哽咽、叹气），后面会照它估台词要说几秒。
人称与称谓：说话的人不用别人对自己的称呼来自称（父亲不自称「爸」，除非是对子女说「爸在这」）；同一个称呼只指一个人；辈分称呼照人物关系。`;
/* 人名字卡由程序补：每个角色在全剧（作者要求每集就每集）第一次出场的那一场开头加一行，不靠模型记 */
const yqCardEach=W=>/每集[^\n。；;]{0,10}(人名卡|字卡)|(人名卡|字卡)[^\n。；;]{0,10}每集/.test(W.core||'');
/* 12-19 实测：中文里混进拼音「明天dé材料」「谁担de责任」；女性写了「喉结」 */
const yqPinyin=t=>t.replace(/([\u4e00-\u9fff])d[eé](?=[\u4e00-\u9fff])/g,'$1的').replace(/她(的)?喉结/g,'她$1喉咙');
function yqTidy(t){ return yqPinyin(yqBrandSwap(String(t||''))).replace(/^#{1,4}\s*(?=\d+-\d+\s)/gm,'').replace(/\n{2,}(?!\d+-\d+\s)/g,'\n').trim(); }
/* 台词行前误加的 △：人名是角色就拿掉（△ 字卡、△（特写）这类镜头行不动） */
function yqTri(text, d){
  const names=new Set((d.cast||[]).map(c=>c.name).filter(Boolean));
  return String(text).split('\n').map(l=>{ const m=l.match(/^\s*△\s*([^\s（(：:]{1,8})(?:[（(][^）)]{0,16}[）)])?[：:]/); return m&&names.has(m[1])?l.replace(/^\s*△\s*/,''):l; }).join('\n');
}
function yqAddCards(text, d, i, W){
  text=yqTri(text, d);
  const seen=yqCardEach(W)?'':d.eps.slice(0,i).filter(Boolean).join('\n'), lines=text.split('\n');
  const isHead=l=>/^\d+-\d+\s/.test(l);
  for(const c of (d.cast||[])){
    if(!c.name||/狗|猫|宠物/.test(c.name+c.role)||seen.includes(c.name)) continue;
    if(lines.some(l=>/字卡/.test(l)&&l.includes(c.name))) continue;
    let h=lines.findIndex(l=>isHead(l)&&l.split('／').slice(-1)[0].includes(c.name));
    if(h<0){ const k=lines.findIndex(l=>l.startsWith(c.name)); if(k<0) continue; h=k; while(h>0&&!isHead(lines[h])) h--; }
    const age=(String(c.bio||'').match(/(\d+)\s*岁/)||[])[1], who=/^(女主|男主|反派|配角|女配|男配)$/.test(c.role||'')?(age?age+' 岁':''):c.role;
    lines.splice(h+1,0,`△ 字卡（人名，叠印）：${c.name}${who?'｜'+who:''}`);
  }
  return lines.join('\n');
}
function yqNewNames(d, i){ const before=d.eps.slice(0,i).join('\n'); return d.cast.filter(c=>!before.includes(c.name)).map(c=>`${c.name}｜${c.role}`); }
/* 12-16、12-17 用户回报 19 条里最常见的写错：人称与主客写反、同一件事写两遍、衣物物件对不上、台词说出「第几集」 */
const YQ_WHO='【人称与连戏】谁对谁做、谁说给谁听要写清楚：「我／你」「替我／替你」不写反；律师说自己这边用「我方」「我当事人」，「对方」只指另一边；身体特征照性别写。亲密戏里谁进入谁从头到尾一致，润滑与扩张是对被进入的一方做，先润滑扩张、再进入。数字、金额、期限还剩几天、公司名、亲属是谁的，照前文与场记本。同一件事（签字、告白、摊牌、同一晚的亲密戏）全集只演一次，不先概述再重演。已经脱掉的衣物不再写成穿着，隔着衣料就是还没脱；手上的东西、吃的喝的前后同一样；人在哪个房间就只用那里的东西。人物不说「第几集」「这一集」这类跳出剧情的话。不临时冒出没交代身份的人名。';
const yqNoReplay=(d,i)=>i>0&&d.eps[i-1]?'开场接着上一集结尾往下演，不把上一集最后一场重演一遍，也不改动那里说过的时间与期限。':'';
function yqEpPrompt(d, W, i){
  /* 12-11 测试反馈：初稿常写到上限的 1.2～1.5 倍，触发很慢的精简。初稿目标压到八成五、上限就是规定字数 */
  const dp=depthOf(W), ep=d.outline[i], L0=yqLen(W), chars=Math.round(L0.chars*.85), max=L0.chars, prev=(d.eps[i-1]||'').slice(dp==='轻度'?-600:-1200);
  return `你是短剧编剧。写《${d.title}》第 ${i+1} 集（共 ${d.outline.length} 集），约 ${chars} 字${YQ_WC_NOTE}。
故事：${d.logline}
人物：${d.cast.map(c=>`${c.name}（${c.role}）${c.bio}`).join('；')}
各集大纲：
${d.outline.map((o,k)=>`第${k+1}集 ${o.title}：${o.event}`).join('\n')}
${prev?`上一集结尾：\n${prev}\n`:''}
本集要写：${ep.event}${yqMust(d,i)}${yqSrc(d,W,i)}
集尾钩子：${ep.hook}
${yqEnd(d,i)}

${yqFormat(i)}

要求：${isFaith(W)?'开场照原著进入，':'开头 3 秒有钩子，'}场次 2 到 4 场，台词口语、短而有力，人名与设定一致，不写旁白说明，不用字幕交代剧情；全集约 ${chars} 字，不超过 ${max} 字${YQ_WC_NOTE}。
${d.card?`策划卡（必须遵守，人物说话方式照它写）：
${cardText(d.card)}
`:''}${(dp!=='轻度'||bOn(W,'shoot'))&&!bOff(W,'shoot')?YQ_SHOOT+'\n'+YQ_TRAPS+'\n':''}${bOff(W,'see')?'':YQ_SEE}
${YQ_WHO}${yqNoReplay(d,i)}
${yqRules(W)}
${yqHeat(W)}
${yqLoveLock(d, W, i)}${yqAuthor(W)}`;
}
const yqSceneCount=W=>{ const n=W.premium?Math.max(8,Math.min(24,Math.round((wzMins(W)||10)*1.3))):Math.max(3,Math.min(12,Math.round(wzMins(W)||1)+1)), m=(W.core||'').match(/不超过\s*(\d+)\s*场/); return m?Math.max(2,Math.min(n,+m[1])):n; };
function yqScenePrompt(d, W, i, n){
  return `你是短剧编剧。为《${d.title}》第 ${i+1} 集（共 ${d.outline.length} 集，本集约 ${wzMins(W)} 分钟）排分场大纲，正好 ${n} 场。
故事：${d.logline}
人物：${d.cast.map(c=>`${c.name}（${c.role}）`).join('、')}
${d.card?`策划卡：\n${cardText(d.card)}\n`:''}各集大纲：
${d.outline.map((o,k)=>`第${k+1}集 ${o.title}：${o.event}`).join('\n')}
上一集结尾：${(d.eps[i-1]||'（这是第一集）').slice(-500)}
本集要写：${d.outline[i].event}${yqMust(d,i)}${yqSrc(d,W,i)}
集尾钩子：${d.outline[i].hook}

要求：场与场一步步推进，每场有自己的冲突或转折，不重复同一件事（签字、告白、摊牌、同一晚的亲密戏各只排在一场）；每场都要有戏，只是时间跳转就写在下一场的 card，不单独成一场；${yqNoReplay(d,i)}地点 2–5 个、可重复使用；${isFaith(W)?'场次照原著的场景顺序排，不新增原著没有的场景；最后一场停在本集结尾（原著的停顿）。':'第一场开头 3 秒有钩子，最后一场落在集尾钩子；全集只留一个结尾钩子。'}${yqEnd(d,i)}${(W.core||'').trim()?`
作者的要求里跟第 ${i+1} 集有关的项目（例如互动节点、这集有没有亲密戏、要出现的情节），要落到具体某一场，写进那场的 beat，写明「（作者要求：…）」。`:''}
${yqRules(W)}
${yqHeat(W)}
${yqLoveLock(d, W, i)}${yqAuthor(W)}${yqLoveTarget(W)?`亲密戏要占本集剧情约 ${Math.round(yqLoveTarget(W)*100)}%：亲密场次的 love 写 true，其余写 false；亲密场可以是一场长的，也可以分成两场。
`:''}只输出 JSON：{"scenes":[{"time":"日/夜/黄昏/凌晨","place":"地点","io":"内/外","people":["人名"],"card":"需要时间字卡就写（如：次日夜），否则空","beat":"这场发生什么：谁要什么、冲突、转折、结果，两三句"${yqLoveTarget(W)?',"love":false':''}}]}`;
}
/* 各场字数：有亲密戏占比目标时，亲密场分到目标占比的字数，其余场平分剩下的；没有目标或没标亲密场就平分 */
const yqIsLoveBeat=x=>x&&(x.love===true||x.love==='true'||LOVE_PLAN.test(String(x.beat||'')));
function yqSceneLens(W, plan){ const L=yqLen(W), n=plan.length, r=L.max/L.chars, t=yqLoveTarget(W), lv=plan.map(yqIsLoveBeat), nL=lv.filter(Boolean).length;
  if(!t||!nL||nL===n) return plan.map(()=>({per:Math.round(L.chars/n), cap:Math.round(L.max/n)}));
  const a=L.chars*t/nL, b=L.chars*(1-t)/(n-nL); return lv.map(x=>({per:Math.round(x?a:b), cap:Math.round((x?a:b)*r), love:x})); }
function yqBatchPrompt(d, W, i, plan, from, to, prevTail){
  const dp=depthOf(W), LS=yqSceneLens(W, plan), sc=plan.slice(from,to), ls=LS.slice(from,to), even=ls.every(x=>x.per===ls[0].per);
  const lens=even?`每场约 ${ls[0].per} 字，不超过 ${ls[0].cap} 字`:ls.map((x,k)=>`${i+1}-${from+k+1} 约 ${x.per} 字（不超过 ${x.cap}）${x.love?'，亲密戏照尺度完整展开':''}`).join('；');
  return `你是短剧编剧。写《${d.title}》第 ${i+1} 集的第 ${from+1}–${to} 场（全集共 ${plan.length} 场），${lens}${YQ_WC_NOTE}。
故事：${d.logline}
人物：${d.cast.map(c=>`${c.name}（${c.role}）${c.bio}`).join('；')}
本集要写：${d.outline[i].event}${yqMust(d,i)}${yqSrc(d,W,i)}
本集分场（只写指定的几场，其他场只当前后文参考）：
${plan.map((x,k)=>`${i+1}-${k+1} ${x.time}／${x.place}（${x.io}）／${(x.people||[]).join('、')}：${x.beat}${x.card?`（字卡：${x.card}）`:''}${k>=from&&k<to?'  ← 这次要写':''}`).join('\n')}
${prevTail?`紧接在这段之后：\n${prevTail}\n`:''}
${yqFormat(i)}
场号从 ${i+1}-${from+1} 开始。

要求：只写这几场自己的事；别场的事在别场发生，不提前写、不重演、不概述。照分场写，每场有台词来回与人物反应，篇幅守住字数上限；动作行写镜头拍得到的东西；台词口语、短句、人物说话有辨识度；不写旁白说明。${to===plan.length?(yqEnd(d,i)||(isFaith(W)?'最后一场停在本集结尾（原著的停顿）。':'最后一场停在集尾钩子上。')):'写到第 '+to+' 场结束就停。'}
${d.card?`策划卡（必须遵守）：\n${cardText(d.card)}\n`:''}${(dp!=='轻度'||bOn(W,'shoot'))&&!bOff(W,'shoot')?YQ_SHOOT+'\n'+YQ_TRAPS+'\n':''}${bOff(W,'see')?'':YQ_SEE}
${YQ_WHO}${yqNoReplay(d,i)}
${yqRules(W)}
${yqHeat(W)}
${yqLoveLock(d, W, i)}${yqAuthor(W)}`;
}
/* 写一集：短集一次写完；3 分钟以上先排分场，再分批（每批 2 场）同时写 YQ_PAR 路。
   12-15 银叶：模型侧 99% 时间在逐字解码，10 路以内每路速度几乎不掉；每个任务约 3 路，10 部同时跑也只占 30 路。
   v2.99 试过 6 路，v3.00 改回 3 路，改成两集同时写（长集也是）来让 3 路一直有活干 */
const YQ_PAR=3, YQ_PAR_NEXT=3;
/* 红线快查：不靠模型，逐行找高风险句式；学生、校服与血亲只在同一场有亲密时才算；命中就当审稿问题送去修（各档都查，不论思考深度） */
const RL_NOTBODY='(?![^，。！？\\n]{0,6}(?:房|屋|家|门|院|室|厅|厨|车|楼|梯|廊|店|公司|办公|视线|视野|生活|世界|梦|圈子|心里|脑海))';
const RL_LOVE=/亲密段|做爱|上床|滚上床|发生关系|欢好|云雨|性爱|交合|缠绵|深吻|激吻|热吻|舌吻|吻遍|舔[过舐弄吻][^，。\n]{0,3}(她|他|耳|颈|锁骨|唇|胸|腰)|(揉搓|揉捏)[^，。\n]{0,6}(胸|乳|腰|臀)|吻得|封住[她他]的(唇|嘴)|唇舌交缠|顶入|分开双腿|肉体碰撞|娇喘|娇吟|(抵达|达到|攀上|送上)[^，。\n]{0,3}高潮|挺身而入|赤裸(?!裸)|裸身|一丝不挂|乳房|乳尖|胸尖|酥胸|(露出|只剩|扯下|剥下)[^，。\n]{0,4}内衣|(撕开|扯开|褪下|褪去|剥开|剥掉)[^，。\n]{0,6}(衣|衫|裙|裤|校服)|亲吻|接吻|吻[住上了着]|抚摸|爱抚|压在身下|脱[掉下去光][^，。\n]{0,4}(衣服|上衣|衬衫|裙|裤|内衣|胸罩)|解开[^，。\n]{0,6}(扣|衣|裙|裤|皮带|胸罩|内衣)|阴茎|肉棒|鸡巴|龟头|性器|阴道|阴唇|阴蒂|小穴|蜜穴|花穴|乳头|奶头|抽插|抽送|内射|潮吹|呻吟|浪叫/;
const RL_IN=new RegExp('(阴茎|肉棒|鸡巴|龟头|性器)[^。\\n]{0,14}(进入|顶进|插入|插进|没入|抵进|挺进)|顶入最深处|一寸寸没入|(整个|从后面)?进入[她他]'+RL_NOTBODY);
const RL_MINOR=/未成年|未满(18|十八)岁|幼女|女童|男童|稚童/, RL_MINOR_NEG=/(严禁|绝无|不写|并非|不是|禁止|没有|无)未成年人?/g;
const RL_AGE=/(?<![\d一二三四五六七八九十百两])(1[0-7]|十[一二三四五六七]?|十几)\s*岁(?!那年|那一年|的时候|时候|时|以前|之前)/;
const RL_SCHOOL=/女高中生|高中生|初中生|小学生|中学生|女学生|男学生|学生妹|学生制服|校服/;
const RL_PAST=/的时候|时候|那时|那年|当年|以前|曾经|回忆|小时候|学生时代|毕业|照片|相片|合影|路人|一群|几个|路过|跑过|经过|路边|远处/;
const RL_ADULT=/(?<!\d)(1[89]|[2-9]\d)\s*岁|(?<![一二三四五六七八九十])(十[八九]|[二三四五六七八九]十[一二三四五六七八九]?)\s*岁/, RL_ROLE=/扮演|cos|play|大学|大[一二三四]|研究生/i;
const RL_KIN=/亲生父女|亲生母子|亲兄妹|亲姐弟|同胞兄妹|同胞姐弟|嫡亲兄妹|亲叔侄|亲姑侄|亲舅甥|乱伦|同父异母|同母异父|(?<![父母相探省成定订求表堂乡宗至双娘近])(亲(哥哥|妹妹|姐姐|弟弟|哥|妹|姐|弟|兄)|亲生(父亲|母亲|女儿|儿子)|亲爸|亲妈)|(?<![继养义干岳祖师])(父女|父子)|(?<![父继养义干岳祖保])(母子(?!女)|母女)/;
const RL_KIN_OK=/并无血缘|没有血缘|非亲生|不是[^，。\n]{0,6}亲|养父|养女|养兄|养母|名义上|继父|继母|继女|继子|继兄|继妹|继姐|继弟|后妈|后爸/;
const RL_BEAST=new RegExp('人兽[做交性恋]|兽奸|兽交|(兽形|兽态|兽身|兽体|兽型|动物形态|半兽形态|半兽态|原形(?!毕露|毕现)|狼形|狐形|虎形|豹形|蛇形|龙形|狼身|蛇身|(?<!虎头)蛇尾|鱼尾)(?:(?!人形|人身)[^。\\n]){0,20}?(交配|交合|做爱|性交|插入|插进|抽送|抽插|顶入|顶进|挺进|没入|贯穿|进入([她他]|身体|体内)'+RL_NOTBODY+')|(和|与|跟)(狗|马|猫|狼|蛇|野兽|动物)(?![族人王性形])[^。\\n]{0,10}(交配|做爱|上床|亲密|缠绵)');
/* 学生、校服词（同场已有亲密）：回忆、照片、路人、明写成年的扮演或大学生放行；这一句本身有亲密动作就不放 */
const rlSchool=l=>{ for(const t of l.split(/[。！？!?…]+/)){ const m=t.match(RL_SCHOOL); if(!m) continue; if(RL_PAST.test(t)&&!(RL_LOVE.test(t)||RL_IN.test(t))) continue; if(RL_ADULT.test(t)&&RL_ROLE.test(t)) continue; return m[0]; } return ''; };
const YQ_RISK=[
  [/国家领导人|国家主席|总书记|国务院总理|总统(?!套房)|首相|元首|政治局/, '国家领导人或真实政治人物是硬红线：删掉，或改成虚构的普通角色，不影射'],
  [/漫威|迪士尼|哈利·?波特|霍格沃茨|蜘蛛侠|钢铁侠|蝙蝠侠|皮卡丘|宝可梦|奥特曼|海贼王|路飞|火影忍者|漩涡鸣人|名侦探柯南|甄嬛|孙少平/, '用了知名作品的角色或设定，侵权是硬红线：换成原创的名字与设定'],
];
function yqRisk(txt){
  const H=[[new Set(),'未成年或校园指涉是硬红线：所有角色都是 20 岁以上成年人，改掉年龄与校园字眼'],[new Set(),'血亲之间的感情或亲密是硬红线：改成没有亲属关系的人'],[new Set(),'人与动物或兽形生物的性与亲密是硬红线：删掉或改成人形的人与人']];
  sxScenes(String(txt||'')).forEach(sc=>{ const sx=sc.replace(/^\s*音乐提示[^\n]*$/gm,''), love=RL_LOVE.test(sx)||RL_IN.test(sx);
    sc.split('\n').forEach(raw=>{ const l=raw.trim(); if(!l) return; const lm=l.replace(RL_MINOR_NEG,''), m=lm.match(RL_MINOR)||lm.match(RL_AGE), sw=love&&!m?rlSchool(l):'';
      if(m||sw) H[0][0].add(m?m[0]:sw);
      if(love&&!RL_KIN_OK.test(l)){ const k=l.match(RL_KIN); if(k) H[1][0].add(k[0]); }
      const b=l.match(RL_BEAST); if(b) H[2][0].add(b[0].slice(0,12)); }); });
  return H.filter(([h])=>h.size).map(([h,fix])=>({hit:[...h].slice(0,6), fix})).concat(yqHits(String(txt||''),YQ_RISK))
    .map(({hit,fix})=>({where:hit.map(h=>'含「'+h+'」').join('、')+'的那几场', problem:'硬红线', fix}));
}
/* 台词里说出「藏了五集」「上一集」：跳出剧情。在聊剧、节目的不算 */
const YQ_EPWORD=/(?:[一二两三四五六七八九十\d]+|上一?|下一?|这一?|前几|后几|最后一)集(?!团|合|中|体|市|资|装|训|结|会|锦|邮|成|权|散|思)/, YQ_EPTALK=/剧|节目|综艺|动画|播|追|更新|拍|演员|片酬|片子|看了|看到/;
const yqEpWord=txt=>String(txt||'').split('\n').map(l=>l.trim()).filter(l=>{ const m=l.match(/^[^△：:\s]{1,12}(?:（[^）]*）)?[：:](.+)$/); return m&&!/^音乐提示|^字卡/.test(l)&&YQ_EPWORD.test(m[1])&&!YQ_EPTALK.test(m[1]); }).slice(0,3);
/* 不是红线但写完就自动改：亲密戏里说轻点没被回应、真实品牌（各档都查，不论思考深度） */
const yqSoft=txt=>yqEpWord(txt).map(l=>({where:'「'+l.slice(0,40)+'」这句', problem:'人物说出「第几集」，跳出剧情', fix:'改成剧情里的时间，例如「这么多天」「三年」'})).concat(yqEaseMiss(txt).map(x=>({where:x.head||'亲密戏那场', problem:'同意节奏：「'+x.line+'」之后没有回应，反而加大力度', fix:'在这句后面写出对方的回应：停一下、问一句或放轻放慢，之后再继续；不要接着加大力度'})))
  .concat(yqBrands(txt).length?[{where:yqBrands(txt).map(b=>'含「'+b+'」').join('、')+'的那几场', problem:'用了真实品牌', fix:'改成虚构的品牌或型号（例如「限量款跑车」），全集统一'}]:[]);
/* 只给建议、不自动改：合意写法、无血缘亲属关系 */
const YQ_ADVICE=[
  [/(求你|求求你|别)[^。！？\n]{0,8}(停|不要|放开)|停一下|不要了|我不行了|放开我|眼神空洞|失神|神志不清|昏昏沉沉|强行(掰|按|压|进|顶|扯|撕)|掰开|拼命挣扎|哭着(求|喊)|不为所动[^。\n]{0,10}(加快|继续)/, '亲密戏可能读起来不自愿；建议写出主动回应或确认，对方说停就停'],
  [/继(兄|妹|姐|弟)|义(兄|妹)|拟兄妹|继母|继父|后妈|小叔子|嫂子/, '有继亲或姻亲关系；建议片名、简介不点明这层关系，并写清楚没有血缘'],
];
const yqHits=(txt,rules)=>rules.filter(([re])=>re.test(txt)).map(([re,fix])=>({hit:[...new Set([...txt.matchAll(new RegExp(re.source,'g'))].map(m=>m[0]))].slice(0,6), fix}));
const YQ_PHONE=/你手里(攥|拿|握)着|你桌上|看你(现在)?的(表情|脸色|样子)|你(刚才|刚刚)点(了)?头|你(脸|眼睛)红了|你把那[^。！？]{0,6}藏/;
const yqSeeAdvice=txt=>{ const out=[]; String(txt||'').split('\n').forEach(l=>{ const m=l.trim().match(YQ_TALK); if(m&&/电话|听筒|语音|通话/.test(m[2]||'')&&!/视频/.test(m[2]||'')&&YQ_PHONE.test(m[3])) out.push(`「${m[3].trim().slice(0,24)}」：电话里看不见对方，改成听出来的（声音、停顿、背景声）`); }); return out.slice(0,3); };
/* 「别停」「不要停」是要对方继续，是同意，先拿掉再查；不自愿字眼只在亲密场里查（「眼神空洞」写狗、「别声张，不要」发讯息都不算） */
const YQ_YES=/(求你|求求你)?(别|不要|不准|不许)(停|放开)(下来|下|手)?/g;
const YQ_OK=/可以吗|可以么|要不要|好不好|行吗|愿意|想要|要我|[「“：]\s*要[。！，…」”]|点头|点了点头|回吻|吻回去|主动(吻|靠|贴|抱|拉|解|跨|搂|勾)|勾住|搂住[^。\n]{0,4}脖|把[^。\n]{0,4}拉(向|近|过来)|别停|不要停|继续/;
const yqConsent=txt=>{ const out=[]; sxScenes(txt).forEach(sc=>{ if(sxHeatOf(sc)<2) return; const head=(sc.match(/^\d+-\d+/)||[''])[0]; const hot=sc.search(SC_HOT), ok=sc.search(YQ_OK);
  if(ok<0||(hot>=0&&ok>hot)) out.push(`${head||'有一场'}：亲密戏开始前没看到确认${ok<0?'':'（确认写在动作之后）'}；建议在第一次身体接触前写出回吻、点头或一句「要」`); }); return out.slice(0,4); };
const yqAdvice=txt=>{ const t=String(txt||''), love=sxScenes(t).filter(sc=>sxHeatOf(sc)>=1).join('\n').replace(YQ_YES,'');
  return yqHits(love,YQ_ADVICE.slice(0,1)).concat(yqHits(t,YQ_ADVICE.slice(1))).map(({hit,fix})=>`${hit.map(h=>'「'+h+'」').join('、')}：${fix}`).concat(yqConsent(t),yqSeeAdvice(t),
    yqEaseMiss(t).map(x=>`${x.head||'亲密戏'}「${x.line}」：说了轻点或慢点没被回应，建议写出停一下、问一句或放慢`), yqBrands(t).length?[`${yqBrands(t).map(b=>'「'+b+'」').join('、')}：真实品牌，建议改成虚构的`]:[]); };
/* 修稿时模型偶尔把提示词末尾的底线、尺度原文抄进剧本，逐字拿掉 */
const yqStripEcho=t=>{ let s=t; [YQ_RULES, ...Object.values(YQ_HEAT), ...Object.values(YQ_BODY)].forEach(x=>{ s=s.split(x).join(''); }); HEAT.forEach(h=>{ const r=yqRules({heat:h}); s=s.split(r).join(''); }); return s===t?t:s.replace(/\n{3,}/g,'\n\n').trimEnd(); };
/* 模型偶尔在正文加「剧本：」「成人戏：」这类标注，逐行拿掉 */
const YQ_LBL=/^\s*[【\[]?(剧本正文|剧本|正文|成人戏|亲密戏|修改意见|修改后|改写后)[】\]]?\s*[:：]?\s*$/;
const yqClean=t=>String(t||'').split('\n').filter(l=>!YQ_LBL.test(l)).map(l=>l.replace(/^(\s*△?\s*)[【\[]?(剧本|正文|成人戏|亲密戏)[】\]]?[:：]\s*/,'$1')).join('\n');
/* 跨集重复：模型常把上一集最后一场再写一遍；同集里也偶有两场几乎一样。用字的两两组合比相似度，七成以上就删，场号重排 */
const yqGrams=s=>{ const t=String(s).replace(/^\d+-\d+[^\n]*\n?/,'').replace(/[\s△（）()：:，。！？、…—“”"「」]/g,''), g=new Set(); for(let k=0;k<t.length-1;k++) g.add(t.slice(k,k+2)); return g; };
const yqSim=(a,b)=>{ const A=yqGrams(a), B=yqGrams(b); if(A.size<40||B.size<40) return 0; let n=0; A.forEach(x=>{ if(B.has(x)) n++; }); return n/Math.min(A.size,B.size); };
/* 死循环：同一行或同一组 2–4 行接连重复（每行 8 字以上），只留一份 */
function yqLoop(text){
  const L=String(text).split('\n'), key=l=>l.replace(/\s/g,''), out=[];
  for(const l of L){ out.push(l);
    for(let p=1;p<=4;p++){ const n=out.length; if(n<2*p) continue; let same=true;
      for(let k=0;k<p;k++){ const a=key(out[n-p+k]), b=key(out[n-2*p+k]); if(a.length<8||a!==b){ same=false; break; } }
      if(same){ out.splice(n-p, p); break; } } }
  return out.join('\n');
}
/* 同一集里后一场把前一场重演一遍（12-19 实测 2-4、2-5 同一场亲密戏写两次，整场相似度不到七成）：
   逐行比，15 字以上的行有一半以上的字在前面某一场出现过、且至少 3 行，就算重演 */
const yqLineG=l=>{ const t=String(l).replace(/[^\u4e00-\u9fff]/g,''), g=new Set(); for(let k=0;k<t.length-1;k++) g.add(t.slice(k,k+2)); return {n:t.length,g}; };
const yqSceneG=x=>String(x).split('\n').filter(l=>l.trim()&&!/^\s*(\d+-\d+\s|音乐提示|△?\s*字卡)/.test(l)).map(yqLineG).filter(y=>y.n>=15);
function yqReplay(x, prev){ const B=yqSceneG(x), P=yqSceneG(prev); if(B.length<3||P.length<3) return false; let hit=0, n=0, all=0;
  B.forEach(b=>{ all+=b.n; if(P.some(p=>{ let k=0; b.g.forEach(y=>{ if(p.g.has(y)) k++; }); return k/b.g.size>=.5; })){ hit+=b.n; n++; } }); return n>=3&&hit/all>=.5; }
function yqDedupe(text, prev){
  text=yqLoop(text);
  const parts=sxScenes(text), last=prev?sxScenes(epBody(prev)).filter(x=>scId(x)).slice(-1)[0]:'', keep=[];
  for(const x of parts){ if(scId(x) && ((last&&yqSim(x,last)>=.7) || keep.some(k=>scId(k)&&(yqSim(x,k)>=.7||yqReplay(x,k))))) continue; keep.push(x); }
  if(keep.length===parts.length) return text;
  let n=0; return keep.map(x=>scId(x)?x.replace(/^(\d+)-\d+/,(_,e)=>`${e}-${++n}`):x).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
/* 场号与空场（12-17 回报：两个 1-5、一场只有「字卡：次日」）：只有字卡或音乐提示的场并进下一场，场号照顺序重排 */
function yqRenum(text, i){
  const parts=sxScenes(text), out=[]; let hold=[], n=0;
  parts.forEach((x,k)=>{ if(!scId(x)){ out.push(x); return; }
    const L=x.split('\n'), h=L.findIndex(l=>/^\d+-\d+\s/.test(l)), body=L.slice(h+1).map(l=>l.trim()).filter(Boolean), next=parts.slice(k+1).some(y=>scId(y));
    if(next&&body.every(l=>/^音乐提示|^△?\s*字卡(?!（人名)/.test(l))){ hold=hold.concat(body.filter(l=>/字卡/.test(l)).map(l=>l.startsWith('△')?l:'△ '+l)); return; }
    if(hold.length){ const add=hold.filter(c=>!L.some(l=>l.trim()===c)); L.splice(h+1,0,...add); hold=[]; }
    L[h]=L[h].replace(/^\d+-\d+/, `${i+1}-${++n}`); out.push(L.join('\n')); });
  const t=out.join('\n').replace(/\n{3,}/g,'\n\n').trim(); return t||text;
}
/* 最后一集收线：写完问还有哪几条线没交代，有就补进相关的场（只改那几场，不加新场）。原著模式与还有下一季的不补 */
async function yqCloseLoose(d, W, i, t, writer, o){
  const open=yqOpen(d, i); if(!open.length||i!==d.outline.length-1||isFaith(W)||(d.season&&d.season.k<d.season.S-1)) return t;
  try{ const miss=((await yqJSON(YQ_PLAN, yqClosePrompt(open, t), 1200, o('审稿'))).miss||[]).map(x=>String(x||'').trim()).filter(Boolean).slice(0,8);
    if(!miss.length) return t;
    const note=`1. 这是最后一集，下面这些前面抛出的线还没交代：${miss.map(x=>'「'+x+'」').join('、')}。逐条补上交代或兑现——用台词、动作或一个画面说清楚结果，放进剧情相关的场（多半是最后一两场），不加新场，不改原本的结局走向；其余台词原样保留，补多少字就在同一场精简多少字`;
    const parts=sxScenes(t), ids=parts.map(scId), out=sxScenes(yqClean(yqStripEcho(yqTidy(await yqChat(writer, yqNoteScenePrompt(d, W, i, t, note), 6000, o('收线'))))));
    let n=0; out.forEach(x=>{ const k=ids.indexOf(scId(x)); if(scId(x)&&k>=0&&yqWc(x)>yqWc(parts[k])*.7){ parts[k]=x.trim()+(/\n\s*$/.test(parts[k])?'\n':''); n++; } });
    const z=parts.join('\n'); if(n&&yqWc(z)<=Math.max(yqWc(t)*1.2, yqLen(W).hi)) return z;
  }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
  return t;
}
/* 两集同时写：第 N 集初稿一出来就开写第 N+1 集初稿（拿 N 的初稿当上一集结尾），N 同时审稿、修改。v3.00 起 3 分钟以上的集也这样（下一集先排分场、开 2 路写）。设成 false（或作品 W.noPipe）就回到一集写完才写下一集 */
const YQ_PIPE=true;
const yqDraft=(d, W, i, opt)=>yqChat(writerOf(W), yqEpPrompt(d, W, i), heatOf(W)==='点到为止'?3000:4000, opt);
/* 3 分钟以上一集的初稿：排分场，再分批同时写 par 路。H.check 有给就每批写完就审（这一集自己写时）；两集同时写时预写下一集，不审，轮到那集时再整集审一次 */
async function yqDraftLong(d, W, i, H, par){
  const opt0={onRetry:H.onRetry, onFb:H.onFb, plan:planOf(W), wid:H.wid}, o=st=>({...opt0, step:st}), opt=o('写稿'), writer=writerOf(W);
  // 分场与写好的批次都存起来：中途失败，下次只补没写成的那几批
  const P=(d.part=d.part||{})[i]=(d.part[i]||{});
  if(!P.plan||!P.plan.length){ const n=yqSceneCount(W); P.plan=((await yqJSON(YQ_PLAN, yqScenePrompt(d, W, i, n), 4000, o('分场'))).scenes||[]).slice(0,n); P.parts=[]; P.fixed=0; H.save&&H.save(); }
  const plan=P.plan; if(!plan.length) throw new Error('scene plan empty');
  /* 场数不超过同时写的路数就一场一批；场多的（精品剧）两场一批。一批一个请求、扣 1 点 */
  const SIZE=plan.length<=(par||YQ_PAR)?1:2, batches=[]; for(let k=0;k<plan.length;k+=SIZE) batches.push([k, Math.min(plan.length,k+SIZE)]);
  P.parts=P.parts||[];
  const tailOf=k=>k===0?(d.eps[i-1]||'').slice(-500):`（上一场 ${i+1}-${k}：${plan[k-1].beat}）`;
  const todo=batches.map((_,b)=>b).filter(b=>!P.parts[b]); let next=0, firstErr=null;
  const worker=async()=>{ for(;;){ if(firstErr) return; const q=next++; if(q>=todo.length) return; const b=todo[q], [f,t]=batches[b];
    try{ const raw=await yqChat(writer, yqBatchPrompt(d, W, i, plan, f, t, tailOf(f)), 4000, opt);
      const [txt,fx]=H.check?await H.check(raw):[raw,0]; P.parts[b]=txt; P.fixed=(P.fixed||0)+fx; H.save&&H.save(); }
    catch(e){ firstErr=firstErr||e; } } };
  await Promise.all(Array.from({length:par||YQ_PAR},worker));
  if(firstErr) throw firstErr;
  return yqAddCards(yqRenum(P.parts.map(yqTidy).join('\n\n'), i), d, i, W);
}
async function yqWriteEpisode(d, W, i, hooks){
  const H=hooks||{}, opt0={onRetry:H.onRetry, onFb:H.onFb, plan:planOf(W), wid:H.wid}, o=st=>({...opt0, step:st}), opt=o('写稿');
  const writer=writerOf(W), mx=heatOf(W)==='点到为止'?3000:4000;
  /* 高尺度：这集没有一场写到性爱，就挑最适合的一场重写成完整的性爱戏（只换那一场，可以写长） */
  const hotFix=async t=>{ if(heatOf(W)!=='高尺度'||isFaith(W)||loveOk(t)) return t; const l=String((d.outline[i]||{}).love||'').trim();
    const note=`1. 本集最适合亲密的那一场（已经有吻、贴身的那场优先）：高尺度每集都要有一场写到性爱的亲密戏，这集没有 → 只改这一场，写成完整的性爱戏${l?'（'+l+'）':''}：双方自愿、主动回应，照尺度直接写身体、动作、感官与高潮；这一场篇幅可以加长到原本的两倍`;
    try{ const parts=sxScenes(t), ids=parts.map(scId);
      const x=sxScenes(yqClean(yqStripEcho(yqTidy(await yqChat(writer, yqNoteScenePrompt(d, W, i, t, note), 6000, o('亲密戏')))))).find(y=>scId(y)&&loveOk(y)), k=x?ids.indexOf(scId(x)):-1;
      if(k>=0&&x.trim().length>=parts[k].trim().length*.6){ parts[k]=x.trim()+(/\n\s*$/.test(parts[k])?'\n':''); return parts.join('\n'); } }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
    return t; };
  /* 亲密戏占比不到目标七成：把已有的亲密场扩写到目标字数（不加新场、不改剧情），只做一次 */
  const loveFill=async t=>{ const tg=yqLoveTarget(W); if(!tg) return t; const all=yqWc(t), lw=yqLoveWc(t); if(!all||lw/all>=tg*.7) return t;
    const parts=sxScenes(t), ids=parts.map(scId), hot=parts.map((x,k)=>scId(x)&&yqIsLove(x)?k:-1).filter(k=>k>=0); if(!hot.length) return t;
    const need=Math.round((tg*all-lw)/(1-tg)), add=Math.round(need/hot.length);
    const note=`1. 这集亲密戏只占 ${Math.round(lw/all*100)}%，作者要约 ${Math.round(tg*100)}%。把这几场亲密戏扩写：${hot.map(k=>ids[k]).join('、')}，每场多写约 ${add} 字——照尺度写更多身体、动作、感官、声音与双方的回应和对白，节奏有起伏；不加新场、不改剧情走向，场头不变；说轻点或慢点时要回应`;
    try{ const out=sxScenes(yqClean(yqStripEcho(yqTidy(await yqChat(writer, yqNoteScenePrompt(d, W, i, t, note), Math.min(12000, 4000+need*2), o('亲密戏'))))));
      let n=0; out.forEach(x=>{ const k=ids.indexOf(scId(x)); if(k>=0&&hot.includes(k)&&yqWc(x)>yqWc(parts[k])&&yqIsLove(x)){ parts[k]=x.trim()+(/\n\s*$/.test(parts[k])?'\n':''); n++; } });
      if(n) return parts.join('\n'); }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
    return t; };
  let mustOk=null;
  const check=async txt=>{ if(H.logReady) await H.logReady; const risk=yqRisk(txt).concat(yqSoft(txt)); if(depthOf(W)!=='重度' && !risk.length) return [txt,0];
    try{ let iss=risk;
      if(depthOf(W)==='重度'){ const chk=(await yqJSON(YQ_PLAN, yqCheckPrompt(d, W, i, txt), 3000, o('审稿'))); iss=iss.concat(yqLieFilter(chk.issues));
        if(Array.isArray(chk.mustMiss)) mustOk=!chk.mustMiss.filter(x=>String(x||'').trim()).length; }
      if(iss.length){ const [fx,n]=await yqPatch(d, W, i, txt, iss, YQ_FAST_FIX&&!W.slowFix&&writer===YQ_SELF?YQ_BACKUP:writer, o('修改')); if(n) return [fx, iss.length]; } }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
    return [txt,0]; };
  if((wzMins(W)||1)<3){
    const t=H.draftP?await H.draftP.catch(e=>{ if(/登录|积分|停止写作/.test(e.message)) throw e; return yqDraft(d, W, i, opt); }):await yqDraft(d, W, i, opt);
    if(H.onDraft) H.onDraft(t);
    const [x,n]=await check(yqRenum(yqTidy(t), i)); const y=yqAddCards(yqTidy(x), d, i, W);
    return [await yqCloseLoose(d, W, i, await yqTrim(d, W, i, await loveFill(await hotFix(mustOk===true?y:await yqMustFix(d, W, i, y, writer, o('作者要求')))), yqTrimModel(W, writer), o('精简')), writer, o), n]; }
  // 初稿：两集同时写时，上一集写好初稿就先开写这一集（H.draftP），这里只补审；没有就现在写（每批写完就审）
  let text=H.draftP?await H.draftP.catch(e=>{ if(/登录|积分|停止写作/.test(e.message)) throw e; return null; }):null, pre=0;
  /* 预写好的初稿：先放下一集开写，再审（审稿要等上一集的场记本，12-15 实测这样每集多等 30～90 秒） */
  /* 12-19：没有预写稿的集（第 1 集、最后一集）以前只逐批审，批与批之间的矛盾（同一份协议签两次、场号重复）没人看；改成写完整集审一次。精品剧场次多，仍逐批审 */
  if(!text&&!W.premium) text=await yqDraftLong(d, W, i, H, YQ_PAR);
  if(text){ if(H.onDraft) H.onDraft(text); const [x,n]=await check(text); text=yqAddCards(yqTidy(x), d, i, W); pre=n; }
  else { text=await yqDraftLong(d, W, i, {...H, check}, YQ_PAR); if(H.onDraft) H.onDraft(text); }
  const P=(d.part||{})[i]||{};
  text=await yqTrim(d, W, i, await loveFill(await hotFix(await yqMustFix(d, W, i, text, writer, o('作者要求')))), yqTrimModel(W, writer), o('精简'));
  text=await yqCloseLoose(d, W, i, text, writer, o);
  if(i===0){ const ages=d.cast.filter(c=>/\d/.test(c.bio||'')).map(c=>`${c.name} ${(c.bio.match(/(\d+)\s*岁/)||[])[1]||''} 岁`).join('；');
    text=`【角色年龄】所有角色均已年满 18 岁${ages?'。'+ages:''}。所有亲密关系皆为双方自愿。\n\n`+text; }
  const fixed=(P.fixed||0)+pre; if(d.part) delete d.part[i];
  return [text, fixed];
}
/* 作者对这一集的要求，写完再对一次：没做到的补进去、跟作者相抵触的改掉（模型逐场写时常漏掉格式类要求，如互动节点） */
const YQ_NODE='互动节点照这个格式写成一段：\n△ 互动节点：观众要选的问题\nA. 选项——后果\nB. 选项——后果';
async function yqMustFix(d, W, i, text, writer, opt){
  const m=String((d.outline[i]||{}).must||'').trim(); if(!m) return text;
  try{ const t2=yqTidy(await yqChat(writer, `下面是《${d.title}》第 ${i+1} 集剧本。这一集必须做到作者的要求：${m}
逐条对照：没做到的补进最合适的那一场。再对照下面【作者的要求】的每一条（不只这一集的），剧情里有抵触的地方改掉，例如钱是谁借的、用谁的名义、事情的性质。${/互动节点/.test(m)?YQ_NODE:''}
其他地方一字不动，格式照原样，只输出完整剧本。
${yqAuthor(W)}
剧本：
${text}

${yqRules(W)}
${yqHeat(W)}`, 6000, opt));
    if(t2.length>text.length*.7 && yqHeads(t2)>=yqHeads(text)-1) return yqAddCards(t2, d, i, W);
  }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
  return text;
}
/* 超过上限就再精简一次：模型写的时候守不住字数，删减比控制生成可靠 */
const yqHeads=t=>(t.match(/^\d+-\d+\s/gm)||[]).length;
/* 字数以剧情为主：超过上限三成才精简一次；给「要删掉约多少字」与行数上限（第二轮实测几乎删不动） */
async function yqTrim(d, W, i, text, writer, opt){
  const L=yqLen(W), talk=Math.max(6,Math.round(L.max*.5/15)), act=Math.max(4,Math.round(L.max*.28/15));
  /* 有亲密戏占比目标时只量、只删亲密戏以外的场：亲密戏的字数是作者要的 */
  const tg=yqLoveTarget(W), rest=t=>yqWc(t)-(tg?yqLoveWc(t):0), cap=Math.round(L.max*(1-tg)), aim=Math.round(L.chars*(1-tg));
  /* 亲密戏也设上限：照目标占比的 1.3 倍（12-15 实测：不删亲密戏后，5 分钟一集写到 3900 字，是目标的两倍） */
  const loveCap=tg?Math.round(L.max*tg*1.3):0, loveLong=t=>tg&&yqLoveWc(t)>loveCap*1.15;
  /* 12-18：也按语速估秒数；估出来超过目标三成也要删。删一轮还超过五成（字数或秒数）就再删一轮（实测有集 +87% 只删一轮没删到） */
  const want=Math.round((wzMins(W)||1)*60), secOver=(t,f)=>yqEstSec(t).sec>want*f, over=(t,f)=>rest(t)>cap*f||secOver(t,f);
  for(let round=0; round<2 && (round===0?(over(text,1.3)||loveLong(text)):over(text,1.5)); round++){
    const lv=loveLong(text), lvNow=tg?yqLoveWc(text):0, es=yqEstSec(text).sec;
    /* 只因秒数超过才删时，照秒数换算要删的字数 */
    const cutBy=es>want?Math.round(yqWc(text)*(1-want/es)):0, cutRest=Math.max(rest(text)-aim, cutBy), cutAll=Math.max(yqWc(text)-L.chars, cutBy);
    try{ const t2=yqTidy(await yqChat(writer, (tg?`把下面这集剧本里亲密戏以外的场次删到合计 ${cap} 字以内${YQ_WC_NOTE}（现在 ${rest(text)} 字，要删掉约 ${cutRest} 字；照语速估这集约 ${es} 秒，目标 ${want} 秒）；${lv?`亲密戏那几场合计 ${lvNow} 字，也压到 ${loveCap} 字左右：只删重复的动作与形容，性爱的过程、双方的回应与对白、高潮保留。`:'亲密戏那几场原样保留。'}
`:`把下面这集剧本删到 ${L.max} 字以内${YQ_WC_NOTE}（现在 ${yqWc(text)} 字，要删掉约 ${cutAll} 字；照语速估这集约 ${es} 秒，目标 ${want} 秒）。
上限：全集台词最多 ${talk} 行、△ 动作最多 ${act} 行，每行 18 字内；`)+`每场的音乐提示一行、12 字内；场头与人名字卡原样保留。
怎么删：重复的来回只留最狠的一句，交代性台词删掉，动作合并成一行，形容词删掉；人名写全名，不缩成一个字；关键台词、反转、潜台词和集尾钩子保留，作者要求的情节（例如互动节点）不能删。${tg?(lv?`亲密戏只照上面压字数，不能删场、不能改淡（作者要亲密戏约占 ${Math.round(tg*100)}%）。`:`亲密戏那几场不要删（作者要亲密戏约占 ${Math.round(tg*100)}%），只删其他场。`):''}
格式照原样，只输出删好的完整剧本。
${yqAuthor(W)}
剧本：
${text}

${yqRules(W)}
${yqHeat(W)}`, 6000, opt));
      if(yqWc(t2)<yqWc(text) && (rest(t2)>aim*.6 || (lv&&rest(text)<=cap*1.3&&rest(t2)>=rest(text)*.85)) && yqHeads(t2)>=yqHeads(text)-1 && (!tg||yqLoveWc(t2)>=(lv?Math.min(lvNow*.85,loveCap*.75):lvNow*.85))) text=yqAddCards(t2, d, i, W); else break;
    }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; break; }
  }
  return text;
}
function yqCheckPrompt(d, W, i, txt){
  return `你是短剧审稿。检查下面这一集剧本，只找真正要改的问题，最多 6 条，每条一句。${YQ_LIE}${YQ_SLIP}${YQ_LEAN}
检查项：1 硬红线（血亲之间的感情或亲密、未成年或校园指涉、人与动物或兽形生物的性与亲密、国家领导人或真实政治人物、侵权（知名作品的角色、情节、台词、歌词，真实品牌或真人）${heatOf(W)==='点到为止'?'、继亲姻亲之间的感情或亲密':''}）；2 和策划卡或前文矛盾（人名、身份、金额、物证、谁知道什么），以及称谓与人称错（说话人用别人对自己的称呼自称、同一个称呼指两个人、辈分称呼错）；3 可拍性（否定式动作、凭空接物、未提先知、同空间硬拆两场、拍不出的神态括号）；4 常识降智桥段；5 本集要写的事没写到；6 连戏：同一件事在两场各演一次（例如签两次字、同一晚的亲密戏写两遍）、把上一集结尾重演一遍、期限或日期前后不同、脱掉的衣物又写成穿着、手上的东西或食物变了、人在这个房间却用到别处的东西；7 主客写反：「替我／替你」「我方／对方」说反、亲属说成另一个人的、一个人的疤痕或外貌写到另一个人身上、亲密戏里进入与被进入的一方前后颠倒。
策划卡：
${cardText(d.card)}
本集要写：${d.outline[i].event}${yqMust(d,i)}${yqSrc(d,W,i,1)}
上一集结尾：${(d.eps[i-1]||'').slice(-800)}
${yqAuthor(W)?'另查：作者的要求逐条对照，跟本集有关的（例如互动节点、亲密戏安排、字数场数）没做到就列为问题。\n'+yqAuthor(W):''}

剧本：
${txt}

只输出 JSON：{"issues":[{"where":"场几",${YQ_ISS_LINE}"problem":"问题","fix":"改法","slip":false}]${String((d.outline[i]||{}).must||'').trim()?',"mustMiss":["本集必须做到、但剧本里没做到的要求，逐条照抄；都做到就空数组"]':''}}，没有问题就输出 {"issues":[]${String((d.outline[i]||{}).must||'').trim()?',"mustMiss":[]':''}}。`;
}
/* 局部修：模型只交「原行 → 改后」，逐条替换（原行要在剧本里刚好出现一次）；一条都没换成，退回只改出问题的那几场；都不行就留原稿 */
function yqPatchPrompt(d, W, i, txt, issues){
  return `按审稿意见修《${d.title}》第 ${i+1} 集剧本：只改出问题的那一两行（台词或动作），其他一字不动。
意见如果只是人物对别人说的话跟事实不符（撒谎、隐瞒、试探），那是戏，跳过不改；标了【写错】的是笔误，一定要改。
每处修改给「原行」与「改后」：原行从剧本里一字不差整行复制；改后是替换它的内容，跟原行差不多长，要删就写空字串；能改字就不加行，改完全集不能比原本长。不要改场头。
审稿意见：
${issues.map((x,k)=>`${k+1}. ${x.slip===true||x.slip==='true'?'【写错】':''}${x.where||''}：${x.problem||''} → ${x.fix||''}`).join('\n')}
${yqMust(d,i)}${yqSrc(d,W,i,1)}
剧本：
${txt}

${yqRules(W)}
${yqHeat(W)}
只输出 JSON：{"edits":[{"old":"原行","new":"改后"}]}`;
}
function yqApplyEdits(txt, edits, cap){
  let t=String(txt), n=0; const top=cap||Infinity;
  for(const e of Array.isArray(edits)?edits:[]){ const o=String((e&&e.old)||'').trim(); if(o.length<4||/^\d+-\d+\s/.test(o)) continue;
    const k=t.indexOf(o); if(k<0||t.indexOf(o,k+1)>=0) continue;
    const nw=String((e&&e.new)??'').trim(); if(t.length-o.length+nw.length>top && nw.length>o.length) continue;
    t=t.slice(0,k)+nw+t.slice(k+o.length); n++; }
  return [t.replace(/\n{3,}/g,'\n\n'), n];
}
async function yqPatch(d, W, i, txt, issues, writer, opt){
  const clean=t=>yqClean(yqStripEcho(yqTidy(t)));
  const cap=Math.round(txt.length+Math.max(30, txt.length*.05));
  try{ const [t,n]=yqApplyEdits(txt, (await yqJSON(writer, yqPatchPrompt(d, W, i, txt, issues), 3000, opt)).edits, cap);
    if(n) return [clean(t), n]; }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
  const parts=sxScenes(txt), ids=parts.map(scId); if(ids.filter(Boolean).length<1) return [txt,0];
  try{ const note=issues.map((x,k)=>`${k+1}. ${x.where||''}：${x.problem||''} → ${x.fix||''}`).join('\n');
    const got=sxScenes(clean(await yqChat(writer, yqNoteScenePrompt(d, W, i, txt, note), heatOf(W)==='点到为止'?5000:6000, opt))).filter(x=>scId(x));
    const out=parts.slice(); let n=0;
    for(const x of got){ const k=ids.indexOf(scId(x)); if(k<0||x.trim().length<out[k].trim().length*.6||x.trim().length>out[k].trim().length*1.15) continue; out[k]=x.trim()+(/\n\s*$/.test(out[k])?'\n':''); n++; }
    if(n) return [out.join('\n'), n]; }catch(e){ if(/登录|积分|停止写作/.test(e.message)) throw e; }
  return [txt,0];
}
function yqFixPrompt(d, W, i, txt, issues){
  return `按下面的审稿意见修改这一集剧本，只改有问题的地方，其他一字不动，格式照原样，只输出改好的完整剧本。
审稿意见：
${issues.map((x,k)=>`${k+1}. ${x.where||''}：${x.problem||''} → ${x.fix||''}`).join('\n')}

原剧本：
${txt}

${yqRules(W)}
${yqHeat(W)}`;
}
/* 改一场后的连戏检查：把改前改后、各集大纲、同一批人物出场的其他场（约 1.4 万字内，后面的集优先）交给审稿模型，
   只找因这次修改而对不上的场次；「跟着改」一次只改一场，逐场排队，不并发 */
const IMP={};
const epBody=t=>String(t||'').replace(/^#{1,3}\s*第\s*\d+\s*集[^\n]*\n+/,'').trim();
const scId=sc=>((sc.split('\n').find(l=>/^\d+-\d+\s/.test(l))||'').match(/^\d+-\d+/)||[''])[0];
function impIndex(d){ const m={}; (d.eps||[]).forEach((t,e)=>{ if(t) sxScenes(epBody(t)).forEach((sc,k)=>{ const id=scId(sc); if(id&&!m[id]) m[id]={e,k}; }); }); return m; }
/* 改前集的波及：比对改前改后变了的句子，取其中少见的两字词，到其他场次里找；命中两个以上才算波及。
   有改之前的稿才扫；什么都没扫到就不打模型 */
function impScan(d, I){
  if(!I.before) return null;
  const names=[...(d.cast||[]).map(c=>c.name), ...Object.values(d.alias||{}).flat()].filter(Boolean).sort((a,b)=>b.length-a.length);
  const lines=s=>new Set(String(s).split('\n').map(x=>x.trim()).filter(x=>x&&!/^\d+-\d+\s/.test(x)));
  const A=lines(I.before), B=lines(I.after), ch=[...A].filter(x=>!B.has(x)).concat([...B].filter(x=>!A.has(x)));
  if(!ch.length) return [];
  const grams=s=>{ let t=String(s); names.forEach(n=>{ t=t.split(n).join(' '); }); const g=new Set(); t.replace(/[^\u4e00-\u9fff0-9]+/g,' ').split(' ').forEach(w=>{ for(let k=0;k<w.length-1;k++) g.add(w.slice(k,k+2)); }); return g; };
  const G=grams(ch.join('\n')), all=[];
  (d.eps||[]).forEach((t,e)=>{ if(t) sxScenes(epBody(t)).forEach((sc,k)=>{ if(scId(sc)&&!(e===I.e&&k===I.k)) all.push({e,k,sc,g:grams(sc)}); }); });
  const df={}; all.forEach(x=>G.forEach(b=>{ if(x.g.has(b)) df[b]=(df[b]||0)+1; }));
  const key=[...G].filter(b=>df[b]&&df[b]<=Math.max(2,all.length*.3));
  return all.map(x=>({e:x.e, k:x.k, sc:x.sc, n:key.filter(b=>x.g.has(b)).length})).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n).slice(0,8);
}
function impPrompt(d, W, I, pre){
  const names=[...(d.cast||[]).map(c=>c.name), ...Object.values(d.alias||{}).flat()].filter(n=>((I.before||'')+I.after).includes(n));
  const pool=[]; (d.eps||[]).forEach((t,e)=>{ if(t) sxScenes(epBody(t)).forEach((sc,k)=>{ if(e===I.e&&k===I.k) return; const hit=!names.length||names.some(n=>sc.includes(n)); if(hit) pool.push({e,k,sc}); }); });
  pool.sort((a,b)=>{ const da=a.e>I.e||(a.e===I.e&&a.k>I.k)?0:1, db=b.e>I.e||(b.e===I.e&&b.k>I.k)?0:1; return da-db || (da?(b.e-a.e||b.k-a.k):(a.e-b.e||a.k-b.k)); });
  let room=14000; const pick=(pre||pool).filter(x=>{ const n=Math.min(1500,x.sc.length); if(room<n) return false; room-=n; return true; }).sort((a,b)=>a.e-b.e||a.k-b.k);
  return `你是短剧的连戏审稿。作者刚亲手改了《${d.title||''}》的 ${I.id} 这一场（第 ${I.e+1} 集）。
`
    +(I.before?`【改之前】\n${I.before}\n\n`:'')+`【改之后（已定，以它为准）】\n${I.after}\n\n`
    +`各集大纲：\n${(d.outline||[]).map((o,i)=>`第 ${i+1} 集 ${o.title}：${o.event||''}`).join('\n')}\n\n`
    +`其他相关场次：\n${pick.map(x=>x.sc.slice(0,1500)).join('\n\n')}\n\n`
    +`找出因为这次修改而前后对不上的场次：人物已经知道的事、关系、称呼、时间、地点、物件、已经发生过的事件。只列这次修改才造成的矛盾，改之前就有的问题不要列；${YQ_LIE}没有就给空的 issues。同一场的问题合成一条。不要列 ${I.id} 本身，不要提文笔或节奏建议。\n`
    +`只输出 JSON：{"issues":[{"scene":"场次号，例如 3-2","problem":"哪里对不上，一句","fix":"怎么改，一句"}]}，最多 5 条。`;
}
function impFixPrompt(d, W, I, x, sc){
  return `改写《${d.title||''}》的 ${x.scene} 这一场，让它和前面的修改连得上。\n`
    +`作者改过的 ${I.id}（已定，以它为准）：\n${I.after}\n\n`
    +`这场的问题：${x.problem}\n改法：${x.fix}\n\n原本这场：\n${sc}\n\n`
    +`只改需要改的地方，其余照原样；场头那一行不变，格式与原稿一样（不加 # 号或空行），长度相近。只输出改好的这一场。\n\n${yqRules(W)}\n${yqHeat(W)}`;
}
/* 改时代或题材：先改大纲与人物（事件骨架、钩子、亲密戏所在集不变），作者确认后另存新作品，
   逐集拿旧剧本照新设定改写（场次数与顺序不变），比从零写更贴原作。旧剧本暂存在 d.remake.src，写完就删 */
const RM={};
function rmPlanPrompt(d, W, change, keep){
  return `你是短剧总编剧。把《${d.title||''}》搬到新的设定，先改大纲与人物。\n改法：${change}\n`
    +`${keep?'人名保留不变；只有新设定里明显不合（例如改成外国背景）才换。':'人名换成合乎新设定的名字。'}\n\n`
    +`原人物：\n${(d.cast||[]).map(c=>`${c.name}（${c.role}）${c.bio||''}`).join('\n')}\n`
    +((d.rels||[]).length?`原关系：${d.rels.map(r=>`${r.a}—${r.b}：${r.t}${r.foe?'（敌对）':''}`).join('；')}\n`:'')
    +`原各集大纲：\n${(d.outline||[]).map((o,i)=>`第 ${i+1} 集 ${o.title}：${o.event||''}｜钩子：${o.hook||''}`).join('\n')}\n\n`
    +`要求：集数不变（正好 ${(d.outline||[]).length} 集）；每集事件的骨架、冲突、钩子，亲密戏在哪几集，都和原作一样，只把时代、身份、场景、物件、称谓换成新设定；人物的身份与人设照新设定改写；全员 20 岁以上。\n`
    +`${yqRules(W)}\n${yqHeat(W)}\n\n`
    +`只输出一个 JSON，不要任何说明：\n{"title":"新剧名（8 字内）","logline":"一句话梗概","cast":[{"from":"原名","name":"新名","role":"女主/男主/反派/绿茶/配角","age":25,"bio":"一句话人设"}],"rels":[{"a":"人名","b":"人名","t":"真实关系，四字内","foe":false}],"episodes":[{"title":"集名（6 字内）","event":"本集发生什么，两三句","hook":"集尾钩子，一句"}]}`;
}
async function yqRemakeEpisode(d, W, i, opt){
  const R=d.remake, src=epBody(R.src[i]), writer=writerOf(W), mx=heatOf(W)==='点到为止'?5000:6000;
  const note=`把这一集搬到新的设定：${R.change}\n人物对照：${R.map||'人名不变'}\n时代、身份、地点、物件、称谓与用词全部换成新设定；事件骨架、场次数与顺序、钩子、亲密戏的位置与尺度不变；人名一律用新名字。原设定才有的东西（例如手机、大屏、U盘、汽车，或反过来的古物）一样都不能留，换成新设定里有的；每场的「音乐提示」行保留，照新设定改写。`;
  let x=yqStripEcho(yqTidy(await yqChat(writer, yqNotePrompt(d, W, i, src, note), mx, opt)));
  if(x.length<src.length*.5){ const e=new Error('改写不完整'); e.retry=true; throw e; }
  const risk=yqRisk(x); if(risk.length){ const [fx,n]=await yqPatch(d, W, i, x, risk, writer, opt); if(n) x=fx; }
  return [yqAddCards(x, d, i, W), risk.length?1:0];
}
function yqNotePrompt(d, W, i, txt, note){
  const {max}=yqLen(W);
  return `按修改意见改写《${d.title}》第 ${i+1} 集剧本。意见没提到的地方尽量保留原样；格式与原稿一模一样（场头「集-场 时段／地点（内外）／人物」，不加 # 号或空行）；改完全集不超过 ${Math.max(max, yqWc(txt))} 字${YQ_WC_NOTE}，加了内容就在别处精简。只输出改好的完整剧本。
修改意见：
${note}

本集要写：${d.outline[i].event}${yqMust(d,i)}${yqSrc(d,W,i)}
${d.card?`策划卡：\n${cardText(d.card)}\n`:''}${yqAuthor(W)}
原剧本：
${txt}

${yqRules(W)}
${yqHeat(W)}`;
}
function yqNoteScenePrompt(d, W, i, body, note){
  return `按修改意见改《${d.title}》第 ${i+1} 集剧本。
做法：先判断意见涉及哪几场，只输出这几场改好的完整内容；没涉及的场次不要输出。每场从场头那一行开始，场号跟原本一样（例如 ${i+1}-2），格式跟原稿一样（不加 # 号，场与场之间空一行）。
要求：只改意见提到的地方，其余台词与动作原样保留，不要删台词；改过的场篇幅跟原本相近；修改意见是给你看的，不要抄进剧本，也不要加「剧本：」「修改：」这类标注。
修改意见：
${note}

本集要写：${d.outline[i].event}${yqMust(d,i)}${yqSrc(d,W,i)}
${d.card?`策划卡：\n${cardText(d.card)}\n`:''}${yqAuthor(W)}
原剧本：
${body}

${yqRules(W)}
${yqHeat(W)}`;
}
/* 回传 [改好的整集, 改了几场]；没改到任何一场就当失败 */
async function yqNoteRewrite(d, W, i, old, note, writer){
  const mx=heatOf(W)==='点到为止'?5000:6000, pre=(String(old).match(/^(#{1,3}\s*第\s*\d+\s*集[^\n]*\n+)?(【角色年龄】[^\n]*\n+)?/)||[''])[0], body=old.slice(pre.length);
  const parts=sxScenes(body), ids=parts.map(scId);
  const echo=note.split('\n').map(x=>x.replace(/^\s*\d+[.、]\s*/,'').trim()).filter(x=>x.length>=8);
  const unEcho=t=>t.split('\n').filter(l=>!echo.some(e=>l.includes(e))).join('\n');
  if(ids.filter(Boolean).length<2){
    const fx=await yqChat(writer, yqNotePrompt(d, W, i, old, note), mx);
    if(!fx||fx.length<old.length*.7) throw new Error('改写不完整');
    return [yqAddCards(unEcho(yqClean(yqStripEcho(yqTidy(fx)))), d, i, W), 0]; }
  const got=sxScenes(yqClean(yqStripEcho(yqTidy(await yqChat(writer, yqNoteScenePrompt(d, W, i, body, note), mx))))).filter(x=>scId(x));
  const out=parts.slice(); let n=0;
  for(const x of got){ const k=ids.indexOf(scId(x)); if(k<0) continue; const y=unEcho(x).trim();
    if(y.length<out[k].trim().length*.5) continue; out[k]=y+(/\n\s*$/.test(out[k])?'\n':''); n++; }
  if(!n) throw new Error('改写不完整');
  return [pre+yqAddCards(out.join('\n'), d, i, W), n];
}
const REDO_BUSY=new Set(), REDO_Q={}, REDO_N={};
const jsonFix=x=>{ let y=x, z; do{ z=y; y=y.replace(/(:\s*"(?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"(?=\s*[,}])/g,'$1；$2"'); }while(y!==z); return y; };
/* 字串里没跳脱的引号与换行（12-19 实测：审稿意见照抄台词「"林砚。"」，整份作废，那一集等于没审）：
   引号后面接的不是 , } ] : 就当成内文，补上跳脱 */
const jsonEsc=x=>{ let o='', on=false; for(let i=0;i<x.length;i++){ const c=x[i];
    if(!on){ o+=c; if(c==='"') on=true; continue; }
    if(c==='\\'){ o+=c+(x[++i]||''); continue; }
    if(c==='\n'){ o+='\\n'; continue; } if(c==='\r') continue;
    if(c==='"'){ if(/^\s*(:|[}\]]|$|,\s*(["{\[\d-]|true|false|null))/.test(x.slice(i+1,i+60))){ o+=c; on=false; } else o+='\\"'; continue; }
    o+=c; } return o; };
/* 最外层写成清单 [{…}] 的，当成 issues／edits */
const parseJSON=t=>{ const s=String(t), a0=s.indexOf('{'), l0=s.indexOf('['), arr=l0>=0&&l0<a0&&!s.slice(l0+1,a0).trim(), a=arr?l0:a0, b=s.lastIndexOf(arr?']':'}'), x=s.slice(a,b+1);
  const ok=v=>arr?{issues:v,edits:v}:v; let err;
  for(const f of [y=>y, jsonFix, jsonEsc, y=>jsonFix(jsonEsc(y))]){ try{ return ok(JSON.parse(f(x))); }catch(e){ err=err||e; } } throw err; };
/* 要 JSON 的步骤：模型偶尔回坏掉的 JSON（例如字里的引号没跳脱），修不好就再问，最多 3 次 */
async function yqJSON(model, content, max_tokens, opts){
  if(model===YQ_PLAN&&opts&&opts.plan) model=opts.plan;
  for(let k=0;;k++){ const m=k&&isGP(model)?YQ_SELF:model; if(k&&m!==model&&opts&&opts.onFb) opts.onFb();
    const t=await yqChat(m, content, max_tokens, opts); try{ return parseJSON(t); }catch(e){ if(k>=2) throw Object.assign(new Error('模型回的格式不对（试了 3 次）'),{cause:e}); } }
}
const yqRun={};
function yqRefresh(wid){ TJ_HOST.refresh(wid); }
const yqAuto={};
async function yqDrive(wid){
  if(yqRun[wid]) return; yqRun[wid]=1;
  const cur=()=>TJ_HOST.getWork(wid);
  try{
    let w=cur(); if(!w||!w.gen) return; if(!w.gen.t0) TJ_HOST.save(wid,{t0:Date.now()});
    /* 开写前先挡：没登录、用了没权限的模型，一开始就说清楚，不要写到一半才报错（12-16 测试报告） */
    const pf=TJ_HOST.preflight&&TJ_HOST.preflight(w); if(pf){ TJ_HOST.save(wid,{status:'error', err:pf, note:null}); yqRefresh(wid); return; }
    if(!(await TJ_HOST.hasPoints())){ TJ_HOST.save(wid,{status:'error', err:'积分不足', note:null}); yqRefresh(wid); return; }
    if(!w.gen.data){
      const W=Object.assign({},WZ_DEF,w.W), n=Math.max(2,Math.min(W.premium?TJ_CAP.premEps:TJ_CAP.eps,+wzEps(W)||10));
      const K=w.gen.keep||null; let card=w.gen.card||(K&&K.card)||null;
      const opt={wid, plan:planOf(W), onFb:()=>{ const x=(TJ_HOST.getWork(wid)||{}).gen; TJ_HOST.save(wid,{fb:((x&&x.fb)||0)+1}); }, onRetry:(k,sec,why)=>TJ_HOST.save(wid,{note:k?`${yqWhy(why)}，${sec} 秒后第 ${k} 次重试…`:null})};
      let N=null;
      if(isNovel(W)){ N=w.gen.novel;
        if(hasRef(W) && (!N||!N.segs||(N.done||0)<novelBatches(N.segs,isLong(W)).length) && await TJ_HOST.novelText(W.novelRef.id)==null)
          throw new Error('这部小说的全文存在另一台电脑（或浏览器资料被清掉），请回原来的电脑继续，或重新汇入小说');
        if(!N||!N.segs){ N={segs:novelSegs(novelSrc(W), nvSegSize(W)), people:[], done:0, paste:W.mode==='paste'}; TJ_HOST.save(wid,{novel:N}); }
        const B=novelBatches(N.segs, isLong(W));
        for(let b=N.done||0;b<B.length;b++){
          TJ_HOST.save(wid,{note:`读${W.mode==='paste'?'剧本':'小说'}：第 ${b+1}/${B.length} 批（共 ${N.segs.length} 段）`}); yqRefresh(wid);
          const ask=()=>yqChat(YQ_PLAN, novelSumPrompt(W,N,B[b]), Math.min(8000,B[b].length*160+1200), opt);
          const j=novelSumParse(await ask())||novelSumParse(await ask());
          if(!j) throw new Error(`读小说第 ${b+1} 批：模型回的格式不对（重问一次也一样）`);
          (j.segs||[]).forEach(x=>{ const k=Math.round(+x.n)-1; if(B[b].includes(k)) N.segs[k].sum=String(x.sum||'').trim(); });
          (j.people||[]).forEach(p=>{ if(p&&p.name) N.people.push({name:String(p.name).trim(), role:String(p.role||''), brief:String(p.brief||'')}); });
          N.done=b+1; TJ_HOST.save(wid,{novel:N, note:null});
        }
        if(isLong(W)){ let SS=w.gen.seasons;
          if(!SS){ TJ_HOST.save(wid,{note:'读完了，正在排全剧季纲…'}); yqRefresh(wid);
            SS=novelFixSeasons((await yqJSON(YQ_PLAN, novelSeasonPrompt(W,N), 6000, opt)).seasons, N.segs.length); TJ_HOST.save(wid,{seasons:SS, note:null}); }
          const k=Math.max(0,Math.min(SS.length-1, +W.season||0));
          N={...N, range:SS[k].src.slice(), season:{k, S:SS.length, list:SS}, prev:w.gen.prevCast||[]}; }
        yqRefresh(wid); }
      if((depthOf(W)==='重度'||N) && !card){ card=(await yqJSON(YQ_PLAN, yqCardPrompt(W,n,N), 6000, opt)); (card.cast||[]).forEach(c=>{ if(c&&c.age) c.age=yqAdultAge(c.age); }); TJ_HOST.save(wid,{card}); yqRefresh(wid); }
      const pl=(await yqJSON(YQ_PLAN, yqPlanPrompt(W,n,card,K,N), Math.max(8000, n*300+2000), opt));
      const outline=(pl.episodes||[]).slice(0,n).map((e,i)=>({title:e.title||`第${i+1}集`, event:e.event||'', hook:e.hook||'', must:e.must||'', love:String(e.love||'').trim(), src:e.src, body:[e.event, e.hook?`钩子：${e.hook}`:''].filter(Boolean).join('\n\n')}));
      if(!outline.length) throw new Error('outline empty');
      if(N){ const [a,b]=N.range||[0,N.segs.length-1]; outline.forEach(o=>{ if(Array.isArray(o.src)) o.src=o.src.map(x=>+x-a); });
        novelFixSrc(outline, b-a+1); outline.forEach(o=>{ o.src=o.src.map(x=>x+a); }); } else outline.forEach(o=>delete o.src);
      /* 亲密戏排进大纲：正常、高尺度第一场不晚于第 2 集；高尺度每集都有。作者自己写了亲密戏安排就不补 */
      if(heatOf(W)!=='点到为止' && !isFaith(W) && !/亲密|床戏|激情/.test(W.core||'')){
        if(heatOf(W)==='高尺度') outline.forEach(o=>{ if(!o.love) o.love='安排一场亲密戏，照尺度写到位'; else if(!LOVE_PLAN.test(o.love)) o.love+='（这场照尺度写到性爱，不能只停在暧昧、接吻或脱衣）'; });
        else if(!outline.slice(0,2).some(o=>o.love)) outline[Math.min(1,outline.length-1)].love='安排一场亲密戏，照尺度写到位'; }
      const castSrc=card&&(card.cast||[]).length?card.cast.map(c=>({...c, bio:[c.want&&`想要${c.want}`, c.flaw&&`弱点：${c.flaw}`, c.voice&&`说话：${c.voice}`].filter(Boolean).join('；')})):(pl.cast||[]);
      const data={title:((card&&card.title)||pl.title||'').trim(), logline:(card&&card.logline)||pl.logline||'', outline, eps:[], card, fixed:[], ...(N?{novel:{segs:N.segs.map(g=>({a:g.a,b:g.b,sum:g.sum||''}))}}:{}), ...(N&&N.season?{season:{k:N.season.k, S:N.season.S, title:N.season.list[N.season.k].title}}:{}),
        rels:(Array.isArray(pl.rels)?pl.rels:[]).filter(r=>r&&r.a&&r.b).map(r=>({a:String(r.a).trim(), b:String(r.b).trim(), t:String(r.t||'').slice(0,8), foe:!!r.foe})),
        cast:castSrc.filter(c=>c&&c.name).map(c=>({name:String(c.name).trim(), role:String(c.role||'配角'), bio:`${c.age?yqAdultAge(c.age)+' 岁，':''}${c.bio||''}`, look:c.look||''}))};
      if(K){ if(K.title) data.title=K.title; data.cast=K.cast; if((K.rels||[]).length) data.rels=K.rels; }
      TJ_HOST.save(wid,{status:'writing', data, keep:null, planAt:Date.now()}); yqRefresh(wid);
    }
    let logP=null, nextDraft=null, resumed=true;
    for(;;){
      w=cur(); if(!w||!w.gen||w.gen.status!=='writing'||!w.gen.data) break;
      const d=w.gen.data, i=d.outline.findIndex((_,k)=>!d.eps[k]);
      if(i<0){ if(d.remake&&d.remake.src){ delete d.remake.src; TJ_HOST.save(wid,{data:d}); } TJ_HOST.save(wid,{status:'done', t1:Date.now()}); yqRefresh(wid);
        /* 最后一集的场记本：标完成后才存，不让用户多等 */
        if(logP) logP.then(r=>{ const x=cur(), dd=x&&x.gen&&x.gen.data; if(!r||!dd||(dd.logs||[])[r.i]) return; (dd.logs=dd.logs||[])[r.i]=r.L; TJ_HOST.save(wid,{data:dd}); });
        logP=null; break; }
      /* 重新整理后接着写：写明保留了几集、这一集从头写（12-11 测试反馈：只看到计时归零） */
      if(resumed&&i>0&&!w.gen.note){ TJ_HOST.save(wid,{note:`已保留前 ${i} 集，第 ${i+1} 集重新开始写`}); yqRefresh(wid); } resumed=false;
      const Wx=Object.assign({},WZ_DEF,w.W);
      const draftP=nextDraft&&nextDraft.i===i?nextDraft.p:null; nextDraft=null;
      /* 每集开始时间（12-18）：两集同时写时，后一集的用时以前用上一集完成时间算，只剩几秒；预写那集在开始预写时就记 */
      const markStart=j=>{ const es={...(((cur()||{}).gen||{}).epS||{})}; if(es[j]==null){ es[j]=Date.now(); TJ_HOST.save(wid,{epS:es}); } };
      markStart(i);
      const remake=!!(d.remake&&d.remake.src&&d.remake.src[i]);
      const onFb=()=>{ const x=(TJ_HOST.getWork(wid)||{}).gen; TJ_HOST.save(wid,{fb:((x&&x.fb)||0)+1}); };
      const onRetry=(n,sec,why)=>{ TJ_HOST.save(wid,{note:n?`${yqWhy(why)}，${sec} 秒后第 ${n} 次重试…`:null}); yqRefresh(wid); };
      const onDraft=YQ_PIPE&&!Wx.noPipe&&!remake?t=>{ const j=i+1; /* 有场记本的剧（6 集以上），最后一集不预写：要等前一集「还没收的线」出来才动笔 */ if(j===d.outline.length-1&&d.outline.length>=YQ_LOG_MIN) return; if(j>=d.outline.length||d.eps[j]||(d.remake&&d.remake.src&&d.remake.src[j])) return;
        const d2={...d, eps:d.eps.slice(), part:{...(d.part||{})}}; d2.eps[i]=yqTidy(t); delete d2.part[i];
        /* 3 分钟以上一集也两集同时写（12-15 银叶：每个任务约 3 路）：预写下一集只开 YQ_PAR_NEXT 路，加上这一集的审改、场记本，同时最多约 4 路 */
        markStart(j); nextDraft={i:j, p:(wzMins(Wx)||1)<3?yqDraft(d2, Wx, j, {wid, plan:planOf(Wx), onFb, onRetry, step:'写稿'}):yqDraftLong(d2, Wx, j, {wid, onFb, onRetry, save:()=>{ /* 只把预写的分场与批次存回最新的存档，不拿这份旧的 d 盖掉别的进度 */ const x=cur(), dd=x&&x.gen&&x.gen.data; if(!dd||dd.eps[j]) return; (dd.part=dd.part||{})[j]=d2.part[j]; TJ_HOST.save(wid,{data:dd}); }}, YQ_PAR_NEXT)}; nextDraft.p.catch(()=>{}); }:null;
      /* 重新整理页面后接着写：上一集的场记本若没存到，跟这一集同时补算 */
      if(!logP && i>0 && d.eps[i-1] && !(d.logs||[])[i-1]) logP=yqLogCompute(d, i-1, {wid, plan:planOf(Wx), step:'场记本'});
      /* 上一集的场记本还在算：先开写这一集，审稿前再等它（写稿先用前一版场记本） */
      const logReady=logP?logP.then(r=>{ if(r&&!(d.logs||[])[r.i]) (d.logs=d.logs||[])[r.i]=r.L; }):null; logP=null;
      if(logReady&&i===d.outline.length-1&&!draftP&&!remake) await logReady;
      const [txt, fixedN]=await (remake?yqRemakeEpisode:yqWriteEpisode)(d, Wx, i, {
        wid, logReady, draftP, onDraft, save:()=>TJ_HOST.save(wid,{data:d}), onFb, onRetry });
      /* 去重把整集删光时保留原文，否则这集一直是空的、会无限重写扣点 */
      { const c=yqBrandSwap(yqClean(txt)), dd=yqDedupe(c, d.eps[i-1]); d.eps[i]=remake?(dd.trim()?dd:c):yqRenum(dd.trim()?dd:c, i); } (d.fixed=d.fixed||[])[i]=fixedN; (d.advice=d.advice||[])[i]=yqAdvice(d.eps[i]); yqAuto[wid]=0; TJ_HOST.save(wid,{data:d, note:null, epAt:{...((cur()||{}).gen||{}).epAt, [i]:Date.now()}}); yqRefresh(wid);
      if(i===0) TJ_HOST.firstEpisode();
      if(logReady){ await logReady; TJ_HOST.save(wid,{data:d}); }
      logP=yqLogCompute(d, i, {wid, plan:planOf(Wx), step:'场记本'});
      continue;
      const w2=cur(); if(!w2||!w2.gen||!w2.gen.data) break;
      w2.gen.data.eps[i]=txt; (w2.gen.data.fixed=w2.gen.data.fixed||[])[i]=fixedN; TJ_HOST.save(wid,{data:w2.gen.data}); yqRefresh(wid);
    }
  }catch(e){
    const n=(yqAuto[wid]||0)+1;
    if(e.retry && n<=3){ yqAuto[wid]=n; TJ_HOST.save(wid,{note:`连线中断，1 分钟后自动接着写（第 ${n} 次）…`}); yqRefresh(wid);
      setTimeout(()=>{ const w=cur(); if(w&&w.gen&&/^(outline|writing)$/.test(w.gen.status)) yqDrive(wid); }, 60000); }
    else { yqAuto[wid]=0; TJ_HOST.save(wid,{status:'error', err:String(e.message||e), note:null}); yqRefresh(wid); } }
  finally{ delete yqRun[wid]; delete yqStopped[wid]; }
}
