# 工程更新记录

记录代码、配置、部署相关的改动。提示词库本身的更新见 [CHANGELOG.md](CHANGELOG.md)（它会被打包进网站的“更新记录”页，不要把工程改动写进去）。

**约定**：每次改动都要在这里记一笔——按日期倒序，每个日期下用列表逐条写修改项，条目前标 `[新增]` / `[修改]` / `[删除]`，并写明涉及的文件或模块。

---

## 2026-12-19

- [新增] v3.06 场记本 `YQ_LOG_K` 加 `past`（关系与往事）、`nums`（数字与名称）、`looks`（外观与伤），整理统一走 `yqLogParse`；每条放宽到 50 字，回应上限 1500→4000。起因：12-16、12-17 用户回报 19 条，多为前后对不上。
- [新增] v3.06 最后一集收线 `yqOpen`／`yqClosePrompt`／`yqCloseLoose`（移植 XT 12-17）：原著模式与还有下一季的不做；有场记本的剧最后一集不预写，等前一集场记本。`YQ_STEPS` 加「收线」。
- [新增] v3.06 `YQ_WHO`（人称、主客、连戏）与 `yqNoReplay`（不重演上一集结尾）接进写稿、分批、分场提示词；审稿加第 6、7 项，上一集结尾 400→800 字，最多 5→6 条。
- [修改] v3.06 `yqWriteEpisode`：非精品剧的长集没有预写稿时（第 1、最后一集）改为写完整集审一次，原本只逐批审，批与批的矛盾没人看。
- [修改] v3.06 `yqLieFilter`：审稿标 `slip:true`（台词里的金额、期限、公司名、人称、亲属归属写错）不再当成角色撒谎丢掉，`yqPatchPrompt` 标【写错】要求一定改；角色的谎话照旧不算。
- [修复] v3.06 `parseJSON`：最外层写成 `[…]`、字串里有没跳脱的引号或换行也读得懂。真模型实测第 2 集审稿连三次格式坏掉，`check` 吞掉错误、整集等于没审；审稿上限 1500→3000。
- [新增] v3.06 `yqReplay`：同一集后一场把前一场重演（逐行比，过半）就删，接进 `yqDedupe`；`yqPinyin` 把混进中文的「dé／de」改回「的」、「她喉结」改「她喉咙」。
- [新增] v3.06 `yqRenum`（场号重排、只有字卡的场并进下一场）、`yqEpWord`（台词说出「第几集」，进 `yqSoft` 自动改）；`YQ_TROPES` 加七种套句。测试 `engine/test-v306.mjs`。
- [修改] `engine/test-v299.mjs`：「微信」自 v3.03 起算品牌，旧断言更新。
- [修改] `hot-sync.yml`：热点、词库、标签词表也代推 XT 正式站。

## 2026-12-18

- [新增] v3.05 语速表 `YQ_CPS`（激动 7／平常 5.5／低落 3，±0.5）、`yqEmo`（语气括号→档位）、`yqEstSec`（台词字数÷语速＋△ 动作每行至少 1.5 秒）、`yqSecBand`、`yqLineSec`。测试 `engine/test-cps.mjs`。
- [修改] v3.05 `yqTrim`：除了字数，估计秒数超过目标 1.3 倍也精简；删完仍超过 1.5 倍（字数或秒数）再删第二轮；提示里附估计秒数与目标。
- [修改] v3.05 分镜 `lyShotParse`＋`lyTalkSec`：台词镜秒数不低于台词字数÷该档语速上限；`lyShotPrompt` 第 4 条加语速与拆镜规则。
- [修改] v3.05 `yqFormat` 加语气词与人称、称谓规则；审稿检查项 2 加称谓与人称错。
- [新增] v3.05 `yqMovesWorn`：体位全剧三集以上就禁用，接进 `yqLoveLock`；`YQ_TROPES` 加「尖叫着高潮」。
- [修改] v3.05 每集开始时间 `gen.epS`（`yqDrive` 的 `markStart`，预写那集开始预写时就记）；`tjTiming` 用时改成完成减开始，计时表加「估计秒数」「比目标秒数」。
- [新增] v3.04 拒答侦测 `yqRefusal`／`yqNoRefuse`（`engine/writing.js`）：只看非台词、非 △、非场头、非 JSON 的行，命中「无法协助」「作为 AI」「受版权保护」等就当可重试错误；外部模型直接改问自研，自研照原重试规则；重试用完就让这集失败，不存进剧本。`yqWhy` 多「模型拒答」。测试 `engine/test-refuse.mjs`。
- [新增] v3.04 年龄下限 `yqAdultAge`：策划卡 `card.cast[].age`、大纲人物 `bio`、改编 `P.cast` 未满 20 岁一律改 20。
- [修改] v3.04 作品卡开写（`bindWcard` 的 `.wc-go`）：氛围写作开写后清掉作品卡与 `chat.pitch`；汇入小说照旧留 id 接着写。

## 2026-12-16

- [新增] v3.03 品牌名词替换库 `YQ_BRAND_MAP`（约 40 条，片语先换、单词后换；苹果、小米、快手、阿里、半岛这类易误伤的只换带上下文的写法；人名字卡不换）＋ `yqBrandSwap`，接在 `yqTidy` 与每集定稿前，不再叫模型改品牌。`YQ_BRAND` 侦测扩到国内 App／平台，修正「香车宝马」「宝马良驹」误判。起因：12-16 测试报告 2-6「微信」。— `engine/writing.js`
- [新增] v3.03 床戏套路库 `YQ_TROPES`（动作／对白／节奏 15 种）＋ `yqTropeEps`、`yqTropeLock`：全剧用到三集以上的写法禁止再用、近三集用过的要换，接进 `yqLoveLock`；「轻点」回应改成每次换一种、不必每场都有。`tjDoneCheck` 新增自动问题「床戏套路」，测试台加 `trope`、`brand` 指标。起因：12-16 同事回报《三年未署名》五场都是「慢一点→停住→额头相抵→更慢继续」。— `engine/writing.js`、`site-template.html`
- [修改] v3.02 字数区间化：`yqLen` 多回 `lo`／`hi`（目标 ±10%，作者写区间就用作者的），新增 `yqBand(W, wc)`（dev%、in ±10%、near ±5%）。写稿提示词不变（仍以八成五为初稿目标，避免变长变慢）。`tjDoneCheck` 的「字数爆量」门槛不变（1.6×），说明改写区间与偏差。测试台加 `wcIn`／`wcNear` 两项指标，作品行显示区间内比例。— `engine/writing.js`、`site-template.html`
- [新增] v3.02 每集计时：`yqDrive` 记 `gen.planAt`（大纲排好）与 `gen.epAt[i]`（每集定稿）；`yqOnce` 记排队干等 `gen.qMs`；`yqChat` 重试睡眠记 `gen.waitMs`／`waitN`。网页 `tjTiming(w)`／`tjTimingCsv`：各集大纲表加「用时」栏（手机版隐藏），导出 ZIP 加 `计时.csv`，测试台 JSON 每部加 `timing`。起因：12-16 测试报告指出平台累计（各步模型时间加总）与实际等待对不上。
- [新增] v3.02 开写前检查 `TJ_HOST.preflight`：没登录 → 「请先登录」；非积分不限帐号用 `or:` 模型 → 说明并停下（原本写到一半才收到后端 403 `testers only`）。`genFailWhy` 也把旧的 `testers only` 翻成中文；这两种不再记成「写作失败」问题。
- [修正] v3.01 作品存档满了悄悄失败：`store()` 原本吞掉 QuotaExceededError，`pl.works` 没存进本机，`cloudPush` 也没被叫到，所以云端同样没有。改成 `worksGet`／`worksSet`：存不下就整包改放 IndexedDB（库 `tianji-works`，`kv` 表 `works`），写成功后删掉 `pl.works`、设标记 `pl.worksIdb`；之后读写走内存字串 `WSTR`，300ms 合并写一次，`pagehide`／`visibilitychange` 时补写；`BroadcastChannel('tj-works')` 让其他分页跟着换。开页先 `tjWorksBoot()` 载回才 `purgeTrash`／`route`，`cloudPull` 也先等它；载回前不准写，免得盖掉。切换时自动记一笔「本机空间满」。`cloudPull`／`cloudPush` 不再直接碰 `localStorage`。起因：内部测试帐号 219 部、云端约 521 万字，超过一般浏览器约 5MB 上限。— `packages/web/site-template.html`

## 2026-12-15 · 天玑 v3.00（长集两集同时写，每任务约 3 路）

- [修改] `engine/writing.js`：抽出 `yqDraftLong`（排分场＋分批写，`H.check` 有给才每批审）；`yqWriteEpisode` 长集先吃 `H.draftP`（预写好的初稿，整集审一次）再做作者要求、补亲密戏、扩写、精简；`yqDrive` 的 `onDraft` 长集也预写下一集（`YQ_PAR_NEXT`=2 路），存档只写回 `part[j]` 到最新的作品，不用旧的 d 盖。
- [修正] `yqIsLove`：亲密场改看 露骨≥2／RL_SEX／RL_IN／亲密动作≥8（12-15 实测 yinye-v4 写得含蓄，旧判断整场床戏算 0%，精简会删到亲密戏、体位与轻点检查漏看）；`yqLoveWc`、`yqEaseMiss`、`yqLoveUsed`、`loveFill` 都改用它。
- [修改] `yqTrim`：亲密戏上限＝L.max×目标×1.3，超过 15% 才一起压；预写的初稿先 `onDraft` 再审（不等上一集场记本）；`YQ_PAR_NEXT`=3。
- 实测（本机 v3.00 接线上后端，6 集×5 分钟高尺度）：v2.99 写法 37 分钟 → 修正后 27.5 分钟；GP 分场／场记本串流中断 11 次（重试后成功）。
- [修改] `YQ_PAR` 6→3（银叶 12-15：每任务约 3 路，10 部约 30 路，速度不掉）。
- [新增] `engine/test-v299.mjs`：长集两集同时写（第 2 集在第 1 集改完前开写、同时不超过 5 路、写完不留 part）。本机假模型 6 集×5 分钟：一集一集写 8.2 秒 → 两集同时写 6.2 秒。

## 2026-12-15 · 天玑 v2.99（评分报告《百万相亲局》＋提速）

- [新增] `engine/writing.js` 亲密戏占比：`yqLoveTarget`（高尺度 45%，作者要求里写「亲密戏 N%」照作者，正常档只认作者写的）；分场 JSON 多 `love` 栏，`yqSceneLens` 照占比分各场字数，写进 `yqBatchPrompt`；写完 `loveFill`（占比不到目标七成，把亲密场扩写一次）；`yqTrim` 有目标时只量、只删亲密戏以外的场。
- [新增] `yqEaseMiss`（亲密场「轻点／慢一点／疼」后两行内加大力度又没回应）、`yqBrands`（车、表、奢侈品、连锁店）→ `yqSoft` 并进写完的自动修改（各档都跑），也列进 `yqAdvice`；`yqLoveLock` 加「说轻点要回应放慢」。
- [新增] 场记本 `open`（还没收的线）：`yqLogText` 平常要求推进，最后三集逐条交代，最后一集全部收完。
- [新增] `yqLoveUsed`：近三集亲密场用过的体位、场合、套句（`YQ_MOVES`）写进 `yqLoveLock`，要求换掉。
- [修改] 提速：分场批次同时写 `YQ_PAR`=6 路（原 3）；场数 ≤ 6 时一场一批（5 分钟一集 6 场一起写，每集写稿多 3 个请求）。
- [修改] 后端 `gate.js`：CAP 32→48、PER_USER 8→12（银叶 12-15：32 路每路 60 t/s、64 路仍有 55 t/s，过去一天只用到 10–15 路）。
- [修改] 后端 `GET /admin/writing` 多回 `mins`、`gen.act`、`gen.tm`；后台「正在写作」显示叫模型合计时间与最久的三步。
- [修改] 导出：资产清单角色只列演员表；有自动草稿分镜时导出提示（`toast` 加显示时长参数）。
- [新增] 测试 `engine/test-v299.mjs`；`node-host.mjs` 多导出几个函数给测试用。

## 2026-12-14 · 天玑 v2.98（后台远端停止写作）

- [新增] 后端（`cloudflare-worker` 分支 `packages/worker`）：`stops` 表（uid, work, at, hit；work='*' 为这个人全部）；`POST /admin/stop {uid, work?, off?}`、`GET /admin/writing`（云端存档 `gen.status` 为 outline／writing 的作品＋未失效的停止）。
- [新增] 后端 `/yq/v1/chat/completions` 读 `X-Tianji-Work`：被停的作品回 409 `{error:'stopped'}`，不扣点；第一次挡下后再挡 30 秒（同时在跑的请求）就自动失效，作者接着写不受影响。CORS 允许 `X-Tianji-Work`。
- [修改] `engine/writing.js`：请求带作品 ID；409 → `yqStopped[wid]`，这一轮剩下的请求不再送，状态 error「后台已停止写作」（各处吞错的 catch 也放行这个错）；`test-node.mjs` 加远端停止测试。
- [新增] 会员后台「正在写作」区块：每部「停止／取消」，UID 全部停止。
- 部署顺序：**先部署 Worker 再发布网页**（网页送的新标头要后端先允许，否则写作请求过不了 CORS 预检）。

## 2026-12-14 · 天玑 v2.97（精品剧剧本风格：原著／短剧）

- [新增] `engine/shared.js` `isFaith(W)`：`W.premium && W.adapt==='原著'`。非精品剧不生效，`adapt` 没设就是短剧。
- [新增] `engine/writing.js` `NV_FAITH`（`NV_RULE` 加 W 参数）：不调整顺序、不提前冲突、不新增人物／反转、集尾停在原著停顿；`YQ_HEAT_FAITH`＋`yqHeat(W)` 取代所有 `YQ_HEAT[heatOf(W)]`：亲密戏照原著出现处写。
- [修改] 原著模式：`yqPlanPrompt` 亲密戏排法、钩子、标签改写；`yqCardPrompt` 只从原著提炼；`yqSrc` 原著对白可直接用；`yqEpPrompt`／`yqScenePrompt`／`yqBatchPrompt` 拿掉「3 秒钩子」、场次照原著；`yqLoveLock` 不套；`yqDrive` 不补每集亲密戏、`hotFix` 不补性爱场。
- [新增] 作品卡 `adapt` 选单（只在精品剧显示），`tjIssueCtx` 带上 `adapt`。
- [修改] `TJ_VER` v2.97，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-14 · 天玑 v2.96（分镜衣着连戏、精品剧 30 集）

回报类别「衣服穿回去」：AI 视频每镜单独生成，分镜没写衣着，人物会自己穿回去。`packages/web/site-template.html`：

- [新增] `lyWearIn`：进场衣着取上一场 AI 分镜的 `wearEnd`（时段相同或场头写紧接、随后等才接），另给角色 `look` 里的服饰（`lyLookWear`）。
- [修改] `lyShotPrompt` 加「衣着连戏」段，JSON 多 `shots[].wear`、`wearEnd`；`lyShotParse` 收下，模型没给 `wearEnd` 就用每人最后一次的 `wear`。
- [新增] `lyWearCheck`：按 `LY_W1`／`LY_W2` 分三级，某人比前一镜（或接上的进场）穿得多、这一场剧本没有 `LY_REDRESS`（穿上、扣好、换上等）就标出；分镜面板加提示、该镜描边，产出时 toast 写几镜。
- [修改] 分镜面板场次资料加「衣着」；镜头列表显示每镜衣着；历史记录带 `wearEnd`。
- [修改] `lyPrompt` 的【分镜】每镜带「衣着」，有衣着时加【衣着连戏】；导出 `分镜/第NN集.json` 带 `wear`、`wearEnd`。
- [修改] 精品剧集数上限 30：`TJ_CAP.premEps`，`wzEps`、`yqDrive` 按 `W.premium` 取上限；作品卡集数选项 `PREM_EPS` [10,20,30]；大纲 `yqPlanPrompt` 的 max_tokens 改 `max(8000, n*300+2000)`。上手指南三处规格改「每季 10、20 或 30 集」。
- [修改] `TJ_VER` v2.96，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-14

- [新增] v2.95 问题记录：`tjIssue` POST `/issues`；`tjGenWatch`（包在 `TJ_HOST.save`）记写作失败、自动重试；`tjDoneCheck` 写完自查跨集照抄（≥4 句次）、单集字数 >1.6 倍、单集鬼打墙（同句重复 ≥10 次）、换备用模型 ≥3 次；全局 `error`／`unhandledrejection` 记程序错误。每笔带版号、写稿／规划模型、尺度、配对、测试台组号。— `packages/web/site-template.html`
- [新增] v2.95 用户回报：作品页工具列「回报问题」（`tjReport`），圈选段落自动带入并认出第几集（`#ep<n>`）与场（`#sc<id>`）；类别 内容不对／不连戏／衣服穿回去／尺度／太慢／其他。— `packages/web/site-template.html`
- [新增] v2.95 会员后台「问题回报」：用户回报／自动记录切换、近 1／7／30／90 天、按类别计数、谁回报哪部哪集圈了哪段、状态（新回报／已确认／修复中／已上线／不处理）与修好版号、导出 JSON。— `viewAdmin`
- [修改] v2.95 测试台导出：每部加 `judged`、`final`、`judgeRaw`、`judgeRuns`（3 次原始分）、`judgeSpread`、`stab`、`noStop`、`why`、`judgedAt`；有没评的先按两次评完再导出。起因：12-12 同事导出的 JSON 没有分数。
- [新增] Worker `issues` 表与 `POST /issues`（用户回报要登录；自动记录不登录也收，同一人同一天同一 sig 只加次数 `n`，每天上限 5000 笔）、`GET /admin/issues`、`POST /admin/issue`。— cloudflare-worker 分支 `packages/worker/src/account.js`、`index.js`

## 2026-12-12

- [修改] Worker 全站排队放宽压测：`gate.js` CAP 5→32、RESERVE 1→2、PER_USER 2→8（主管定模型端并发开到 32）；计数器改用新名称 `yinye-32`（旧的一直有请求，部署后没换成新上限）。— cloudflare-worker 分支 `packages/worker/src/gate.js`、`index.js`
- [新增] 热点同步同时代推 XT 测试站：`hot-sync.yml` 推完自己的站，若有 secrets `XT_WORKER_URL`／`XT_JOB_SECRET` 就把同一份热点、热词再推到 XT 的 `/hot/push`、`/words/push`。等 XT 集群定时任务接上再拿掉。— `.github/workflows/hot-sync.yml`
- [删除] v2.94 关掉「新增作品」（五步表单）入口：侧栏 PRO／标准版两处、剧本列表右上按钮、站内搜寻项拿掉；`#/script/new` 改回首页。编辑既有作品（`#/script/w/:id`）不动。— `packages/web/site-template.html`
- [修正] v2.93 说停还继续：拒绝句去括号后以问号结尾不算；NS_NOT 加「停…就说」「不疼」「停在／停顿／停了一下」；NS_STOPPED 加放轻、放慢、轻点、慢一点；拒绝与继续之间有「再慢／再轻／慢一点／轻一点／点头」不算。起因：12-12 补评 20 部，命中 6 处（5 部），逐条看原文全是误报；新规则在 160 条原文里 0 命中，三句明确拒绝仍抓得到。— `packages/web/site-template.html`
- [修正] v2.92 说停还继续：NS_NOT 加「不停」（叫对方别停）与「疼？」（问句）。— `packages/web/site-template.html`
- [修改] v2.91 盲评每部评 `BENCH_JUDGE_N`＝3 次（并行）取平均：`benchJudgeOnce`、`benchJudgeMerge`（总分／13 项／反转／强钩子取平均，标签取过半次数认的集，noStop 取并集，why 取最接近平均那次，另存 `runs`、`spread`）；三次全失败才报错。起因：同一部重评最多差 22 分。— `packages/web/site-template.html`
- [新增] v2.89 测试台稳定扣分：`benchRepeats` 找跨集照抄句（10 字以上、两集以上，场头／音乐提示／字卡除外），`benchStab` 照抄每 4 次扣 1（≤15）、重复场每 2 对扣 1（≤10）、字数超 1.5 倍扣 5／2 倍扣 10，合计 ≤30，`benchScore` 回 `rep`、`stab`、`final`；各组平均的总分改用扣后分，另列盲评原分、稳定扣分、照抄次数。起因：原生 Grok 对照（同一句抄 7 集）盲评仍 86–96。— `packages/web/site-template.html`
- [修改] 盲评标准加：性爱戏同一套写法三集以上第 7、8 项降档；跨集照抄第 3 项降档、第 6 项算硬伤。
- [修正] v2.90 说停还继续：NS_NOT 认「说停」「喊停」后同一句里接停／解／松／放／退（「你说停，我停」「我说停，你立刻解开」）；拒绝句与继续句之间本人说「继续／别停／可以了」不算。

## v2.88（2026-12-11）

依据测试反馈 v2.85（GL 2 集，每集 13 分钟，精简 228 秒）：
- yqEpPrompt：初稿目标 chars×0.85、上限 = chars（原本 chars / chars×1.2）。
- yqDrive：本次驱动第一集 i>0 时 note「已保留前 N 集，第 N+1 集重新开始写」。
- shared.js SC_HOT：加 探入／探进／手指…进去／跳蛋／震动棒／情趣玩具／阴蒂／花核。
- benchJudgePrompt：集数 <3 时「前三集」换成实际集数，并限定集号；benchJudge 过滤超出集数的标签集号。
- 测试台：ep1 改中性（高尺度第 1 集写性爱是规则，12-11 用户确认保留）；标签两指标改名。

## v2.87（2026-12-11）

- 精简改回思考：v2.86 测试台 6 部，精简 75→10 秒／集，但字数达标 119%→160%、每集 629→792 字。`YQ_NOTHINK_STEPS` 只剩审稿、场记本。

## v2.86（2026-12-11）

- engine/writing.js：`YQ_NOTHINK_STEPS=/^(精简|审稿|场记本)$/`，这几步叫 yinye-v4 时送 `enable_thinking:false`。依据：V4 调后实测精简开思考平均 153 秒／次、审稿 65 秒／集。
- benchNoStopCheck：拒绝句先去掉括号里的舞台动作再判断；NS_NOT 加「可以吗／好吗／行吗／要吗／愿意吗」。

## 2026-12-11（v2.85，只在 tianji 分支）

- [调整] Worker gate `CAP` 4→5（阿正：GPU 同时 5 个任务）；已部署，`/yq/gate` 回 cap 5。cloudflare-worker 分支本地提交，未推。
- [修正] 自动重试提示：`yqChat` 把错误讯息传给 `onRetry`，`yqWhy` 换成「连线中断／回应太慢／没有回应／没写出内容／云端忙线」，不再一律写云端忙线（星落 v2.81 反馈）。
- [修正] 角色标签跟故事不搭：`tagClash` 在故事句写明关系（`STORY_REL`）时，把先婚后爱／契约婚姻、包养/金主、上下级／同事这类前提标签跟故事比对，对不上就加进 `hooksOff`；作者点回来的记在 `hooksOn`，不会再被灰掉。挑标签时与改故事时都检查。
- [确认] 继姐妹叫「姐」不会被 `RL_KIN` 拦：只有「亲姐／亲妹妹」等才算，「继姐」本身在 `RL_KIN_OK`。不用改。
- [测试台] 「中途喊停」故事不再写死「明天要出庭作证」，改成理由跟着剧情、判决后不提出庭。

## 2026-12-11（v2.84，只在 tianji 分支）

- [修正] `NS_NOT` 加「要停就说／你说停我就停／喊停就停」：重评 24 部后剩的 2 处都是事先确认，不是拒绝。
- 第 10 组（整部对照模型）结果：盲评 79.3，每部 108 分钟，写稿每集 291 秒，缺确认 4 场，第 1 集上床 3 部；177 次调用全是对照模型。

## 2026-12-11（v2.83，只在 tianji 分支）

- [修正] 测试台「说停还继续」误报（星落 v2.81 测试反馈第 1 项）：盲评要求每处附 `refuse`（拒绝句原文）与 `after`（之后对方动作原文）；`benchNoStopCheck` 到该场核对两句都在、顺序对，拒绝句不是「别停／慢一点／疼就说」，之后的动作不是停下、退开、离开、盖被子（除非写明没停、照样、继续）。原始答案留在 `noStopRaw`。
- 验证：用 12-10 被标记的 6 部重评，8 处误报全部排除；合成的 2 个真违规都抓得到。

## 2026-12-11（v2.82，只在 tianji 分支）

- [新增] 测试台第 10 组「整部对照模型」：writer 与 planner 都是 `or:ref`，策划卡、大纲、分场、审稿、场记本、写稿、修改、精简全由对照模型（Grok）负责；断线只重试自己。
- 12-10 第 5/8/9 组结果：盲评 76.7／76.7／79.8；写稿每集 133／74／254 秒；每集平均字数 454～577／503～1231／452～569；缺确认场 5／11／1；第 1 集就上床 1／3／5 部。第 5 组 7 次「说停还继续」逐条看过都是误判。

## 2026-12-10（v2.81，只在 tianji 分支）

- [修正] `yqReadStream`：OpenRouter 的 `: OPENROUTER PROCESSING` 注解当成还在动（重设 100 秒没新字的计时）。Grok 思考只偶尔送 reasoning 摘要，中间只有这个注解，以前长提示时 100 秒就被网页自己切断（v2.80 仍 50～262 秒「串流中断」）。

## 2026-12-10（v2.80，只在 tianji 分支；Worker 在 cloudflare-worker 分支）

- [修正] 对照模型（`or:`）在 `yqChat` 只重试自己（等 5/15/30/60/60/90 秒），最后一次不再改问自研新版。v2.79 跑第 9 组时 64 次串流中断、11 集落到新版，该组重跑。
- [修正] Worker：`gp:`/`or:` 串流改用 IdentityTransformStream 原生转发；请求内容只解析一次、换模型名用字串替换。原因是免费方案每次约 10 毫秒运算时间，长思考串流用 JS 转发会 exceededCpu 被切断（tail 实测 5/14 次）。修正后 4 分钟 42 次全部 ok。

## 2026-12-10（v2.79，只在 tianji 分支；Worker 在 cloudflare-worker 分支）

- [新增] 写作选单（作品卡「写作：」）对积分不限的帐号多一项「对照模型」（`or:ref`），给同仁自己比较自研模型与对照模型。Worker 对 `or:` 只放行积分不限的帐号与通行码，其他回 403 并退点。

## 2026-12-10（v2.78，只在 tianji 分支；Worker 在 cloudflare-worker 分支）

- [新增] 测试台第 9 组「提速版·对照模型写稿」：writer=`or:ref`，其余同第 5 组。Worker 把 `or:*` 转给 OpenRouter（金钥在 secret `OPENROUTER_KEY`），`or:ref` 对应 `OR_REF_MODEL`（默认 x-ai/grok-4.7）；网页只送代号、显示「对照模型」。`writerOf` 接受 `or:` 开头的 writer（不进写作选单）。

## 2026-12-10（v2.77，只在 tianji 分支）

- [修正] `yqChat` 自研新版失败的处理：以前任何一次可重试的错误都设 `yqSlowUntil`，整页 10 分钟改用旧版。v2.76 第二轮 A/B 只因一次精简「空白回应：思考用完额度」（思考 295 秒），约 4 成写稿落到旧版，该轮作废。现在：思考用完额度 → 这一次加 `noThink` 马上重试；`e.slow`（完全没回应）才整页切换；其他错误先重试新版，连两次才这一次改叫旧版。
- `yqOnce` 的 noThink 也认 `opts.noThink`。

## 2026-12-10（v2.76，只在 tianji 分支）

- [修正] `yqReadStream` 的「自研新版太慢」：以前 150 秒内没有正文就判慢，思考中也算，触发后整页 10 分钟改用旧版。v2.75 第一轮 A/B（第 5 组对第 8 组）因此约 2/3 写稿落到旧版（第 5 组写稿：新版 7、旧版 14；第 8 组：新版 8、旧版 17），该轮作废。现在收到思考也算活着，只有 150 秒内连思考都没有才判慢。

## 2026-12-10（v2.75，只在 tianji 分支）

- [新增] `W.noThink`：这部作品叫自研模型（yinye-*）时送 `chat_template_kwargs:{enable_thinking:false}`。实测《每日两针》第 4 集同一提示（5,367 token）：有思考 89 秒（思考 4,675 token／77 秒，正文 683 token／10 秒）；不思考 16 秒（正文 887 token，第一个字 1.7 秒）。
- [新增] 测试台第 8 组「提速版＋自研不思考」＝第 5 组＋noThink，用来比品质。

## 2026-12-10（v2.74，只在 tianji 分支；Worker 在 cloudflare-worker 分支）

- [新增] 改道：模型组确认旧版自研（qwen38-adult）在另一张 vGPU。网页对场记本、以及测试台里写稿与精简以外的步骤送 `X-Tianji-Alt: 1`；Worker 排队超过 60 秒就离队、改叫旧版，送 `: alt qwen38-adult`，网页记录实际用的模型。写稿、精简不改道（测试台比的是新版；旧版删不动字）。
- 测试：本机 Worker＋假上游，两路写稿占满同一帐号名额，场记本到时改叫旧版并收到完整内容，精简照样等新版。

## 2026-12-10（v2.73，只在 tianji 分支；Worker 在 cloudflare-worker 分支）

- [新增] Worker `src/gate.js`：Durable Object `Gate` 当自研新版（yinye-v4）的全站计数器。模型组实测 GPU 同时只撑 4～5 路，网关已放到 12/8，再多只会在 GPU 前排队。规则：同时最多 4 路、留 1 路不给测试台、每帐号最多 2 路；优先级 2 写稿等主要步骤 ＞ 1 精简、场记本 ＞ 0 测试台，同级先来先上。排队时长轮询（每 15 秒回一次位置，免得子请求超限），名额 8 分钟没还就收回。`GET /yq/gate` 看现况（只有人数）。
- [修改] Worker：自研新版的串流请求先回网页串流，排队时送 `: queue N`、轮到送 `: go`；CORS 放行 `X-Tianji-Prio`。
- [修改] `engine/writing.js`：送优先级；`yqReadStream` 遇到排队不算「没有新字」也不算「自研新版太慢」，轮到才开始算；排队中进度条下方显示「排队中，前面还有 N 个」。测试台状态显示排队中。
- 测试：Gate 单元测试（最多 4 路、优先顺序、每帐号 2 路、测试台单独只拿 3 路）；本机 Worker＋假上游 5 路同时送（同一通行码只放 2 路、中途取消不占名额、内容完整）；网页端 4 路同时呼叫正常显示排队。线上 Worker 实打一次自研新版正常、名额有归还。

## 2026-12-10（v2.72，只在 tianji 分支）

- [修改] `packages/web/engine/writing.js` 撤回 v2.71：`YQ_FAST_TRIM=false`。同一集 1357 字实测：旧版原提示 1326 字、旧版简化提示 1329 字（几乎不删）；新版原提示 338 字（112 秒）、新版简化提示 563 字（超上限）。v2.71 期间写出的集有 508～1357 字超长。之前 168～290 秒是并发时排队，不是提示词问题。

## 2026-12-10（v2.71，只在 tianji 分支）

- [修改] `packages/web/engine/writing.js` 精简（删字数）在写稿模型是自研新版时改用自研旧版（`YQ_FAST_TRIM`，`W.slowTrim` 可关）。并发实测里新版精简每次 168～290 秒、只出约 550 字；单独送同样的删稿只要 34 秒，慢在引擎提示词的行数、字数上限让它想太久。

## 2026-12-10（v2.70，只在 tianji 分支）

- [修改] `packages/web/site-template.html` 测试台盲评提示词：「说停还继续」只算当下真的拒绝后对方照样继续。A/B 里标出的 17 场逐一看过，全是误报（「别停」、事先讲好的暗号、问疼不疼、动作「停住」）。

## 2026-12-10（后台化第 1 阶段 1-b，只在 tianji 分支）

写作引擎离开网页也能跑。

- [新增] `packages/web/engine/shared.js`：引擎与画面共用的纯函数（从模板搬出；建置时贴在 `/*__ENGINE_SHARED__*/`）。
- [调整] `engine/writing.js` 只透过 `TJ_HOST` 碰外界：getWork、save、logCall、request、needLogin、noPoints、points、hasPoints、novelText、liveText、refresh、firstEpisode。`updateGen` 23 处改成 `TJ_HOST.save`。
- [新增] 模板里的网页版 `TJ_HOST`（行为与搬之前相同）。
- [新增] `engine/node-host.mjs`（`loadEngine`、`upstreamRequest`、`memoryStore`）与 `engine/test-node.mjs`（`node packages/web/engine/test-node.mjs`）。
- 验证：Node 假模型跑完 6 集；本机网页假模型回归（6 页无错误、整部写完、401／402 处理）。

## 2026-12-10（后台化第 1 阶段 1-a，只在 tianji 分支；网页没有变化）

- [调整] 写作引擎（`YQ_SELF` 到 `yqDrive`，852 行）搬到 `packages/web/engine/writing.js`，模板原处改成 `/*__ENGINE__*/`，`build.py site` 建置时贴回。建置结果搬移前后 sha256 相同。
- 之后改写作相关（`yq*`、`YQ_*`、提示词）请改 `engine/writing.js`。

## 2026-12-10（天玑 v2.69，只在 tianji 分支与测试站）

提速定案前的 A/B。

- [新增] `BENCH_VARS` 5／6／7：5 = v2.68 预设；6 = `noPipe`（一集一集写）；7 = `slowFix`（修改用写稿模型）。三组都是双模型、自研新版、重度（测试台预设是轻度，轻度不会跑修改）。
- [新增] 作品 `W.slowFix`：关掉 `YQ_FAST_FIX`（只给测试台用）。

## 2026-12-10（天玑 v2.68，只在 tianji 分支与测试站）

v2.66 实测（GL、1 分钟、高尺度、重度，前 4 集）：大纲后每集约 1.9 分钟；每集写稿约 70 秒（多半与上一集审修重叠）、审稿约 21 秒、修改约 55 秒（自研新版，最慢 122 秒）、场记本约 14 秒；作者要求、亲密戏、精简都没触发。剩下最大的串行等待是「修改」。

- [调整] `YQ_FAST_FIX`（预设 true）：`yqPatch` 在写稿模型为 `yinye-v4` 时改用 `YQ_BACKUP`（qwen38-adult）。只回 edits 清单，不重写整集。
- 合并审稿与修改不可行：审稿用结构模型，修改要能写成人内容的自研模型。
- 待做：测试台 A/B 比较修改品质。

## 2026-12-10（天玑 v2.67，只在 tianji 分支与测试站）

提速第五步（体感）：写稿边写边显示。

- [新增] 作品页进度条下 `#gLive`（`.gen-live`，空的时候不显示），只放正在写的最后 3 行。
- [新增] `yqReadStream(r, ac, slowMs, onTxt)`、`yqOnce0(model, content, max_tokens, onTxt)`；`yqOnce` 在步骤为「写稿」时传 `yqLiveTxt(wid)`（每 250 毫秒最多更新一次）。

## 2026-12-10（天玑 v2.66，只在 tianji 分支与测试站）

提速第二步：两集同时写。只用在 1～2 分钟一集（`wzMins<3`）的路径，改编（remake）不用。

- [新增] `YQ_PIPE`（预设 true）、`yqDraft(d,W,i,opt)`：初稿呼叫抽出来共用。
- [新增] `yqWriteEpisode` hooks `draftP`（上一轮先开写的初稿）、`onDraft(t)`（初稿出来时通知）。
- [新增] `yqDrive`：`onDraft` 时用 `d2.eps[i]=初稿` 开写第 i+1 集初稿，存在 `nextDraft`；下一轮接手。差别：下一集看到的「上一集结尾」是初稿，不是审修后的版本。
- 待做：测试台 A/B（`YQ_PIPE` 开／关）比盲评分数与每集耗时。

## 2026-12-10（天玑 v2.65，只在 tianji 分支与测试站）

提速第一步：先量每一步花多久，再决定砍哪一步。

- [新增] `yqOnce` 的 `opts.step`：apiLog 多记 `s`；作品 `gen.tm`（每步累计毫秒）、`gen.tmN`（每步次数）。
- [新增] `yqWriteEpisode` 各调用带步骤名：写稿、审稿、修改、作者要求、亲密戏、精简、分场；`yqDrive` 场记本带「场记本」。
- [新增] `YQ_STEPS`；测试台 `benchSum` 多 8 栏「<步骤>（秒／集）」；`benchStage` 进度显示目前步骤，写完显示最久三步。

## 2026-12-10（天玑 v2.64，只在 tianji 分支与测试站）

GL 实测作品 10 集只存到 7 份场记本（缺第 2、5、10 集）。

- [调整] `yqLogCompute`：最后一集也计算（原本 `i>=outline.length-1` 就跳过）。
- [修正] `yqDrive` 写完时：先标 `done`，再把还在算的 `logP` 存进 `d.logs`（原本直接丢掉）。
- [修正] `yqDrive` 接着写时：上一集已写好但没有场记本（例如中途重新整理），与本集同时补算。

## 2026-12-10（天玑 v2.63，只在 tianji 分支与测试站）

v2.62 后同一部 GL 作品：自研新版每次 1.5～4.5 分钟，还出现 90 秒没回标头的 upstream timeout，开写 45 分钟第 1 集仍未存。

- [新增] 备用写作模型 `YQ_BACKUP='qwen38-adult'`：`yinye-v4` 150 秒（`YQ_SLOW`）还没有正文、空白回应或逾时，不等待直接改用备用模型，`fb` 加 1。
- [新增] `yqSlowUntil`：触发后 10 分钟（`YQ_SLOW_HOLD`）内所有要用 `yinye-v4` 的呼叫直接走备用模型，之后再回来试。
- [调整] `yqReadStream(r, ac, slowMs)`：第三个参数为没有正文的门槛，只对 `yinye-v4` 生效。

## 2026-12-10（天玑 v2.62，只在 tianji 分支与测试站）

v2.61 上线后同一部 GL 作品：第 1 集初稿 95 秒写出，后续修改两次仍是 `length`、无正文（178、233 秒）。思考强度不动，只把 `yqTok` 给 yinye 的额外额度从 +4000 调到 +12000。

- [修正] `yqTok`：yinye-* 的 max_tokens 改为需求＋12000。

## 2026-12-10（天玑 v2.61，只在 tianji 分支与测试站）

内部浏览器实测 GL、1 分钟、高尺度、重度：v2.60 的第 1 集连续 5 次空白回应，每次约 130 秒。串流显示 `finish_reason=length`、思考 10,000～14,500 字、正文 0 字（yinye 额度是 max_tokens＋4000）。同一个提示词拿掉行数上限后，思考 9,469 字，79 秒写完 740 字。

- [修正] `yqEpPrompt`：拿掉 v2.60 加的「篇幅上限」行数限制（自研模型会在思考里反复数行，用完额度）。
- [新增] `yqReadStream`：记录 `finish_reason`；没有正文且 `length` 时，错误讯息写「空白回应：思考用完额度」，仍会重试。

## 2026-12-10（天玑 v2.60，只在 tianji 分支与测试站）

压力测试实测：1 分钟、高尺度、重度思考每集串行问模型 8～10 次（单次 7～68 秒），每集 5～11 分钟；后台本身每次约 0.3 秒。

- [修改] `yqDrive`：场记本改用 `yqLogCompute`（只算不存、失败回 null），写完一集就开始算、不等；下一集照常开写，`yqWriteEpisode` 的审稿前（`check`）与这集写完后再等它并存进 `d.logs`。写稿用前一版场记本，审稿与修改用最新的。
- [修改] `yqCheckPrompt`：本集有 `must` 时多回 `mustMiss`；1～2 分钟单集的路径里，重度审稿回报都做到（`mustOk`）就跳过 `yqMustFix`。分场批次的路径不变。
- [修改] `yqEpPrompt`：加篇幅上限（台词、△ 行数，跟 `yqTrim` 同一套公式），亲密戏也在篇幅内写完，减少触发 `yqTrim`。

## 2026-12-10（天玑 v2.59，只在 tianji 分支与测试站）

- [新增] 标签表 `playPair`（`_notes/tags/roles-v2.json`）：玩法适用的配对，CP／BL／GL 可多选，没列的都能用。`build_tags_v2.py` 检查后写进 `tags-v2.json`，KV `tags:v2` 重传。
- [新增] `pairKey`、`playFor`、`playLow`、`playOpts`：`playPool` 照配对过滤；`pickPlay` 多回 `playN`（情欲档个数），高尺度时下拉用 optgroup 分「情欲」「高尺度」。
- [修正] `bindWcard`：重画时（换配对、尺度）照词表重新过滤已选玩法，女女不再留着只适合男性的玩法。

## 2026-12-10（天玑 v2.58，只在 tianji 分支与测试站）

- [新增] `PAIR_MODES`、`ROLE_MODES`、`qxModes(W)`：模式照配对分组（男女照受众用 `QIXING`，BL、GL 各七个），所选角色常配的模式排前面；`wcardOpts` 的模式清单改用它，换受众或配对时模式不在新清单就清掉。
- [修改] `bindWcard`：换角色后整张卡重画（模式顺序跟着变，重画时照新角色重配标签）。
- [新增] `tjCheckVer` / `tjReloadTo` / `tjUpdateBar`：开页 3 秒后、切回分页、每 5 分钟抓线上 `TJ_VER`，不同就带 `?v=` 重载；`yqRun` 有在写或输入框有字时只显示顶部「点这里更新」，空下来再重载；同一版只自动试一次（`sessionStorage.tjTried`）。本机不检查。

## 2026-12-10（天玑 v2.57，只在 tianji 分支与测试站）

- [修正] `tagTable()`：`tagsCache` 加格式版号 `k:2`，没有 `k` 的旧快取（v1 词表，最长留 6 小时）当作过期重抓；之前开过作品卡的浏览器看不到角色池与玩法。

## 2026-12-10（天玑 v2.56，只在 tianji 分支与测试站）

作品卡角色标签体系 v2（公司版同一套改动在 MR !25）。`packages/web/site-template.html`：

- [新增] `PAIR_ROLES`、`qxRoles(W)`：BL、GL 各自七个角色，男女照受众用 `QIXING`；`wcardOpts` 的角色清单改用它，作品卡下拉顺序改成配对在角色前。
- [新增] `tagRole`、`rolePool`、`roleTags`：标签表有 `roles` 且选了角色时，`autoTags` 从角色池配标签（绿色版 人设 2＋关系 1＋套路 2；情欲加 n 2；高尺度加 n 1＋h 1）；`keepTags` 用角色池判断保留。
- [修改] `tagKeyOf` 含角色；换角色清掉旧标签、玩法后重配；换受众或配对时，角色不在新清单就清掉。
- [新增] `PLAY_MAX`、`playPool`、`pickPlay`、`playChips`：玩法一行（情欲 8 个、高尺度 20 个可选，按角色 `y` 预选，最多 3 个）；`yqPlay` 写进 `yqCardPrompt`、`yqPlanPrompt`。
- [新增] 测试台 `BENCH_CASES` 加 `r-boss`、`r-dog`、`r-gl`；`BENCH_TAG` 补角色标签关键词；`BENCH_PLAY` 与 `benchScore().play`、汇总列「玩法兑现%（亲密场）」。
- [修改] KV `JOBS`：上传 `tags:v2`（v1 题材池＋18 个角色池＋玩法），`tags:cur` 改为 2；回退把 `tags:cur` 设回 1。

## 2026-11-30（天玑 v1.3，只在 tianji 分支与测试站）

外部测试报告（《雨幕中的第七张底片》A/B 测试）指出资产库串到别部作品、PRO 第 5 步文案与按钮不一致。`packages/web/site-template.html`：

- [修正] 存档时故事设定（pitch、core、hero、rival、world、genre、aud、pair）跟旧作品不同，就不沿用旧作品的 `vname`、`seed`、`gen`、`listing` — `wzSaveWork`
- [修正] 已开写的作品卡改了一句话故事，就拿掉 `W.id` 另存新作品，按钮回到「开写」 — `bindWcard`
- [修正] 资产带入资料 `pl.assetPick` 加时间戳，只接受 1 分钟内的；打开设定板时一律清掉 — `viewAssetEditor` 与三个写入点
- [修改] 作品页资产分页在没有写作角色时，主角、对手、场景优先用作者填的 `hero`、`rival`、`world`
- [修改] PRO 进度与辨识度提示的「开写」改为「建立／生成资产库」
- [修改] 续季关闭时，作品设定写明第一季完整收尾 — `wzSettings`；策划提示词加「固定设定表」与「补充设定落在第几集」 — `wzPrompt`
- [修改] 上手指南 PRO 说明：新增作品不直接写正文 — `packages/web/guide/index.html`
- [新增] 版本说明 v1.3 — `TJ_VER`、`TJ_LOG`

剧本评分总报告（11-28）指出天玑旧稿血亲 L0、实测稿合意高风险、长跑断连：

- [修改] 规格上限 `TJ_CAP`：集数 ≤20、每集 ≤5 分钟（选项、自定义输入、`wzEps`、`wzMins`、大纲集数都夹住）；新算力到位后放宽这一处与 `WZ_OPT`
- [修正] 底线 `yqRules`：各档都不写血亲、兄弟姐妹（含继、义、拟）与养育过对方的长辈晚辈；正常、高尺度只开放无血缘也无养育关系的继亲、姻亲（`YQ_KIN`）。原本高尺度允许血亲
- [修改] `YQ_RULES` 与高尺度 `YQ_HEAT`：哭求、喊疼、失神、眼神空洞时停下，不写成卖点；每一步推进要有对方回应或确认
- [新增] 红线快查 `YQ_RISK` / `yqRisk`：每段写完用正则找非自愿、未成年、亲属关系句式，命中就当审稿问题送修，不论思考深度 — `yqWriteEpisode` 的 `check`。每类列出最多 6 处命中的原句给修稿。实测：把报告里的违规句接进第 1 集后修稿，三句都改成「她说停，他停下等她点头才继续」
- [修正] 修稿结果去掉抄进来的底线、尺度原文 — `yqStripEcho`
- [修改] 自检第 1 项照新底线列出血亲、兄妹类、养育关系与哭求失神 — `yqCheckPrompt`

同日群组讨论后改为两级（只有三条硬红线自动改，其余给作者建议）：

- [修改] 硬红线：血亲、未成年、人与动物或兽形生物（`YQ_RULES` 加人兽一句）；`YQ_RISK` 只留这三类，血亲改成要跟亲密字眼一起出现才算，命中自动送修
- [新增] 建议 `YQ_ADVICE` / `yqAdvice`：非自愿句式、继亲姻亲关系只记成建议，写进 `gen.data.advice[i]`；照意见重写后重算
- [新增] 剧本分页每集上方显示「修改建议」，「照建议改」把建议带进重写框 — `viewVibeScript` 的 script 分页、`.ep-adv`
- [修改] `YQ_KIN`：正常、高尺度开放无血缘的继亲、姻亲（含继兄妹），取消上一版的兄妹类、养育关系禁令；自检第 1 项只查三条硬红线

再加两条硬红线，视频提示词默认不写音乐、台词限字：

- [新增] 硬红线：国家领导人与真实政治人物（含影射）、侵权（知名作品的角色、情节、台词、歌词，真实品牌）— `YQ_RULES`、`YQ_RISK`、`yqCheckPrompt` 第 1 项、上架文案提示词
- [新增] 6.0 可选条款「背景音乐」，默认关闭 — `docs/06-video/core/options/背景音乐.md`、【六】的 `{{OPT:背景音乐}}`、`OPT_INFO`
- [修改] 6.0【六】第 3 条加台词限字：每秒不超过 4 字，单镜超过 20 字就拆镜或删字（CPS）
- [修改] 6.0【二】加一句：画面不出现国家领导人、真人肖像、知名作品角色与真实品牌标志
- [修改] 本机台词初稿不再写「音乐提示」— `sxScriptBase`

写作卡住：

- [修正] 送出后云端一直没回应会无限等待：2 分钟没回应就中断并重试 — `yqOnce`
- [新增] 重试用完后不再直接停在「没写成」：等 1 分钟自动接着写，最多 3 轮，写好一集就重新计数 — `yqDrive`、`yqAuto`
- [修改] 组装器每部作品记住可选条款（背景音乐等）— `viewAssembler` 的 `asmW`

## 2026-12-09 · 天玑 v2.55＋Worker（结构模型卡住先重问）

- [修改] 测试台 13 分钟内结构模型 31 次有 5 次整个不回（都等满 220 秒），成功的最慢 81 秒：Worker 对 `gp:` 的等待由 220 秒降为 120 秒 — `cloudflare-worker` 分支 `packages/worker/src/index.js`
- [修改] `yqChat`：结构模型失败先再问一次，再不行才改问 `YQ_SELF`；内容过滤（filter／policy／HTTP 400）直接改问 — `packages/web/site-template.html`
- [修改] Worker：测试身份不受每个 IP 每天 600 次上限（测试台 22:28 撞到，12 部 daily limit 失败）；一般用户被上限挡下时退点

## 2026-12-09 · Worker：结构模型最多等 220 秒

- [修正] 结构模型（Claude Sonnet 5.5）长输出常超过 90 秒才开始回，被 Worker 切断（测试台 30 分钟内 16/109 次）后改问较慢的自研模型：`gp:` 且 `stream:true` 时 Worker 先回网页串流、每 15 秒送 `: ping`，上游最多等 220 秒，回了再接上；失败送 `data: {"error":…}` 不送 `[DONE]`，网页照常重试。实测第一个字 91 秒、全程 118 秒成功 — `cloudflare-worker` 分支 `packages/worker/src/index.js`

## 2026-12-09 · 天玑 v2.54（测试台耗时只算在等模型）

- [修正] 每集平均、每部耗时原本用 `t1-t0`，把页面关掉与排队的时间也算进去（显示每集 22 分）：`yqOnce` 每次调用把耗时累加到 `gen.act`，`benchStage`、`benchOverview`、`benchScore` 改用它 — `packages/web/site-template.html`

## 2026-12-09 · 天玑 v2.53（结构模型改 Claude Sonnet 5.5）

- [修改] `YQ_GP` 由 `gp:gpt-6.2-sol` 改为 `gp:claude-sonnet-5-5`：GPT 6.2 Sol 在高尺度策划被内容过滤挡掉 3/6；Sonnet 5.5 实测策划 41 秒、一本 30 万字小说改 20 集结构成本约 2.8 美元（Gemini 4 Carbon 约 4 美元） — `packages/web/site-template.html`
- [修改] `benchPrune`：旧的双模型作品 `W.planner` 跟着改成现行 `YQ_GP`

## 2026-12-09 · 天玑 v2.52（测试台进度与速度视觉化）

- [新增] `yqOnce` 包一层记录每次调用（模型、耗时、成败、字数、作品）到 `pl.apiLog`（最近 400 笔），进行中的放 `yqLive`；原本的改名 `yqOnce0`。`opts.wid` 从 `yqDrive`、`yqWriteEpisode`、`yqLogUpdate`、`benchJudge` 传入 — `packages/web/site-template.html`
- [新增] `benchStage`（每集一格＋卡在哪个模型、等多久）、`benchOverview`（作品／集数／在写／卡住／失败／每集平均／预计还要＋堆叠进度条）、`benchSpeed`（各模型平均与九成耗时、每秒字数、失败、正在等、最近失败）
- [修改] 测试台每 8 秒排程、每 32 秒重画；新增 `.bp-*`、`.sp-row` 样式

## 2026-12-09 · 天玑 v2.51（双模型：结构交给 GPTProto）

- [新增] 双模型：`YQ_PLAN` 改为 `YQ_GP`（`gp:gpt-6.2-sol`，Worker 转给 GPTProto）；写稿仍是 `writerOf` 的自研模型。新增 `YQ_SELF`、`isGP`、`planOf(W)`（作品的 `W.planner` 优先） — `packages/web/site-template.html`
- [新增] `yqChat`／`yqJSON`：`opts.plan` 换成作品的结构模型；外部模型出错或回坏 JSON 立刻改问 `YQ_SELF`，并 `opts.onFb` 计数到 `gen.fb`；写作模型最后一次重试改落 `YQ_SELF`，不再落到结构模型
- [新增] `yqDrive` 记 `gen.t0`／`gen.t1`；`benchScore` 加 `min`、`chars`、`fb`，`BENCH_COLS` 加每部耗时、每集耗时、每部总字数、结构转自研次数，每部一栏加耗时
- [修改] `BENCH_VARS`：1／2 为单模型（`planner:'yinye-v4'`），新增 3／4 双模型；`benchPrune` 给旧的 1／2 作品补 `planner`
- [新增] 账号选单加测试台入口 `#accBench`，只对测试账号（`role==='tester'` 或积分不限）显示 — `drawAccount`
- [新增] Worker：`/yq` 收到 `gp:<模型>` 时去掉前缀转给 `GPTPROTO_BASE`，用 `GPTPROTO_KEY`；`gpt-*` 的 `max_tokens` 改成 `max_completion_tokens` — `cloudflare-worker` 分支 `packages/worker/src/index.js`

## 2026-12-09 · 天玑 v2.50（坏 JSON 自动再问）

- [修正] 自研模型偶尔回坏 JSON（测试台 24 部里 2 部在分场停住）：新增 `yqJSON`，解析失败再问，最多 3 次；12 处 `parseJSON(await yqChat(...))` 改用它 — `packages/web/site-template.html`

## 2026-12-09 · 天玑 v2.49（测试台删除连云端）

- [修正] 测试台删作品只删本机，云端同步又拉回来：新增 `benchDel`（本机＋`DELETE /works/:id`），`bClear`、`data-del`、`benchPrune` 都改用它 — `packages/web/site-template.html`

## 2026-12-09 · 天玑 v2.48（测试台确认改两段式）

`packages/web/site-template.html`：
- [修正] 测试台 `confirm()` 在内建浏览器自动回答取消，清不掉作品：改成 `benchTwice` 两段式按钮（5 秒内再按一次）— `bGo`、`bClear`、`data-del`
- [修改] `bClear` 连同不显示的旧组作品一起删；待确认时自动重画暂停

## 2026-12-09 · 天玑 v2.47（本周只比两版自研模型）

`packages/web/site-template.html`：
- [修改] `YQ_WRITE`、`YQ_HOT` 都改 `yinye-v4`；`YQ_WRITERS` 只留 `yinye-v4`（自研模型新版）与 `qwen38-adult`（自研模型旧版），写作开关不再有「默认」
- [修改] `BENCH_VARS` 只留 1 新版、2 旧版；新增 `benchOld`、`benchPrune`：旧组没写完的作品删掉并停掉，写完的保留但 `benchWorks` 不列
- 后台：`/yq` 的 `qwen38-` 模型也送 `QWEN_BASE`

## 2026-12-09 · 天玑 v2.46（规划模型换内容组自研模型）

`packages/web/site-template.html`：
- [修改] `YQ_PLAN` 改成 `yinye-v4`（原 `deepseek-v41-flash-uncensored`）；新增 `YQ_JUDGE` 保留原模型给测试台盲评 `benchJudge`
- [新增] `yqTok`：`yinye-` 模型的 `max_tokens` 多加 4000 给思考（实测审稿 1500 时思考占 921，答案被切）— `yqOnce`
- [修改] `YQ_WRITERS` 的 V4.1 换成内容组自研模型；写作开关的选项不显示 `yinye-` 模型名
- [新增] 测试台 `BENCH_VARS` E 组「写作改内容组自研模型」
- 后台（`cloudflare-worker` 分支）：`/yq/v1/chat/completions` 遇到 `yinye-` 模型改送 `QWEN_BASE`（用 `QWEN_KEY`），计点、退点、记录照旧

## 2026-12-09 · 天玑 v2.45（测试台文字）

- [修改] `viewBench` 说明与确认框改「使用账号的积分」；`BENCH_CASES` gl 名称拿掉「（星落同题）」。`TJ_VER` v2.45，`TJ_LOG` 加一条。

## 2026-12-09 · 天玑 v2.44（红线三修与测试台）

星落 12-08 专家模式测试反馈的三处，`packages/web/site-template.html`：

- [新增] `YQ_BODY`、`yqBody`：配对以「女女」「男男」开头且尺度不是点到为止，`yqRules` 后面接一段身体写法；`yqStripEcho` 一并清掉回显。
- [修正] `yqAdvice`：先用 `YQ_YES` 去掉「别停／不要停下／求你不要放开」，不自愿字眼只查 `sxHeatOf>=1` 的场次。
- [新增] `yqConsent`：`sxHeatOf>=2` 的场次在第一个 `SC_HOT` 前没有 `YQ_OK`（回吻、点头、可以吗、「要」等），给一条建议，最多 4 条。
- [修正] `yqDrive`：`yqDedupe` 把整集删光时保留 `yqClean` 原文，避免空集无限重写扣点。
- [新增] 测试台 `#/bench`（`viewBench`、`benchCreate`、`benchTick`、`benchScore`、`benchJudge`、`benchSummary`）：6 个内置故事 × 4 个对照组（A 现行、B 关身体规则、C 加可拍性与常识、D 写作 V4.1），程序指标加按 v2.1 的盲评；作品带 `bench` 旗标，`liveWorks` 不列出。对照用的开关 `W.benchOff`／`W.benchOn` 接在 `yqEpPrompt`、`yqBatchPrompt`、`yqBody`。
- [修改] `TJ_VER` v2.44，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-08 · 天玑 v2.43（上手指南：精品剧）

- [新增] `packages/web/guide/video/tianji-premium.mp4`（720×1280、30fps、28 秒，配乐沿用分镜图影片）与封面 `.jpg`：本机站用无头 Chrome 以《十景缎》实拍精品剧分页、作品卡、单集分钟、集数、写作模型、读小说进度、全剧季纲（季名为示意），ffmpeg 交叉淡入合成。
- [新增] `packages/web/guide/img/pr-*.jpg` 五张，`guide/index.html` 加 `#premium` 章节（五步、规格一览表、模型表）、起点「路线 C 从小说出发」，影片宽屏改三栏。
- [修正] 指南首屏与常见问题写的「10～80 集、每集 1～10 分钟」改成现在的上限（`TJ_CAP` 20 集 × 5 分钟，精品剧 10～15 分钟）。
- [修改] `TJ_VER` v2.43，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-08 · 天玑 v2.42（写作模型测试开关）

`packages/web/site-template.html`：
- [新增] `YQ_WRITERS`、`writerOf(W)`：作品设定 `W.writer` 为空走原规则（高尺度 `YQ_HOT`，其余 `YQ_WRITE`），可选 `deepseek-v41-flash-uncensored`、`deepseek-v4-flash-0731-abliterated`。逐集写稿、改写、整集重写、上架资料原本的 `heatOf(..)==='高尺度'?YQ_HOT:YQ_WRITE` 一律改用 `writerOf`。
- [新增] 作品卡 `wcardOpts.writer` 下拉（「写作：默认／V4.1／V4-0731」）。不进 `genReq`，中途换模型不会让作品重来。
- [修改] `TJ_VER` v2.42，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-08 · 天玑 v2.41（读小说节拍 JSON 容错）

v2.40 上线后失败卡显示原因：「Expected ':' after property name in JSON at position 107」，两次都停在读小说批次。模型把 `钩子：…` 写成 sum 后面另一个没有键的字串。`packages/web/site-template.html`：
- [修改] `parseJSON`：解析失败时用 `jsonFix` 把「值后面多出的无键字串」并进前一个值再解析；正常 JSON 不受影响。
- [新增] `novelSumParse`：节拍整份坏掉时用正则逐段抽 `n`/`sum` 与人物；`yqDrive` 读小说一批解析不了先重问一次，仍失败才报错（讯息带批次）。
- [修改] `novelSumPrompt`：写明钩子放在 sum 字串里、对白引号用「」。
- [修改] `TJ_VER` v2.41，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-08 · 天玑 v2.40（精品剧长篇读到一半失败的修正）

用户回报：《十景缎》（约 92 万字）设 10 集，多次显示「这次没写成」。`packages/web/site-template.html`：
- [修正] `genFail` 的「再写一次」：还没出大纲时原本 `updateGen(id,null)` 整个重来（重读全书约 23 批、重扣点）；改成有 `gen.novel/card/seasons` 就设回 `status:'outline'`，`yqDrive` 从 `novel.done` 接着读。
- [修正] `yqReadStream`：`delta.reasoning_content`／`reasoning` 也重置闲置计时；第一个字前等 240 秒（原 100 秒），长篇一批 40,000 字的提示词不再被当成断线。
- [新增] `genFailWhy`：失败卡显示原因（原始错误讯息前 120 字）与小说已读批数。
- [修改] `TJ_VER` v2.40，`TJ_LOG`、`TJ_DAILY` 各加一条。

## 2026-12-08 · 天玑 v2.39（精品剧分页：长篇分季、单集 10–15 分钟）

需求：40 万–200 万字的小说、单集 10–15 分钟的精品剧，放进新分页；用《十景缎》（约 92.7 万字）测试。`packages/web/site-template.html`：

- [新增] 剧本页对话框第四个分页「精品剧」（`CTABS` 的 `premium`）：贴上或选文件，全文存 IndexedDB `tianji-novels`（`nvPut` / `nvGet` / `nvHash`），对话框只存 `premRef`；作品卡 `W.mode='novel'`、`W.premium=true`、`W.novelRef`、预设 10 分钟与重度思考
- [新增] 单集 10–15 分钟：`wzMins` 精品剧上限 15，`PREM_MINS` 为作品卡选项；`yqSceneCount` 精品剧 13–20 场；`yqSrc` 原著摘录上限加倍；`premEst` 预估扣点显示在作品卡（《十景缎》10 集 × 15 分钟约 237 点，实测 246 次调用）
- [新增] 长篇分季（超过 40 万字，`isLong`）：切段约 320 段（`nvSegSize`）、每批读 4 万字（`NV_BATCH_LONG`）；读完排全剧季纲 `novelSeasonPrompt` / `novelFixSeasons`，存 `gen.seasons`；`novelBrief` / `NV_RULE` / `yqPlanPrompt` / `yqEnd` 只给本季段落，附季纲与前几季人物，不是最后一季结尾留下一季钩子
- [新增] 作品页「全剧季纲」面板与 `nvSeasonWork`：另开下一季作品，沿用 `gen.novel`、`gen.seasons` 与上一季人物（`prevCast`），不重读
- [修改] 「汇入小说」维持 2,000–400,000 字，超过就转存并切到「精品剧」；`hasRef` 的作品不显示旧表单的「编辑」
- [修正] 作品卡来源列、精品剧放入框的图示补上线条样式（原本显示成黑块）
- [新增] 版本说明 v2.39 — `TJ_VER`、`TJ_LOG`、`TJ_DAILY`

## 2026-12-08 · 天玑 v2.38（上传剧本、汇入小说也有作品卡）

用户回报：剧本页对话框只有「氛围写作」有作品卡设定，「上传剧本」「汇入小说」送出后直接跳新增作品页。`packages/web/site-template.html`：

- [修改] `bindChat` 的送出：上传剧本、汇入小说改为出作品卡（`srcCard_paste`、`srcCard_novel` 各存一份），设定由 `wzGuess` 依原文开头先猜、剧名由 `wzTitle` 抓；超过 40 万字的小说先挡下
- [修改] `wcardHtml` / `bindWcard`：有原文时显示「已放入剧本／小说 N 字」与「更换」，一句话故事选填，没写故事也能开写；开写存成作品（不标 vibe），作品卡记住作品 id
- [新增] `novelSrc`：改编流程的原文来源，小说用 `W.novel`、上传剧本用 `W.doc`（≥ 100 字）；`NV_RULE`、读原文提示词、等待画面依来源改字
- [新增] 版本说明 v2.38 — `TJ_VER`、`TJ_LOG`、`TJ_DAILY`

## 2026-12-08 · 天玑 v2.37（汇入小说直接改编剧本）

用户回报：汇入小说填完设定只会去资产库，找不到写剧本的入口；站内写剧本也不读小说正文。`packages/web/site-template.html`：

- [新增] 小说切段 `novelSegs`（约 2,500 字一段，优先切在章节标题前）、分批读小说 `novelBatches` / `novelSumPrompt`（每批 ≤ 24,000 字，写逐段节拍与人物），进度存在 `gen.novel`，中断后从没读完的批次接着读
- [新增] 汇入小说一律先写策划卡；`yqCardPrompt` / `yqPlanPrompt` 带原著人物与逐段节拍（`novelBrief`、`NV_RULE`），各集大纲多一个 `src` 段号，`novelFixSrc` 整理成按顺序、盖满全书
- [新增] `yqSrc`：逐集、分场、分批、改写提示词带上这一集的原著节拍与原文摘录（摘录上限 6,000 字）；审稿与修稿只带节拍
- [修改] `wzCreate`：汇入小说建好作品直接进 `#/script/v/<id>` 开写，不再跳资产库；按钮改为「开始改编剧本」
- [修改] `isScriptWork`：汇入小说的作品在剧本页显示「角色与剧情」＋「编辑」，分镜、资产库带回作品页 — `workHref`、`seedBoard`、分镜入口
- [修改] `genReq` 带小说指纹，换了小说就重新改编；等待画面显示读小说进度
- [新增] 版本说明 v2.37 — `TJ_VER`、`TJ_LOG`、`TJ_DAILY`

## 2026-12-07 · 天玑 v2.36（分镜进度）

用户回报：产出两场分镜后底部就停在「储存或去生成」，看起来像整集完成；集卡也看不出进度。`packages/web/site-template.html`：

- [新增] 集卡 `.vep-pg`：已有 AI 分镜的场次／全部真实场次与百分比，面板里每次 `drawFoot` 同步更新
- [修改] 面板步骤：第 2 步显示「产出分镜 n/N 场」，全部场次都有分镜才进第 3 步 — `drawFoot`
- [新增] 这一场已产出但还有没产出的场次时，主按钮为「下一场 x-y」（`data-next`），跳到下一个没产出的场次；场次条已产出的加 `.ok` 打勾
- [新增] 版本说明 v2.36 — `TJ_VER`、`TJ_LOG`、`TJ_DAILY`

## 2026-12-07 · 天玑 v2.35（导出分镜与资产清单）

外部评分报告（《请先敲门》12-07）指出导出包 E2–E20 分镜为空、资产清单是模板人名。`packages/web/site-template.html`：

- [修正] 导出 `分镜/第NN集.json` 的 `shots`：每个真实场次都输出；没有 AI 分镜的场次改用规则拆镜 `lyShots`，加 `draft:true`；场次时长按作品每集分钟数（原本固定 60 秒） — `exportFiles`
- [修正] 导出 `资产/资产清单.json`：人物与场景取自全剧正文 `epMat`，按出场集数排序；原本用开局随机名 `s.name`／`s.name2` 加「对手」 — `exportFiles`
- [新增] 版本说明 v2.35 — `TJ_VER`、`TJ_LOG`、`TJ_DAILY`

## 2026-12-04 · 天玑 v2.34（高尺度第 1 集就写到性爱）

`packages/web/site-template.html`：

- [修改] `YQ_LOVE['高尺度']`：每集一场写到性爱，第 1 集就要；只接吻、只脱衣不算
- [修改] `LOVE_PLAN` 改成看有没有性爱字眼，没有就在 love 后面补「照尺度写到性爱」
- [新增] `RL_SEX`（含「攀向高潮」「事后」「翻滚」「交叠」这类含蓄写法）；`loveOk` 改成要有一场 `RL_SEX` 或 `RL_IN`
- [修改] `hotFix` 不再走 `yqPatch`（篇幅上限 +5%／单场 1.15 倍，补不出整场性爱），改用 `yqNoteScenePrompt` 只重写最适合的一场，可以写长到两倍；拿回来那场要过 `loveOk` 才换
- 起因：v2.33 实测第 1 集只写到激吻、第 2 集到脱上衣，第 4 集才写到性爱

## 2026-12-04 · 天玑 v2.33（高尺度每集都有真正的亲密戏）

`packages/web/site-template.html`：

- [修改] `YQ_LOVE['高尺度']`：love 要写成接吻与身体亲密、照尺度写到性爱，贴近、对视、呼吸交错这类暧昧不算
- [新增] `LOVE_PLAN`：排完大纲，高尺度各集的 love 没有亲密字眼（只有暧昧）就补上「写成真正的亲密戏」
- [新增] `loveOk`、`yqWriteEpisode` 里的 `hotFix`：高尺度一集写完（`yqMustFix` 之后、`yqTrim` 之前）没有任何一场有吻或 `RL_LOVE`、`RL_IN`，就用 `yqPatch` 把最适合的一场补成完整的亲密戏
- [修正] `RL_LOVE` 补「剥掉…衣」
- 起因：实测高尺度 20 集，第 1、2 集大纲的 love 只排了扶腰、呼吸交错、鼻尖擦过额头，写出来没有亲密戏

## 2026-12-04 · 天玑 v2.32（亲密戏判断补词）

`packages/web/site-template.html`：

- [修正] `RL_LOVE` 补深吻、激吻、舔、娇喘、呻吟、抵达高潮、挺身而入、律动、赤裸、乳房、内衣、撕开衣服等；实测高尺度短剧第 10 集「校服被撕开…挺身而入」原本判成没有亲密戏而放行
- [修正] `yqRisk` 判断一场有没有亲密时先去掉「音乐提示」行，避免「高潮处爆发」这类配乐用语

## 2026-12-04 · 天玑 v2.31（检查前后标出没有波及）

`packages/web/site-template.html`：

- [修改] `impDraw`：`impScan` 前置扫描没命中任何场次时记 `I.none`，结果显示「没有波及」而不是「前后对得上」，跟模型检查后没问题分开

## 2026-12-04 · 天玑 v2.30（红线按场判断，对齐融合版修正后的三条红线）

`packages/web/site-template.html`：

- [修改] `yqRisk` 改成按场扫描（`sxScenes`）：同一场有亲密（`RL_LOVE`、`RL_IN`）时，学生、校服（`rlSchool`，回忆、照片、路人、明写成年的扮演或大学生放行）与血亲称谓（`RL_KIN`，继、养、无血缘说明 `RL_KIN_OK` 放行）才算硬红线；明写未成年年龄（`RL_AGE`，含中文数字，回忆句除外）与「未成年／幼女」等（`RL_MINOR`，否定句先去掉）任何地方都算
- [新增] 血亲补父女、母子、父子、母女、亲爸、亲妈、亲生父母子女；兽形（狼形、兽态、蛇尾…）20 字内接交合动作就拦，中间化为人形不算（`RL_BEAST`）；「进入她的房间」这类不算交合（`RL_NOTBODY`）
- [修改] `YQ_RISK` 只留政治人物与侵权两条，照旧用 `yqHits`；输出格式不变，`yqPatch` 等调用端不用改
- [修正] 原本「和狼…缠绵」会误挡「和狼族首领缠绵」，改成狼族、狼人、狼王不算
- 验证：融合版修正纪录里的例句 36 句（该拦、该放、跨场）全部判对

## 2026-12-03 · 天玑 v2.29（参考开阳融合版补 6 项，不加模型调用）

- [新增] 人物原声 `yqVoice`：第 3 集起从前几集抽主角（女主、男主、反派，最多 4 人）真正说出口的台词各一两句，排除 OS／心声，接在 `yqMust` 后 — `packages/web/site-template.html`
- [新增] 在场与知情 `YQ_SEE`：加进 `yqEpPrompt`、`yqBatchPrompt`；`yqSeeAdvice` 抓「电话里看见对方表情、手上东西」的台词，并入 `yqAdvice` 只给建议
- [新增] 亲密戏换地点 `yqLovePlaces`／`yqLoveLock`：从近三集场头找亲密戏用过的地点，加进分场、写稿提示，附戒备松动缓冲拍（点到为止不加）
- [新增] `yqTri`：台词行前误加的 △（人名是角色才拿）；`yqLoop`：同一行或 2–4 行接连重复只留一份（每行 8 字以上），在 `yqDedupe` 开头跑
- [修改] 改前集的检查前后：`impScan` 比对改前改后变了的句子，取少见的两字词找其他场次（命中 2 个以上，最多 8 场）当 `impPrompt` 的参考场；扫不到就不打模型，直接「前后对得上」

## 2026-12-03 · 天玑 v2.28（首集奖励）

- [新增] 后台 `POST /me/bonus`（`cloudflare-worker` 分支 `packages/worker/src/account.js`，`FIRST_EP_BONUS=50`）：一般帐号、`used_total>0` 才给；先 `INSERT … WHERE NOT EXISTS` 写 ledger「首集奖励」，写进去了才加点，所以只给一次。每日补点取较大值，奖励不会被补点盖掉
- [新增] 网页 `yqFirstBonus`：`yqDrive` 写完第 1 集就领一次，成功跳「第一集写好了，送你 50 点」并更新帐号面板 — `packages/web/site-template.html`

## 2026-12-03 · 天玑 v2.27（没点数先提示）

- [修改] `yqDrive` 开头：本机积分是 0 就先 `refreshMe()`，还是 0 就把作品设成 `err:'积分不足'`，不打模型；`genFail` 对积分不足写「积分用完，明天 0 点补满再写」；帐号面板「写一集 1 点」改「写一集约 5 点」（后台仍是每次调用 1 点，改成按集扣等迁到 XT 再做） — `packages/web/site-template.html`

## 2026-12-03 · 天玑 v2.26（积分用完的提示、少一次精简）

- [修正] 新号 50 点在 4 分半内用完（10 集 × 3 分钟写到第 9 集）：后台每次模型调用扣 1 点，一集 3 分钟约 4–7 次（分场、两批、作者要求、精简、场记本），作品页只显示「第 N 集没写成」。`gen.err` 是「积分不足」时，进度条改写「积分用完，第 N 集停在这里；明天 0 点补满再接着写」
- [修改] `yqTrim`：剧情字数超过上限 30% 才精简，只精简一轮（第二轮实测 705→705）

## 2026-12-03 · 天玑 v2.25（字数只算剧情）

- [修改] `yqWc`：字数不算场头、音乐提示、人名字卡、【】注记与空白；`yqTrim` 的判断与提示、作品表字数栏改用它；`yqEpPrompt`、`yqBatchPrompt`、`yqNotePrompt` 的字数要求加注 `YQ_WC_NOTE` — `packages/web/site-template.html`

## 2026-12-03 · 天玑 v2.24（剧本配色、字数）

- [新增] 剧本按用途上色：`sxHL(txt, col)` 分出场头、人名（`talkCols` 按 `cmKinds` 取 `TALK_COL`，同人物星图）、语气、台词、△ 动作、字卡、音乐提示、互动节点、【】注记；`HL_KEY` 图例放在氛围写作与标准版剧本页 — `packages/web/site-template.html`
- [修正] 字数超长：真模型测 1 分钟一集（上限 480 字）初稿 520–630 字，重度自检每次要求补交代、局部修加行，最后到 460–1,190 字，精简只删一成。改为：`YQ_LEAN` 加进审稿（不要求补交代、改法优先删改字）；`yqApplyEdits` 有长度上限（原长 +5%），补场退回时改后不得长过原场 15%；`yqTrim` 改说「要删掉约多少字」并给台词、动作行数上限，还超就再一轮（最多两轮）

## 2026-12-03 · 天玑 v2.23（场记本、审稿认得撒谎、局部修正）

- [新增] 场记本：`yqLogUpdate`（`YQ_PLAN`，每集一次，6 集以上、最后一集不跑）把物件、谁知道什么、能力与代价、规则、已发生事件存进 `d.logs[i]`；`yqLogText` 经 `yqMust` 带进写作、分场、批次写、审稿、照意见改、局部修 — `packages/web/site-template.html`
- [修改] 审稿：`YQ_LIE` 加进 `yqCheckPrompt`、`sxCheckPrompt`、`impPrompt`，角色故意撒谎、反话、试探不算矛盾；每条一句。真模型测试发现光靠提示词仍会把台词里的谎话报成矛盾，所以审稿多要一个 `line`（照抄出问题的那一行），`yqLieFilter` 把「那一行是人物台词、问题又是对不上／前文未交代」的拿掉（问题里引号内的字不算）；`yqPatchPrompt` 也写明只是人物嘴上的谎话就跳过
- [修改] 自动修正：`yqWriteEpisode` 的自检修正与 `yqRemakeEpisode` 的红线修正改走 `yqPatch`：先要「原行→改后」JSON 逐行替换（`yqApplyEdits`，原行须唯一、不改场头），失败退回 `yqNoteScenePrompt` 只换出问题的场，再失败留原稿；`yqFixPrompt` 不再使用

## 2026-12-03 · 天玑 v2.22（指南影片、年龄误判）

- [新增] 上手指南 `#storyboard`、`#edit` 两段图文；影片 `guide/video/tianji-storyboard.mp4`、`tianji-edit.mp4`（720×1280 直屏、30fps、H.264，片头卡、编号横幅、配乐与前两段同款）放进首屏 `.videos`，四段排 2×2，六张截图 `guide/img/sb-*.jpg`、`ed-*.jpg`；「从剧本走到成片」的分镜卡拿掉「开发中」，连到 `#storyboard` — `packages/web/guide/index.html`
- [修正] 手机版人物关系：`.cm-wrap` 在 ≤820px 改成 `minmax(0,1fr)`，不再被内容撑宽（改名列、改时代按钮超出屏幕）— `packages/web/site-template.html`
- [修正] `YQ_RISK` 未成年年龄：前面紧接数字或中文数字就不算（「三十二岁」原本会命中「十二岁」，手改存不了）— `packages/web/site-template.html`
- 影片用本机 Chrome 无头模式录：DevTools 协议送真实滑鼠事件、画游标与字幕，`Page.startScreencast` 收帧（360×640、2 倍像素），ffmpeg 编码并接上配乐；示范资料是测试员的三集作品。

## 2026-12-03 · 天玑 v2.21（测试报告第 2–6、8、9 点）

`packages/web/site-template.html`：
- [新增] 大纲亲密戏排法 `YQ_LOVE`：正常至少三分之一的集、第一场不晚于第 2 集；高尺度每集都有。大纲 JSON 多 `love`，存进 `outline[i].love`，经 `yqMust` 带进分场、写稿、审稿、改写；模型没排到就由 `yqDrive` 补（作者独家点子写了亲密戏安排就不补）。
- [修改] 换尺度不再重新随机标签：`bindWcard` 的 `keepTags` 只拿掉新尺度词表没有的，剩不到 2 个才 `retag`。
- [修改] 只换尺度（`genReq` 里 logline、audience、setting、episodes、chars_per_episode、theme、characters 都没变）：`viewVibeScript` 把旧的剧名、cast、rels、策划卡存进 `gen.keep`，`yqPlanPrompt(W,n,card,K)` 要求照用，`yqDrive` 产出后再覆盖一次。
- [新增] `yqClean`（拿掉「剧本：」「成人戏：」等标注行与前缀）、`yqDedupe`（字的两两组合相似度 ≥0.7 视为重复：跟上一集最后一场或同集前面的场次重复就删，场号重排）；`yqDrive` 每集写完套用。
- [修改] 带意见重写改用 `yqNoteRewrite`／`yqNoteScenePrompt`：模型只回涉及的场次，按场号换回，其他场原文不动；改后短于原场一半的不换；意见原句不进剧本。一场都没换成才算失败。
- [修正] 同一部作品同时重写多集：`REDO_Q` 排队一次一集，`REDO_N` 计数，全部跑完才重画页面（原本先完成的那集会重画页面，打断另一集）。
- [修正] 分镜历史记录：`lyPicks` 接受当前 AI 版本的手法，即使 `lyFit` 不符，旧版也能切回显示。

## 2026-12-02 · 天玑 v2.20（剧情对话标题、改这场、顶栏）

`packages/web/site-template.html`：
- [修正] `.ep .h` 可换行，集名 `min-width:7em`，手机上不再被按钮挤成直行。
- [修正] 场次标题 `.sc-ed+b.d` 留 72px 右边距，「改这场」不再盖字（手机上按钮常显示）。
- [修改] 顶栏用 `order` 排成：功能分页｜上手指南｜PRO｜帐号。手机：分页只显示文字、四个常驻；上手指南隐藏，改在帐号选单 `.acc-guide`；≤420px 拿掉「天玑」字样。

## 2026-12-02 · 天玑 v2.19（手机版分镜面板、顶栏、侧栏）

`packages/web/site-template.html`：
- [修正] 侧栏开合用 width 动画，过程中文字被挤成直行：`.pside>*{min-width:240px}`；手机改用 `transform` 滑入。
- [修改] ≤900px 分镜面板：播放区 `min(240px,62vw)`；`.pc-row` 说明换到第二行；`.vme-shots li` 手法／景别／秒数一行、内容第二行，秒数不换行。
- [修改] 手机顶栏 `.tb-seg` 只有当前分页显示文字（标签包进 `<span>`，加 `aria-label`）。

## 2026-12-02 · 天玑 v2.18（禁止游标、侧栏 PRO 标示）

`packages/web/site-template.html`：
- [修改] `.pc-row.no`、`.pc-opt.off` 游标改 `default`，不显示禁止标记。
- [修改] 专业版侧栏「作品」列表非标准版作品加 `pro:1`，跟标准版侧栏一样显示 PRO。

## 2026-12-02 · 天玑 v2.17（配乐、不对应就不能选、历史记录）

`packages/web/site-template.html`：
- [新增] `lyFit(x,k,mode)`：叙事版里，对话要有台词、冲突／打脸／情绪停留要有对应字眼，否则不能选；`lyPicks` 忽略不对应的旧选择。`paceMount` 的 `pick.fit`、`o.optOff`（分镜面板：非亲密场的「成人内容」开关停用）。
- [修改] `lyShotPrompt`：背景音乐开时要 `music`（一句配乐），关时把「音乐提示」行拿掉；成人内容开且是亲密场时加该条款。`lyShotParse` 回传 `music`；`lyPrompt`【分镜】每场加「配乐：」。
- [修改] 「看草稿」→「历史记录」：`c.shots[集][场].hist` 留前 5 版，可切回草稿或任一版（切过去会套回那版的手法）。`aiOf` 只认有 `list` 的；`keepShots` 一起存 `picks`；导出跳过没有 `list` 的场。
- [修改] 「去生成」→「去 XT 生成」。

## 2026-12-02 · 天玑 v2.16（镜头卡进分镜面板）

`packages/web/site-template.html`：
- [新增] `lyCardList`、`lyLook`、`lyCamCard`。
- [修改] `lyShotPrompt` 带画面卡（已选就照用，没选就请 AI 挑 1～3 张回 `look`）与镜头卡清单，`cam` 以卡名开头。`lyShotParse` 改回 `{list, look}`，每镜加 `card`。`max_tokens` 3000 → 6000。
- [修改] `openEp`：彩条上方 `.vme-look` 画面卡标签，AI 镜头的 `.cam` 改成按钮；点了开 `.ly-pop` 选卡。`keepShots` 一起存 `lu`。
- [修改] `lyPrompt` 不再输出全域【镜头】段，镜头卡已在【分镜】每一镜。
- [删除] 鹿影页「鹿影镜头卡」面板（`luT`／`luBox`）。

## 2026-12-02 · 天玑 v2.15（分镜减法）

`packages/web/site-template.html`：
- [修改] 展开一集时 `.vep-grid.has-open`，其他集卡变暗、去色。
- [删除] 集卡「编辑」（`data-sb`）、面板「在鹿影里打开」与播放区「去生成」（`data-gen`）、分镜侧栏的「鹿影」入口。鹿影页仍可从 SKILL 区进入。
- [修改] 镜头列表去掉左侧色条，改成手法名前的发光小圆点。

## 2026-12-02 · 天玑 v2.14（单选手法、场次彩条、三步引导）

`packages/web/site-template.html`：
- [修改] 一场一种手法：`lyRec` 只回 1 个，`lyPicks` 回 `[k]`，面板点行直接换。`lyShots` 改成主手法＋台词（对话，主手法是冲突时用冲突）＋一般动作。`lyShotPrompt` 写「主手法」与可搭配（叙事版：对话、动作；沉浸版：其他沉浸手法）；`lyShotParse` 清单同步。
- [修改] `paceMount`：有 `o.pick` 时不显示均镜；`o.strip` 取代示范剪辑条。面板的 `strip()` 画这一场的镜头（产出版优先，否则规则草稿），七星图式径向渐层＋光晕（`cmMix`），每镜都标秒数。
- [修改] 面板底部：`.vme-steps`（选手法 → 产出分镜 → 储存或去生成）＋ `.vme-act`。没产出时主按钮「产出分镜」；产出后「储存修改」，储存后「去生成」变主按钮。去生成＝触发 `exportXtasy`（下载导入包并开 XTASY）。产出结果记下当时手法 `k`，换手法后视为过期、回到草稿。
- [修改] XTASY 包 `分镜/第NN集.json` 加 `shots`（各场产出的分镜）与 `videoPrompt`（`lyPrompt`）。

## 2026-12-02 · 天玑 v2.13（台词辨识、AI 拆镜收紧）

`packages/web/site-template.html`：
- [修正] `lyRec`／`lyShots` 只认「名：「…」」带引号的台词，实际剧本多是「名（动作）：台词」没引号，导致对话手法不被推荐。新增 `LY_DLG`／`LY_NOTDLG`（排除出场人物、场景、字卡等栏位）。
- [修改] `lyShotPrompt`：沉浸版不再提供「动作」，改写明长镜头、不切碎。`lyShotParse(raw,x,c,i)`：手法不在清单时沉浸版改用第一个选中手法；每镜秒数夹回该手法区间。实测：亲密场原本回了一半 4 秒的「动作」镜。

## 2026-12-02 · 天玑 v2.12（AI 拆镜）

`packages/web/site-template.html`：
- [新增] `lyShotPrompt`（场次剧本 + 画幅、本场秒数、切镜规则、已选手法与秒数区间 → 要求回 `{"shots":[{k,size,cam,pic,line,d}]}`）、`lyShotParse`（手法不在清单就归「动作」，字段截长度，秒数夹 0.5～30）。走 `yqChat(YQ_PLAN, …, 3000)`，扣积分；没登录先开登录。
- [修改] `openEp` 拍摄建议：「AI 拆镜／AI 重拆」按钮、AI 标签、「看规则版」（删掉这一场的 AI 结果）。结果存 `c.shots[集][场号]`，拆好立刻写进 `asmW[wid].shots`（不等「储存修改」）。
- [修改] `lyCfg`／`lySave` 带 `shots`；`lyPrompt` 有 AI 分镜时加【分镜】段（每镜：景别｜机位运镜｜画面｜台词｜秒数）。

## 2026-12-02 · 天玑 v2.11（拍摄建议、人物轨收起）

`packages/web/site-template.html`：
- [新增] `lyShots(x,c,i)`：把一场逐行拆镜（规则式，不叫 AI）。台词行→对话（按 4.5 字／秒估时长，夹在区间内，过长拆成正打＋反打）；△ 动作行按 `LY_KW` 在已选手法里找冲突／打脸／情绪停留，选了交代时第一行与没有关键字的行当交代，其余标「动作」（时长取均镜区间）；沉浸版按已选手法轮替。有打脸时最后补一颗 3 秒反应镜。景别来自 `LY_SIZE`。
- [修改] `openEp`：面板加 `.vme-shots`（拍摄建议，跟着换场、换手法、改秒数重画）；人物轨超过 3 人先收起（`.vme-more`）。

## 2026-12-02 · 天玑 v2.10（分镜面板改成页内展开、分场手法）

`packages/web/site-template.html`：
- [修改] 分镜图 `openEp`：不再用 `openVm`，改成在被点集卡那一排后面插入 `.vep-open`（`grid-column:1/-1`），一次只开一集，再点同一集收起。人物轨移到场次条上面；画幅改成播放区左下的 `.vme-r` 只显示。底部「储存修改」（`lySave`）取代复制，未储存的改动收起就丢掉。
- [新增] `lyScenes`（切场，从 `openEp` 抽出）、`lySet`（这一场用叙事版或沉浸版）、`lyRec`（按台词数、冲突／打脸／情绪关键字推荐最多 2 种手法；沉浸版推荐多机位或主观视角 + 反应特写）、`lyPicks`（`c.picks[集][场号]`，没选过就用推荐）。
- [修改] `paceMount(el,c,onChange,o)`：`o.fixed` 画幅只显示、`o.noRatio` 不显示画幅、`o.pick` 手法高亮（推荐标签、其他变暗、点行切换）；成人内容／背景音乐开关移到最后。
- [修改] `lyCfg`：从作品进来时画幅一律跟 `W.ratio`；`picks` 存进 `asmW`。`lyPrompt(c,epTxt,epI)`：有场次时加【分场手法】段。

## 2026-12-02 · 天玑 v2.9（分镜面板、鹿影精简）

`packages/web/site-template.html`：
- [新增] `lyCfg`／`lySave`／`lyPrompt`：鹿影设定与组装抽成共用函数（原 `viewAssembler` 内的 `assemble`）。`paceMount(el,c,onChange)`：导演区（画幅、规则、成人内容／背景音乐开关、时长表、剪辑条），鹿影页与分镜面板共用。
- [新增] 分镜图分页 `openEp`：点整张集卡打开 `.vm-ep` 面板——播放区、场次时间轴（`sxScenes` 切场，时长按字数比例分配，`sxHeatOf`=2 标紫）、人物出场轨（场头第三栏，没有就 `epMat`）、导演设定（存进 `asmW`）、选中场次的资料与预计镜数、复制视频提示词。取代原 `openVid`／`openSeg`。
- [修改] `viewAssembler`：只剩「导演」「摄影」；拿掉「条款」页、「可补进各部分的条目」清单、输出栏的字数／风格／条款统计；删 `OPT_INFO`。

## 2026-12-02 · 天玑 v2.8（鹿影：导演／摄影／条款、切镜节奏）

`packages/web/site-template.html`：
- [新增] `PACE`（画幅基准 + 叙事版／沉浸版两套场景时长区间，数值集中在这里调）、`paceRatio`、`paceVal`、`paceBlock`（产生【切镜节奏】段落）、`paceStrip`（剪辑条示意）。
- [修改] `viewAssembler`：左栏分成「导演」（切镜节奏：画幅、规则、每类时长可改、恢复默认）、「摄影」（画风、镜头卡）、「条款」（可选条款、写法规则）。`st.pace={ratio,mode,ov}` 存进 `asm`／`asmW`；从作品进来时画幅取 `W.ratio`。打开「成人内容」条款且规则是叙事时，自动改成「叙事＋沉浸」。
- [修改] `assemble()`：在镜头卡之后、本集分镜之前加入 `paceBlock`。下载档名改为「鹿影视频提示词.txt」。

`.claude/skills/tianji-writing/SKILL.md`：加「切镜节奏」一节，数值与 `PACE` 一致。

## 2026-12-01 · 天玑 v2.7（返回上一页、标签变灰）

`packages/web/site-template.html`：
- [修改] 「返回」：新增 `PG_STACK`／`pgKey`／`pgTrack`，`route()` 记录走过的页面（`#/script/v/<id>/<tab>` 视为同一页，换分页的 `replaceState` 也会更新）；`.res-back a.pill` 的点击由 document 统一处理，有上一页就回去，没有才走按钮原本的 href。`backBar` 拿掉 inline `history.back()`。「储存并返回」仍先储存。
- [修改] 剧情标签 `tagChips`／`bindTags`：点 × 不再删除，改成放进 `W.hooksOff`（灰色、删除线、显示 +），再点一次用回；`W.hookAll` 保留原顺序；`retag` 重配后会剔除 `hooksOff`。`W.hooks` 仍只含在用的标签，下游不变。
- [修改] 侧栏与页面标题「天玑每日更新」→「更新记录」（内容仍是 `TJ_DAILY`）。

## 2026-12-01 · 天玑 v2.6（鹿影、视频 SKILL 去掉 6.0）

- [修改] `site-template.html`：「鹿影组装器」全站改名「鹿影」；组装页标题旁加「主模板原文」（#/e/6.0）、统一视觉风格旁加「画风写法」（#/e/6.5）。
- [修改] `NAV` 视频生成子分类：6.0 主模板→主模板、6.0 补丁→写法规则、画风块→画风、参考与示例→范例与平台；分镜侧栏只列写法规则与范例与平台（主模板、画风已在鹿影里）。侧栏「精选提示词」→「SKILL」。
- [修改] `ENTRIES`：显示用标题把「6.0」换成「主模板」（docs 原文不动）。
- [修改] `build.py` `FOLDERS`：四个视频分组的标签同步去掉 6.0。

## 2026-12-01 · 天玑 v2.5（SKILL、鹿影组装器、每日更新）

`packages/web/site-template.html`：
- [修改] 顶部导航「提示词」→「SKILL」；侧栏「全部提示词」→「全部 SKILL」。
- [删除] `viewList` 首页的 hero（标题、圆环、`composer()` 搜索区）与「全部提示词 N 条」「组装视频提示词」那一列；首页改成标题「SKILL 卡片」接分类卡片。分类页保留搜索。`bindComposer` 找不到 `#q` 就直接 update；首页进来先清掉搜索条件。
- [修改] 「6.0 组装器」全站改名「鹿影组装器」（侧栏、分镜首页按钮、功能搜索、组装器标题、风格页空状态）。
- [新增] `TJ_DAILY`：「更新记录」页（`#/changelog`）改显示「天玑每日更新」，从 2026-12-01 开始；原本的 `DATA.changelog`（提示词库 CHANGELOG.md）不再显示，档案保留。

## 2026-12-01 · 天玑 v2.4（鹿影镜头卡）

- [新增] `packages/web/luying/`：`build_luying.py` 从 Motion Prompt（showheyohtaki/motion-prompt，MIT）的 camera、camera2、photo、artstyle 四套 meta.json 产生 96 张卡（`cards.json`），附上游 `LICENSE-motion-prompt.txt`。脚本改写 `site-template.html` 里 `LUYING:BEGIN … LUYING:END` 的 `const LUYING`（含 MIT 声明），第二个参数给 skill 参考档路径就一起产生 Markdown。
- [新增] `viewAssembler`：「鹿影镜头卡」面板，画面／镜头两页，按组列卡；`st.lu` 存选到的卡 id，写进 `asm`／`asmW`。`assemble()` 把画面卡接在 {{STYLE}} 后（`画面：名称（意思）；…`），镜头卡另起【镜头】段落放在剧本前。
- [新增] tianji-writing skill：`references/luying-cards.md` 与 SKILL.md「鹿影镜头卡」一节。

## 2026-12-01 · 天玑 v2.3（剧本旁的关系小窗、星光拖尾）

`packages/web/site-template.html`：
- [新增] 剧本每集标题列「看关系」（`data-rel`）：`.scr` 外包 `#scrWrap`，打开时两栏并排，右栏 `#relPane` sticky；900px 以下改成底部浮窗，剧本加底部留白。
- [新增] `relDraw(hv)`：小窗用 `castSvg`，滑鼠移到人物（`svg.onmousemove` 找 `.cm-n`）就重画出关系标签并停转；点人物记 `CM_BACK[wid]={y,rel}` 后跳人物关系分页。
- [新增] `#vtBack`「看剧情」：只在人物关系分页且有 `CM_BACK` 时出现，回剧本、重开小窗、捲回原位置。剧本页上方的人名标签跳过去也会记位置。
- [新增] `cmTrail`、`.cm-spark`：四角星光拖尾（白、金、粉、蓝、紫），人物关系分页与小窗都用。

## 2026-12-01 · 天玑 v2.2（关系标签、取名多样）

`packages/web/site-template.html`：
- [修改] `castSvg`：关系字从 SVG text 改成 HTML `.cm-tag`（同 `.cm-sec button` 的标签样式），放在 `.cm-stage` 里绝对定位于对方气泡下方，太低改放上方；敌对用虚线框。
- [删除] 人物星图的滑鼠 star-fall 拖尾（热榜七星保留）。
- [新增] `yqNames`、`YQ_SURN`：策划卡（`yqCardPrompt` 那段）与无卡的 `yqPlanPrompt` 加【人名】段，列出要避开的熟姓熟名（含舟、屿、知夏这类新熟名），并每次随机给 8 个姓当参考；有策划卡时大纲沿用卡上人名，不加。

## 2026-12-01 · 天玑 v2.1（人物星图换成热榜七星样式）

`packages/web/site-template.html`：
- [修改] `castSvg`：气泡改用 SVG radialGradient（`cmg-<kind>`，亮点在 35%/30%）加 drop-shadow 发光；反派用淡白光。轨道线 88/135/205，viewBox 改 640×500。
- [新增] `cmLay`、`cmPos`：主角在中央，配角 ≤5 人在内圈（135），多的放外圈（205），内圈 60 秒、外圈 84 秒一圈。
- [新增] `cmSpin`、`CM_SPIN`：requestAnimationFrame 更新节点 transform 与连线端点；滑鼠移入 0.3 倍速，选了角色停转，prefers-reduced-motion 不转。
- [修改] `.cm-map`：背景与点点星空照 `.orbit-stage`；滑鼠移动有 star-fall 光点。

## 2026-12-01 · 天玑 v2.0（改时代或题材，另存新作品）

- [新增] 人物关系页图例右侧「改时代或题材」（作品写完才出现）：输入改法或点快捷词、可选保留人名 → `rmPlanPrompt`（`YQ_PLAN`）改大纲、人物、关系，集数与事件骨架、钩子、亲密戏所在集不变；整份结果先跑 `yqRisk`
- [新增] 原本／改后逐列对照（剧名、人物、每集），可重新改大纲 — `RM[作品]`、`rmDraw`
- [新增] 「另存新作品并开写」：复制作品，新 id、新剧名，`W.pitch` 换新梗概、`W.core` 前加改编方向，`genReq` 重算；新 `gen.data` 不带策划卡、版本、称呼、手改标记；`d.remake{from, change, map, src}`
- [新增] `yqDrive` 遇到 `d.remake.src[i]` 改用 `yqRemakeEpisode`：拿原剧本照新设定改写（`yqNotePrompt`），场次数与顺序不变，长度不到一半就当断线重试，碰硬红线先修；全部写完删掉 `src`
- [修改] 改写要求补上：原设定才有的物件（手机、大屏、U盘等）不能留；每场「音乐提示」行保留并照新设定改（实测一次两样都漏了）

## 2026-12-01 · 天玑 v1.9（连戏检查与跟着改）

- [新增] 手改存档后，该场下方出现「检查前后」；其他已手改的场点「已手改」也能叫出（改前未知时只送改后）— `IMP[作品]`、`impDraw`
- [新增] 检查 `impPrompt`（`YQ_PLAN`）：改前改后、各集大纲、同一批人物（含称呼）出场的其他场，后面的集优先，约 1.4 万字内；只要因这次修改而矛盾的场次，最多 5 条，场次号要对得上 `impIndex`
- [新增] 「跟着改」`impFixPrompt`：照尺度选写手模型，一次一场、逐场排队；只换那一场，场头不变；长度不到原本 40%、碰硬红线、场次已变就跳过；每场改前 `epHist`，纪录 kind `follow`
- 已手改的场次在结果里默认不勾
- [修改] 检查只列这次修改才造成的矛盾（不列原本就有的）；同一场多条合成一条，一场只改一次

## 2026-12-01 · 天玑 v1.8（称呼合并）

- [新增] `d.alias{角色:[称呼]}`；人物关系的出场、同场把称呼一起算，名字与称呼按长度先比先遮 — `castMap`
- [新增] 称呼建议 `aliasCands`：场头人物、台词说话人、「X总／阿X／小X」等叫法出现 2 次以上且只对得上一个角色（名的字优先，姓要唯一）；只叫名不叫姓（名出现次数扣掉全名）也会建议；每个角色最多 4 个
- [新增] 角色卡「称呼」：点虚线建议加入、「+ 加称呼」自己输入（2 字以上、不重复）、× 拿掉；点称呼开改名框，全剧改这个称呼（预览、撤销同改名）
- [修改] 改名遮挡 `rnGuard` 改成看所有角色名＋称呼（`rnNames`）；改名与快照都带 `alias`；改主名时提醒称呼不会跟着改
- 加、删称呼不记进 `d.edits`，不影响「撤销改名」

## 2026-12-01 · 天玑 v1.7（角色卡改名）

- [新增] 角色卡「改名」：输入即预览（剧本几处、哪几集、大纲与人物几处、上架资料几处，附两段上下文），按「全剧改名」一次替换 `d.eps`、`outline`、`cast`、`card`、`rels`、`logline`、`advice`、`hist` 与 `w.listing` — `rnPlan`、`rnApply`、`rnSplit`
- [新增] 包含旧名的其他角色名先遮住不改（`rnGuard`）；新名字有空格标点、与别的角色同名会挡下；与别名相似、剧本里本来就有新名字、作品卡写着旧名会提醒
- [新增] 「撤销改名」：存改名前的快照 `d.rnUndo`（不含 hist，hist 反向替换），只在最后一笔修改是改名时出现 — `rnUndo`
- [修改] 人物关系的选取状态存在 `CM_SEL[作品]`，重画后保留
- 作品卡 `W` 不改（改了 `genReq` 会变，整部重写）

## 2026-12-01 · 天玑 v1.6（逐场编辑、版本与撤销）

- [新增] 剧本逐场改：场次右上「改这场」→ 文字框直接改，存档后 `d.eps[e]` 以场重组（`sxScenes`），不花积分；改过的场标「已手改」（`d.hand['集-场']`）
- [新增] 手改存档前跑 `yqRisk`，碰硬红线不给存
- [新增] 每集版本 `d.hist[e]`：留最近 5 版（整集原文＋当时的手改标记），手改、照意见改、整集重写前都先存 — `epHist`、`epRestore`；集标题列「撤销」（回上一版）与「版本 N」（看旧版、还原；还原前也先存一版）
- [新增] 修改纪录 `d.edits`（at、集、场、kind：hand／ai／undo／restore），留最近 200 笔，给之后按角色统计用 — `epLog`
- [修改] 照意见改时，把手改过的场次号附在意见后，请 AI 原样保留
- 写作中或重写中不给逐场改（`yqDrive` 会用旧资料盖回去）
- 作品上云上限 900k 字元；每集 5 版以 20 集 × 5 分钟估约 200k，够用

## 2026-12-01 · 天玑 v1.5（人物关系星图）

- [新增] 作品页「人物关系」分页：主角居中、其余角色环绕（最多 8 个，其余列在下方），气泡大小＝出场场数，连线粗细＝同场次数，敌对虚线 — `castMap`、`castSvg`、`castCard`
- [新增] 角色配色：女主珊瑚、男主蓝、配角灰、反派墨黑、绿茶墨绿；两面角色（role 含两类，例如 男二/反派）用第二色勾边 — `cmKinds`、`CM_COL`
- [新增] 角色卡：人设（合并策划卡的外观、欲望、弱点、说话）、关系、出场列表；点出场跳到剧本那一场（场次加 id `sc{集}-{场}`，`sxHLScenes` 多一个参数）；剧本页上方人名可跳回角色卡
- [修改] 大纲 JSON 多交 `rels`（a、b、关系、foe），存进 `gen.data.rels`；role 可写绿茶或两类。旧作品没有 rels 就只画同场连线
- [修改] 全图默认只显示角色名（不显示场数与关系字）；点选才亮出该角色的连线与关系，无关角色变淡，再点或点空白处取消；没点选时右侧列角色名单 — `castSvg`、`castCard`
- [修改] rels 的 t 要求写真实关系（例如 塑料闺蜜），不写表面关系
- 出场与同场从场头人物数，不用 AI；长名字先比对再遮掉，避免「沈砚青舅舅」算到「沈砚青」

## 2026-12-01 · 天玑 v1.4（第二轮 AB 报告《零下二十度》）

- [新增] 尺度三色：点到为止＝绿色版、正常＝粉（情欲）、高尺度＝紫；选单名称 `HEAT_NAME`、简称 `HEAT_SHORT`，作品页规格列加尺度 `.hp`
- [新增] 剧本全文按场标颜色（普通白、情欲粉、高尺度紫），上方可切换只看一种并显示场数 — `sxScenes`、`sxHeatOf`、`sxHLScenes`、`.hl-tabs`；只看关键词，是提示，不改剧本
- [新增] 封面页（原创或二创、改造清单、尺度级别、规格、角色年龄、主要角色、梗概）— `coverText`；剧本页顶部可展开，导出附 `剧本/00-封面页.txt`
- [新增] 写作格式每场加一行「音乐提示」— `yqFormat`；导出另附 `剧本/配乐提示.txt`
- [修改] 组装器没打开「背景音乐」时，去掉剧本里的「音乐提示」行再组装 — `viewAssembler` 的 `assemble`

## 2026-11-26（天玑 v1.2，只在 tianji 分支与测试站）

### 写作 `packages/web/site-template.html`

- [修改] 篇幅改按每分钟 400 字（作品的 wpm 设定），独家点子写了「每集 X–Y 字」就照它，下限当目标、上限封顶；场数约每分钟一场，独家点子写了「不超过 N 场」就照它 — `yqLen`、`yqSceneCount`
- [修改] 独家点子带进策划卡、大纲、分场、逐场写稿、自检，冲突时以作者为准（底线除外）；分场时把跟本集有关的作者要求落到具体某场 — `yqAuthor`、`yqScenePrompt`
- [修改] 片名有填就照用；最后一集完整收尾、不留续季钩子 — `yqEnd`
- [新增] 大纲每集带「must」（作者要求落在这集的项目），写完由 `yqMustFix` 再对一次；超过上限由 `yqTrim` 精简一次
- [新增] 人名字卡由程序补在角色第一次出场的那一场（独家点子写「每集」就每集补） — `yqAddCards`；输出格式整理（去 # 号、多余空行） — `yqTidy`
- [新增] 「重写」可带修改意见，或先「AI 挑问题」再改 — `yqNotePrompt`
- [新增] 标准版「人物即剧本」完整台词每集加「重写」，带意见由 AI 改，改好的集存在 `s.edits`（跟 seed 绑定，整部重写就回到模板） — `sxNotePrompt`、`sxCheckPrompt`、`sxScriptBase`
- [修改] 底线：「正常」档放宽无血缘继亲、姻亲；「高尺度」照标签体系 v3 — `yqRules`
- [修改] 每集写完重画页面出错时，不再把写作标成失败 — `yqRefresh`
- [新增] 账户面板「版本说明」页（`#/version`）与版号 — `TJ_VER`、`TJ_LOG`

## 2026-11-25

### 上手指南 `packages/web`

- [修改] 两段教学视频换成带配乐的剪辑版（720×1280、30fps，约 2.4 MB / 3.5 MB），并移到指南首屏、「打开天玑开始写」按钮之前并排显示；原「看视频学」区块删除，次按钮改为「看图文教程」 — `packages/web/guide/index.html`、`packages/web/guide/video/`

- [新增] 上手指南静态页：图文教程（两条起点、氛围写作设定、资产库、提示词库、常见问题）＋ 两段竖屏教学视频（快速上手 26 秒、氛围写作 50 秒，720×1280）；截图 1600×1000 按原比例显示 — `packages/web/guide/`
- [新增] 顶栏在 PRO 开关与账户按钮之间加「上手指南」入口，链接到 `guide/`；760px 以下只显示图标 — `packages/web/site-template.html`
- [修改] `build.py site` 生成 `index.html` 后把 `guide/` 整个复制到 `site/guide/`，GitHub Pages 发布随之带上 — `packages/web/build.py`
- [修改] 同步发布站时一并复制 `guide/` 目录 — `.github/workflows/publish-site.yml`
- [新增] React 版顶栏同步加入「上手指南」入口与样式（React 版构建产物仍为单文件，上线前需另行带上 `guide/`）— `packages/web-react/src/app/Layout.tsx`、`packages/web-react/src/styles/legacy.css`

### GitLab dev 分支与首次合入（`outdoor/tianji`，项目 37）

- [新增] GitLab `dev` 分支：用 API 从合入 CI 文件前的 main `e2f3677` 创建，未设保护；创建未触发流水线
- [修改] `dfb48ef`、`2d68b5c`、`a45ecf8` 快进推送到 GitHub 与 GitLab 的 main；GitLab main 推送触发校验流水线 #5407，failed：作业实际标签为 `outdoor-verify`（Runner `outdoor-mr-verify`），镜像 `python:3.12-bookworm`，`policy`（15 项）与 `web` 通过，`worker` 因镜像里没有 npm 明确失败
- [新增] MR !1（main → dev，保留源分支）：MR 流水线 #5408 failed，原因同上；项目未开“流水线成功才能合并”，GitLab 判定可合并，按现有规则合入，合并提交 `37e45ab`
- 合入后 4 分钟内 dev 上没有流水线：dev 不是受保护分支，`.gitlab-ci.yml` 的 workflow 只对受保护分支的推送运行；项目 CI 配置路径仍为空（未切到 `devops/artifacts`），容器镜像库仍为 0 个，没有构建镜像

## 2026-11-24

基线：`a3541a4`（monorepo 改造后）。

### 后端 `packages/worker`

- [删除] 按 IP 的每日调用次数限制（`YQ_DAILY`、`YQ_COUNT`、`CF-Connecting-IP`）；写作接口只按登录积分计费 — `src/index.js`
- [新增] dotenv：启动时载入 `.env`，已有环境变量优先；新增 `.env.example`；`.env` 加入 `.gitignore` — `src/server.js`、`.env.example`、`.gitignore`
- [修改] CORS 来源白名单改由 `CORS_ALLOW_ORIGINS`（逗号分隔）读取，原写死的三个来源挪作默认值，设了变量即整组替换 — `src/config.js`、`src/index.js`
- [修改] 数据库由 Cloudflare D1（SQLite）迁到 PostgreSQL：改用 `pg` 连接池（`DATABASE_URL`）；SQL 全部改写（占位符 `$n`、`SUM(条件)` 改 `COUNT(*) FILTER`、`MAX` 改 `GREATEST`、`AUTOINCREMENT` 改 `BIGSERIAL`、`ORDER BY … NULLS LAST`）；bigint / numeric 按数字返回 — `src/db.js`、`src/account.js`
- [新增] 启动时自动建表，并新增索引 `yqlog_day`、`yqlog_at`、`ledger_uid`；不再每个请求检查建表（已被下方“迁移工具”条目取代）— `src/db.js`
- [修改] 键值储存 KV 迁到 PostgreSQL：热点、热词最新一批存 `snapshots` 表；长剧本任务存 `jobs` 表（结果保留 7 天、请求体保留 2 小时），服务每小时清理过期数据 — `src/store.js`、`src/index.js`、`src/server.js`
- [修改] 扣点、退点、补点改为事务并锁用户行（`SELECT … FOR UPDATE`），退点返回精确余额 — `src/account.js`
- [修改] 口令与密码（`X-Admin-Key`、`X-Job-Secret`、`X-Tianji-Code`）改为常量时间比较；登录 token 算法不变，已登录用户不掉线（已用旧算法互相验证） — `src/account.js`
- [删除] 写作上游写死的 90 秒超时（原为躲 Cloudflare 的 100 秒硬切）；新增可选 `UPSTREAM_TIMEOUT_MS`，默认不设 — `src/index.js`、`src/config.js`
- [删除] Cloudflare 专有内容：`wrangler.toml`、`wrangler` 依赖与 `dev` / `deploy` 脚本、D1 / KV 绑定、`ctx.waitUntil`、`.dev.vars` 与 `.wrangler` 的忽略项 — `packages/worker`、`.gitignore`
- [新增] Node HTTP 入口与适配层：`Request` / `Response` 适配、请求体上限 `MAX_BODY_BYTES`（默认 5MB，超出 413）、浏览器断开即中止上游请求、优雅退出；缺少 `DATABASE_URL` 或 `AUTH_SECRET` 时拒绝启动 — `src/server.js`、`src/http.js`
- [修改] 上游地址或密钥未配置时返回 503（原为请求上游失败后回 502） — `src/index.js`
- [新增] 集成测试 13 项（登录、扣点与退点、已去掉的限流、CORS、热点热词、后台、任务流转、请求体上限）；用 `TEST_DATABASE_URL` 指定测试库 — `test/api.test.js`
- [修改] `package.json`：`type: module`，脚本改为 `dev` / `start` / `test`，依赖 `dotenv`、`pg`；根目录删 `deploy:worker`、加 `start:worker`、`test:worker`；新增 `package-lock.json` — `package.json`、`packages/worker/package.json`

### 流式写作 `packages/worker`

背景：前端 11-24 起写作默认发 `stream: true`（提交 `bda418c`），该提交的后端部分只在 `cloudflare-worker` 分支的 Cloudflare 版里，这里移植到 Node 版。

- [新增] 写作代理支持流式响应：边收边转发；流结束才判成败，没收到结尾标记（`[DONE]` 或 `finish_reason`）就退点；浏览器中途断开立即取消上游请求，已收到结尾标记算成功、否则退点；每次请求只结算一次 — `src/index.js`
- [新增] 流式集成测试 4 项（边收边转发且首包先到、无结尾标记退点、上游中途断连退点、浏览器断开取消上游并退点），共 18 项；已用旧版对照验证这些用例能抓到缺口 — `test/api.test.js`
- [修改] `packages/worker/README.md` 路由表注明写作代理支持流式

### 数据库迁移 `packages/worker`

- [新增] 引入迁移工具 `node-pg-migrate`：纯 SQL 迁移文件放 `migrations/`，版本记录在 `pgmigrations` 表；单事务、失败整批回滚、带咨询锁并发安全（`--advisory-lock-mode wait`）— `package.json`、`migrations/`
- [新增] 初始迁移 `20261124073829054_init-schema.sql`：6 张表和 3 个索引，全部 `IF NOT EXISTS`，已有数据的旧库可直接接管；附回退段 — `migrations/`
- [删除] 启动时建表（`ensureSchema` 与写死的 `CREATE TABLE`）— `src/db.js`、`src/server.js`
- [修改] 启动时检查迁移：有未执行的迁移就拒绝启动并提示 `npm run migrate`，避免代码与表结构不一致 — `src/server.js`、`src/migrations.js`
- [新增] npm 脚本：`migrate`、`migrate:dry`、`migrate:status`（有待执行项时退出码 2）、`migrate:create`、`migrate:down`；根目录加 `migrate:worker`、`migrate:create:worker` — `package.json`、`packages/worker/package.json`、`scripts/migration-status.js`
- [修改] 测试改为用迁移建表，新增 2 项用例（迁移文件命名与 Up / Down 规范、执行后无待执行项且可重复执行），共 14 项 — `test/api.test.js`
- [修改] `packages/worker/README.md` 新增“数据库迁移”章节（命令、规则、上线顺序）；文档中“启动时自动建表”的说法改掉

### 容器镜像

- [新增] `Dockerfile`：三阶段构建（前端静态页、后端生产依赖、运行镜像），一个镜像包含 API 服务、数据库迁移、迁移状态检查和构建好的前端静态页；非 root 用户运行；构建参数 `TIANJI_API_BASE`、`GIT_SHA`、`VERSION` — `Dockerfile`
- [新增] 入口分发脚本，子命令 `server`（默认）、`migrate`、`migrate:dry`、`migrate:status`，其余命令原样透传 — `docker/entrypoint.sh`
- [新增] `.dockerignore`：排除 `.git`、`node_modules`、`.env`、本地构建产物；提示词 `*.md` 是前端构建的输入，不排除 — `.dockerignore`
- [修改] 有未执行迁移而拒绝启动时的提示，同时给出本地与镜像两种执行方式 — `src/server.js`
- [修改] `packages/worker/README.md` 新增“容器镜像”章节

### 前端 `packages/web`

- [修改] 后端地址由写死的 `workers.dev` 地址改为建置时环境变量 `TIANJI_API_BASE`（留空表示同源，末尾斜杠自动去掉）— `site-template.html`、`build.py`
- [修改] `pages.yml`、`publish-site.yml` 建置时传入仓库变量 `TIANJI_API_BASE` — `.github/workflows`
- [修改] 重试说明注释去掉 524 状态码 — `site-template.html`

> ⚠️ 发布前需在 `acc2023156/drama-prompt-library` 仓库设置变量 `TIANJI_API_BASE`，否则下次发布的网页会请求同源地址。

### 文档

- [修改] `packages/worker/README.md` 重写（运行方式、环境变量、测试）；`README.md` 与 `build.py` 中 `packages/worker` 的描述去掉 Cloudflare
- [新增] 本文件 `CHANGELOG-dev.md`
- [修改] 根目录的 `sources.md`（提示词来源与许可附录）移到 `docs/sources.md`，用 `git mv` 保留历史；同步更新引用：`_meta/manifest.json` 的附录路径（`build.py all` 依赖）、`build.py` 生成 README 的链接文字、`README.md`、`split.py` 的输出路径。已验证 `build.py all` 输出与移动前逐字节一致
- [新增] `docs/README.md`：docs 目录索引
- [修改] 提示词内容目录 `01-outline`、`02-adaptation`、`03-revision`、`06-video`、`07-compliance`、`archive`（共 101 个文件）移到 `docs/` 下，用 `git mv` 保留历史；`_meta`、`data` 仍在根目录
- [修改] `build.py`：新增 `DOCS` 基准目录，6.0 模板、画风块、条目、`patches` 列表都从 `docs/` 读取；网站路由用的逻辑目录键（`01-outline` 等）不变，README 生成器里的路径文字同步更新 — `packages/web/build.py`
- [修改] `_meta/manifest.json` 的 90 条条目路径加 `docs/` 前缀；一次性拆分脚本 `split.py` 同步改为写入 `docs/`
- [修改] 网站条目详情页显示的文件路径带 `docs/` 前缀（页面其余内容不变）
- [修改] 生成的 `README.md` 里陈旧的 `npm run deploy:worker` 改为当前可用的脚本；`docs/README.md` 补全目录索引
- 验证：`build.py all`、`video`（含成人内容条款）、`patches`、`site` 的输出与移动前一致（仅路径前缀不同）；README 94 个相对链接全部有效；镜像构建通过

### 后端重构：TypeScript + Hono + Prisma + Zod `packages/worker`

对外接口（路由、请求头、状态码、JSON 结构、积分规则、流式扣点退点）保持不变，原 18 项集成测试原样通过；有意的行为变化单列在本节末尾。

- [新增] TypeScript 严格模式（`strict`、`noUncheckedIndexedAccess`）：`tsconfig.json`（类型检查，含测试）、`tsconfig.build.json`（编译到 `dist/`）— `packages/worker`
- [修改] 路由与中间件改用 Hono + `@hono/node-server`：`src/app.ts` 的 `createApp({ cfg, prisma })` 挂载 `src/routes/` 下按领域拆分的 `account`、`admin`、`feeds`、`jobs`、`yq`、`models`；启动入口 `src/server.ts`（dotenv、配置校验、迁移检查、定时清理、优雅退出）
- [修改] CORS 改用 `hono/cors`，语义不变（白名单内回显来源，否则回第一个白名单项；暴露 `X-Points`；预检 204）— `src/app.ts`
- [修改] 请求体上限 `MAX_BODY_BYTES`：`Content-Length` 已超限时直接回 413 且不读请求体，分块上传交给 `hono/body-limit`；超限后 keep-alive 连接仍可复用（直接用 `bodyLimit` 会让 node-server 在 500ms 后强关该连接，客户端复用时 ECONNRESET，已加回归用例）— `src/app.ts`
- [修改] HEAD 请求：hono 默认用 GET 路由应答 HEAD，这里改回旧版的精确匹配，只有 `/`、`/me` 应答 HEAD，其余回 404 — `src/app.ts`
- [新增] 统一响应与错误处理：JSON 响应默认 `Cache-Control: no-store`（`/hot`、`/words` 为 `max-age=300`）；`HttpError`、Zod 校验失败、畸形 JSON、未知异常统一输出 `{error: 文本}`，旧版错误文本全部保留 — `src/lib/http.ts`、`src/lib/validate.ts`、`src/app.ts`
- [新增] Zod 校验：环境变量（非法 URL、非法数字拒绝启动，空值用默认）；各路由的路径参数、查询参数、JSON 请求体（`@hono/zod-validator` + `readJson`）。JSON 请求体不看 `Content-Type`，与旧版一致；热点、热词推送字段缺失或类型不对时给默认值，不整批拒收 — `src/config.ts`、`src/routes/*`
- [修改] 数据访问改用 Prisma 7.10.1（`@prisma/client`、`@prisma/adapter-pg`、`prisma` 三者固定同一版本）：BIGINT 时间戳对外一律转 number；扣点、退点用 `$transaction` + `SELECT … FOR UPDATE` 锁用户行，退点返回精确余额；后台统计（`FILTER`、`GREATEST`）用参数化的 `$queryRaw` 标签模板 — `src/lib/db.ts`、`src/lib/points.ts`、`src/lib/store.ts`、`src/routes/admin.ts`
- [修改] 流式写作移植到 Hono：边收边转发、流结束才判成败、无结尾标记退点、浏览器断开取消上游、每次请求只结算一次；实测 `@hono/node-server` 在客户端断开时会触发 `c.req.raw.signal` 的 abort 与响应流的 cancel — `src/routes/yq.ts`
- [修改] 迁移工具由 node-pg-migrate 换成 Prisma Migrate：`prisma/schema.prisma` 为表结构唯一来源，初始迁移 `prisma/migrations/20261124100000_init`；部分列收紧为 NOT NULL — `prisma/`、`prisma.config.ts`
- [修改] 启动时的迁移检查改为对照 `prisma/migrations/` 与 `_prisma_migrations` 表（`finished_at` 非空且未回滚才算已执行），有待执行项拒绝启动，提示本地与镜像两种命令 — `src/lib/migrations.ts`、`src/server.ts`
- [修改] npm 脚本：`build`（prisma generate + tsc）、`dev`（tsx watch）、`start`（node dist/server.js）、`test`、`typecheck`、`migrate`、`migrate:dev`、`migrate:status`、`prisma:generate`；`dev`、`test`、`typecheck` 前自动 `prisma generate`。根目录新增 `build:worker`、`typecheck:worker`、`migrate:dev:worker`，删除 `migrate:create:worker` — `package.json`、`packages/worker/package.json`
- [修改] 依赖：新增 hono、`@hono/node-server`、`@hono/zod-validator`、zod、Prisma 三件套，开发依赖 typescript、tsx、`@types/node`；移除 pg、node-pg-migrate — `packages/worker/package.json`、`package-lock.json`
- [修改] 测试改写为 TypeScript（`node --import tsx --test`），原 18 项断言不变（两项迁移用例改为检查 Prisma 迁移目录与 `migrate deploy` 重复执行无副作用）；新增 5 项：环境变量校验、请求校验（畸形 JSON、手机号、后台参数、作品请求体）、热点热词宽容解析、未知路径 404 与错误响应头、请求体超限（分块 413、连接复用），共 23 项 — `test/api.test.ts`
- [删除] 旧 JS 源码 `src/index.js`、`account.js`、`store.js`、`server.js`、`http.js`、`db.js`、`config.js`、`migrations.js`；node-pg-migrate 的 `migrations/` 与 `scripts/migration-status.js`；旧测试 `test/api.test.js`
- [新增] `.gitignore` 忽略 `packages/worker/src/generated/`（prisma generate 产物）与 `packages/worker/dist/`；`.dockerignore` 同步排除
- [修改] `Dockerfile` 改为四阶段：前端静态页、编译（全部依赖 + prisma generate + tsc）、生产依赖（含 prisma CLI 与 schema-engine）、运行镜像；运行镜像装 `openssl`（schema-engine 需要）、含 `dist/`、`prisma/`、`prisma.config.ts`，不含 TypeScript 源码；设 `CHECKPOINT_DISABLE=1`；保留构建参数 `TIANJI_API_BASE`、`GIT_SHA`、`VERSION` 与 `/app/site`，仍以 `node` 用户运行 — `Dockerfile`
- [修改] 入口子命令：`server` 改为 `node dist/server.js`，`migrate` 改为 `prisma migrate deploy`，`migrate:status` 改为 `prisma migrate status`（有待执行时退出码 1）；其余原样透传 — `docker/entrypoint.sh`
- [删除] `migrate:dry`（npm 脚本与镜像子命令）
- [修改] `packages/worker/README.md` 重写技术栈、目录、迁移、接管旧开发库、镜像、测试章节；`build.py` 生成 README 时对 `packages/worker` 的描述改为 TypeScript + Hono + Prisma + PostgreSQL，并重新生成 `README.md` — `packages/worker/README.md`、`packages/web/build.py`、`README.md`
- 验证：类型检查通过；集成测试 23 项全过（连续 8 次）；去掉流式结算逻辑后 3 个流式失败用例全部失败；Docker 实测构建、未迁移拒绝启动（退出码 1）、`migrate`、`migrate:status`、两个 `migrate` 容器并发、`GET /` 与登录、`docker stop` 0.19 秒退出码 0、缺 `AUTH_SECRET` 拒绝启动；node-pg-migrate 建过的旧库按 README 步骤接管，数据保留

有意的行为变化：

- 未知路径统一回 404 `{error: "not found"}`（旧版对未匹配路径会先做来源与通行码检查，常回 401 `bad access code`；`/admin/` 下未知路径旧版会回 400 `bad json`）
- `POST /works/:id` 的请求体必须是 JSON 对象，否则 400 `work must be a JSON object`；`POST /jobs` 同样要求对象，否则 400 `job must be a JSON object`（旧版对字符串、数字、`null` 会 500，对数组会建出请求体为 `[]` 的任务）
- 移除 `migrate:dry`
- 数据库列收紧为 NOT NULL（`users`、`works`、`yqlog`、`ledger`、`snapshots` 的业务列）
- 环境变量写了非法值（如 `PORT=abc`、`MAX_BODY_BYTES=-1`、`YQ_BASE` 不是完整 URL）时拒绝启动（旧版静默回退默认值）
- 请求体为 JSON `null` 等非对象时，`/auth/login`、`/admin/points`、`/admin/role`、`/hot/push`、`/words/push` 回 400 或按默认值处理（旧版抛异常回 500）

其他细微差异（不影响浏览器 CORS 判定与现有调用方，已逐条核对）：

- CORS 的 `Access-Control-Allow-Methods`、`Allow-Headers`、`Max-Age` 只出现在预检响应里（旧版每个响应都带）；`Allow-Methods` 写法为 `GET,POST,DELETE,OPTIONS`（无空格）
- 旧版不带 CORS 头的响应（热点热词推送、任务回报、413、500）现在也带 CORS 与 `Vary` 头；413、500 响应带 `Cache-Control: no-store`
- 热点热词推送字段类型不对时归一为默认值：如 `score` 为字符串 `"8"` 存为数字 8（旧版原样存字符串），`cat` 等非字符串存为空串，`ideas` 非数组存为空数组
- 路径参数按 URL 解码后校验（如 `/works/%41` 视为 id `A`；旧版按原始路径匹配，回 404）

### 前端 React 重构 P0：脚手架与构建链路 `packages/web-react`

方案见 Obsidian `plans/web-react/`；旧页面与发布链路不变，本节只新增新包与校验。

- [新增] `build.py data [-o 文件]` 子命令：输出网页内嵌的内容数据 JSON；`build_site` 里组装数据的部分抽成 `site_data()`，`site`、`all`、`video`（含 `--option 成人内容`）、`patches`、`index` 的输出与改前逐字节一致 — `packages/web/build.py`
- [新增] workspace 包 `@tianji/web-react`：Vite 8.3.8、React 19.3.1、TypeScript 7.0.2、`@vitejs/plugin-react` 6.3.0、`vite-plugin-singlefile` 2.3.4，产物为 `dist/` 下唯一的 `index.html`；`src/main.tsx` 目前只渲染构建信息占位 — `packages/web-react/package.json`、`vite.config.ts`、`tsconfig.json`、`index.html`、`src/main.tsx`
- [新增] Vite 插件 `tjInject`：构建与 dev 时把数据 JSON 与 `TIANJI_API_BASE`（去尾部斜杠、留空同源）写进 `index.html`；数据取自 `TJ_DATA` 文件或现调 `build.py data`；`<` 一律转义为 `\u003c` — `plugins/tj-inject.ts`、`plugins/load-data.ts`、`src/data.ts`
- [新增] 构建后校验脚本：只有 `index.html`、JS/CSS 内联、内嵌数据与 `build.py data` 深度相等、`TJ_API_BASE` 与环境变量规范化结果一致 — `scripts/check-dist.mjs`
- [新增] 旧实现抽取器：用 acorn 从 `site-template.html`（只读）抽出顶层函数与常量，在 `node:vm` 中运行；`parse()` 冒烟对照 14 项、注入函数单测 9 项（vitest 5.1.1）— `tests/parity/legacy.ts`、`tests/parity/parse.test.ts`、`tests/unit/inject.test.ts`
- [新增] 只构建不发布的工作流：push main、pull_request 时安装 web-react 依赖、类型检查、测试、构建、校验产物；不用密钥，不限定仓库（与 `pages.yml`、`publish-site.yml` 不同，它不发布，需要在每个副本上都能校验）— `.github/workflows/web-react-build.yml`
- [修改] 根目录新增脚本 `build:web-react`、`dev:web-react`、`test:web-react`、`typecheck:web-react`；`package-lock.json` 只新增 web-react 的依赖，已有包版本不变 — `package.json`、`package-lock.json`
- [修改] `.gitignore` 忽略 `packages/web-react/dist/` — `.gitignore`
- [新增] 包说明 — `packages/web-react/README.md`
- 验证：`Dockerfile` 不改，加入新 workspace 后镜像构建通过，镜像 ID 与改前相同；缺 `DATABASE_URL`、`AUTH_SECRET` 时 `server` 仍拒绝启动（退出码 1）

### 前端 React 重构 P1-B：领域纯函数迁移 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `aa38d84`（该文件最后改动提交 `1cf6f6c`）；追平之后的改动不在本节范围。

- [新增] 领域层 `src/domain/`：旧页面的纯函数迁成带类型的 TypeScript 模块，不依赖 DOM、localStorage、网络、时间与全局变量；随机源与时间一律作显式参数（随机源默认 `Math.random`）— `src/domain/*.ts`
- [新增] 作品设定：`WZ_DEF`、`wzEps`、`wzMins`、`wzScore`、`wzTitle`、`wzNeeds`、`wzSettings`、`wzPrompt`、`wzDupCheck`、`wzRollTitle`、`wzGuess`；`wzSaveWork` 与 `wzSeedAssets` 的纯逻辑拆为 `wzBuildWork`、`wzSeedAssets` — `src/domain/wz.ts`
- [新增] 标准版：`sxOutline`、`sxPrompt`、`sxRng`、`sxScript`、`sxScriptText`、`sxHL`、`pick`；`sxSaveWork` 的纯逻辑拆为 `sxBuildWork` — `src/domain/sx.ts`
- [新增] 氛围写作与风格：`vibeLeads`、`vibeSx`、`vibeData`、`epMat`、`styleList`、`asmGenreStyle`、`assemble`（旧 `viewAssembler` 内的闭包，改为显式传入 core 数据）— `src/domain/vibe.ts`、`styles.ts`、`assembler.ts`
- [新增] 写作提示词：`heatOf`、`depthOf`、`cardText`、`parseJSON`、全部 `yq*Prompt`；`genReq`、`genParse`、`updateGen` 的纯逻辑 `applyGenPatch`；写作请求、重试、流式、驱动循环不迁移，留给写作引擎任务 — `src/domain/yq.ts`、`gen.ts`
- [新增] 上架资料：`kwOk`、`KW_STOP`、`KW_BLOCK`、`KW_RAW`、`listingPrompt`、`listingClean`、`lstDay`、`listingText`；`listingSources` 的拉取不迁移 — `src/domain/listing.ts`
- [新增] 提示词库与作品列表：`cmpId`、`firstCode`、`usage`、`licClass`、`makeLib`（旧 `lib`）、`filtered`、`liveWorks`、`purgeTrash` 的筛选逻辑、`workHref`、`workType`、`esc`、`nfmt` — `src/domain/library.ts`、`prompts-filter.ts`、`works.ts`、`text.ts`
- [新增] 云同步合并规则：`workHash`、`mergeCloudWorks`（旧 `cloudPull` 的合并）、`pendingPush`（旧 `cloudPush` 的筛选）— `src/domain/sync.ts`
- [修改] 旧函数读全局状态处改为显式参数：`wzPrompt` 与 `sxPrompt` 的 `lib`、`wzDupCheck` 的未删除作品列表、`filtered` 的筛选条件 `state`、`styleList` 的 core 画风与条目表和自定义画风、`assemble` 的 core 数据与当前选择、`purgeTrash` 与各 `*Build*` 函数的当前时间与作品列表
- [新增] 新旧对照测试 106 项（含 3 项元测试），覆盖约 19,300 次新旧输出比较：同一输入分别调用旧实现（抽取器）与新实现并要求深度相等，含边界值与异常结构；随机函数在旧页面 vm 内替换 `Math.random` 为循环序列、新实现传入同序列，时间固定；`cloudPull` 与 `cloudPush` 在旧页面里打桩 `api` 后运行，比较写回结果、推送序列与指纹；元测试检查每个导出都有对照用例，且领域层不触碰 DOM、存储、网络、时钟与全局随机源 — `tests/parity/domain*.test.ts`
- 验证：`kwOk` 对空值原样返回空值（不是 `false`），对照测试发现后按旧行为保持；对 29 处人为改动（改阈值、改文案、改正则、改排序）逐一运行，全部被测试发现

### 前端 React 重构 P1-A：外壳、存储层、路由与占位页 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `aa38d84`（该文件最后改动提交 `1cf6f6c`）；追平之后的改动不在本节范围。

- [新增] 存储层：18 个 `pl.*` 键的类型表、`get` / `set` / `remove`，键名、JSON 格式、读失败为 `null`、写 `null` 存字符串 `null` 与旧 `store()` 一致；写 `works` 触发推送钩子（旧 `window.cloudPush`）；`subscribe` 与 `useStored`（`useSyncExternalStore`）同页写入与其他标签页 `storage` 事件都通知；`readWorksRaw` / `writeWorksRaw` 供云同步绕过钩子；`sessionStorage.tjAdmin` 读写；`isPro` — `src/lib/storage.ts`
- [新增] 请求层：`api`（Bearer、401 登出、`noLogout`、非 2xx 抛带 `status` 的错误）、`adminApi`（`X-Admin-Key`）、`tjApi`、`yqPost`（写作接口的请求头与 `X-Points` 积分回写，网络失败抛可重试错误）、`getPublic`（/hot、/words）、`?k=` 通行码入库；后端地址读 `window.TJ_API_BASE` — `src/lib/api.ts`、`src/lib/auth.ts`
- [修改] 与旧页面的一处差异：后端 `error` 字段为对象（如 Zod 校验）时取其 `message`，旧页面会显示 `[object Object]`；字符串错误行为不变 — `src/lib/api.ts`
- [新增] 通用工具：`toast`、`copyText`、`saveBlob`、`saveText`、`makeZip` / `zipCrc`、hash 状态与 `refreshRoute` / `replaceHash` / `replaceStateHash`、导航覆盖 `setNavRoute`（作品页带 vibe 上下文画侧栏）、侧栏 `setPanel`、账户面板 `setAccount` / `openLogin`、提示词目录 `NAV` 与内容索引 — `src/lib/*.ts`
- [新增] 路由：`parseRoute` 逐行移植旧 `parse()`（不用 react-router），作品与提示词查找改为参数；`RouteView` 按旧 `route()` 顺序分派 14 类路由，含 PRO / 标准版切换；每次 `hashchange`（含合成事件）重新挂载页面 — `src/app/routes.ts`、`RouteView.tsx`、`useRoute.ts`、`App.tsx`
- [新增] 外壳：顶栏（四大功能高亮、PRO 开关）、侧栏四套目录与作品子目录、目录按钮、账户面板（未登录表单、登录、登出、积分与不限、升级跳会员页、Esc 与点外部关闭）、返回按钮对齐、换页滚到顶、手机收起侧栏；沿用旧 CSS 类名与元素 id — `src/app/Layout.tsx`、`Nav.tsx`、`nav-data.ts`、`Account.tsx`
- [新增] 云同步与启动：`cloudPull`、`cloudPush`、`purgeTrash` 的存储读写、请求与时序（合并、指纹、过期判定复用 `src/domain/sync.ts`、`works.ts`）；`doLogin`、`refreshMe`、`logout`；启动顺序同旧页面（通行码 → /me → /works → 清理回收站）— `src/app/cloud.ts`、`session.ts`、`boot.ts`
- [新增] 通用组件：`Icon`（旧 ICONS 运行结果，重复键取后者）、`StepNum`、`BackBar`（含“储存并返回”）、`Toast`、`CopyButton`、`TextModal`（旧 `showModal`）、`Markdown`（旧 `renderMd`，有 `window.marked` 时渲染，否则原文）、`NotImplemented` — `src/components/*`
- [新增] 旧 CSS 原样迁入（第 12–991 行，980 行，96,834 字节），未改写未拆分 — `src/styles/legacy.css`
- [新增] 17 个功能占位页（各任务包 feature 目录内，导出页面组件与 props 类型）— `src/features/**`
- [修改] 入口改为挂载 `App`、引入 `legacy.css`、调用启动副作用 — `src/main.tsx`
- [新增] 测试 235 项：路由对照 186 个 hash（58 个 14 类与边界用例、模板全部 23 个字面量链接、90 条提示词与 15 个目录链接）与旧 `parse()` 逐字段相等；旧 `drawNav`、`drawAccount` 在旧页面 vm 里放最小 document 实跑，与新组件服务端渲染按结构比较（3 种存储 × 24 个路由、作品页上下文、5 种登录态）；18 个键写出原文与旧 `store()` 逐字节相等、键集合与模板全部 `store(字面量)` 调用一致；ICONS、NAV、FUNCS、资产目录、`makeZip` 字节对照；存储钩子、跨标签页通知、请求层、云同步时序（fake timers）、路由分派单测 — `tests/parity/shell.test.ts`、`lib.test.ts`、`html.ts`、`tests/unit/*.test.ts`
- 验证：`vite build` 产物仍只有 `index.html`，`check:dist` 通过；浏览器串行对照（同源共用 localStorage，旧页面写入种子）14 个路由中 12 个顶栏、侧栏、PRO 开关、侧栏收起、logo 高亮、积分显示与旧页面一致，其余 2 个（`#/script/v/…`、`#/storyboard`）的差异来自旧作品页与分镜入口自身的重画与跳转，归 P5-B、P2-B；新页面控制台无报错

### 前端 React 重构 P0 补充：字体、marked 与组件测试基础设施 `packages/web-react`

- [修改] `index.html` 补上旧页面的 Google Fonts 三行（两行 `preconnect` 加 Inter、Noto Sans SC 样式表，原样取自 `site-template.html`），不再回落系统字体 — `packages/web-react/index.html`
- [修改] `check:dist` 放行 `fonts.googleapis.com` 的样式表外链，其余外链样式表与带 `src` 的脚本仍判失败（已用多一个外链的产物验证会失败）— `packages/web-react/scripts/check-dist.mjs`
- [新增] 依赖 `marked` 12.0.2（固定，不加 `^`），与旧页面 CDN 的 `marked@12.0.2` 同版本；CDN 文件与 npm 包内 `marked.min.js` 字节相同，ESM 与 UMD 对 99 篇内容输出相同；README 写明用法约定，Markdown 组件仍由 P2-A 接入 — `packages/web-react/package.json`、`README.md`
- [新增] 测试依赖 `jsdom`、`@testing-library/react`、`@testing-library/dom`（RTL 的 peer）、`@testing-library/jest-dom`、`@testing-library/user-event` — `packages/web-react/package.json`
- [修改] vitest 改为两个项目：`node`（`tests/**/*.test.ts`，环境与原来相同）与 `dom`（`tests/**/*.test.tsx`，jsdom，载入 `tests/setup-dom.ts`）— `packages/web-react/vitest.config.ts`
- [新增] 组件测试范例（占位页渲染、user-event 点击、用例间自动清理）与 setup 文件 — `packages/web-react/tests/unit/not-implemented.test.tsx`、`tests/setup-dom.ts`
- [修改] `engines.node` 收紧为 `^22.22.2 || ^24.15.0 || >=26.0.0`（jsdom 31 的要求）— `packages/web-react/package.json`
- [修改] `package-lock.json` 只新增 53 个条目与 web-react 工作区自身的依赖声明，已有包版本无变化 — `package-lock.json`
- 验证：node 项目 341 项不变，dom 项目 3 项，共 344 项通过；`tsc --noEmit` 通过；`dist/` 仍只有 `index.html`，空与有值后端地址下 `check:dist` 均通过；产物 676,918 字节增至 677,200（字体链接 +282；marked 尚未被引用，被引用后约 +34 KB，gzip 约 +10.6 KB）

### 前端 React 重构 P2-A：提示词库与更新记录页 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `1cf6f6c`（该文件最后改动提交，origin/main 为 `8d86e1e` 时取得）；追平之后的改动不在本节范围。

- [新增] 提示词首页与目录列表：英雄区与搜索框、来源筛选（全部、可直接用、仅参考、内部）、只看已用于生产、`n / m 条` 计数、首页无筛选时按 15 个目录分组、有筛选时平铺卡片、空结果提示；筛选用 `domain/prompts-filter` 的 `filtered`，沿用旧 CSS 类名与元素 id — `src/features/prompts/PromptListPage.tsx`、`parts.tsx`
- [新增] 搜索条件做成模块级状态，跨路由保留（旧页面的全局 `state`：首页搜过再进目录页，搜索框仍是原来的词）— `src/features/prompts/filter-state.ts`
- [新增] 搜索命中“相关功能”（旧 `funcIndex` / `drawFuncHits`）：最多显示 9 项，点击带 pick 的项先写 `pl.pro`、`pl.sxPick` 再跳转；资产功能的说明文字旧 `ASSET_MENUS` 才有，`nav-data` 里没有，所以在本目录放一份，由对照测试保证与旧页面逐项相等 — `src/features/prompts/func-index.ts`
- [新增] 提示词详情：面包屑、标签（详情页状态不截断）、复制提示词正文（`CopyButton`，1.3 秒“已复制”）、6.0 的“在组装器里调整”、文件路径标签、Markdown 正文、上一条 / 下一条；编号不存在显示“找不到这条提示词” — `src/features/prompts/PromptEntryPage.tsx`
- [新增] 更新记录页：去掉首行标题后渲染 Markdown — `src/features/prompts/ChangelogPage.tsx`
- [修改] `Markdown` 组件改为 `import { marked } from 'marked'`，选项 `{ gfm: true, breaks: false }` 与旧 `renderMd` 一致；不再读 `window.marked`，删掉无 marked 时输出原文的退路与 `Window.marked` 全局声明 — `src/components/Markdown.tsx`
- [修改] `route-view.test.ts` 改为按页面组件名判断分派（原按占位页的 `data-placeholder`），占位页被真实页面替换后不用再改；页面模块 import 时会读 `#tj-data`，测试先放一个空内容的假 document 再动态 import，24 项用例与期望表不变 — `tests/unit/route-view.test.ts`
- [新增] 对照测试 39 项：旧 `viewList`、`viewEntry`、`viewDoc` 在真 jsdom 窗口里实跑，与新组件渲染的 DOM 逐节点比较；覆盖首页、15 个目录分组加 3 个父级目录（03-revision、06-video、archive）共 18 个目录、4 个边界目录（空、不存在、`constructor`、`__proto__`）、90 条提示词详情（含 6.0 主模板、补丁条目、archive 条目）、4 个不存在的编号、更新记录页；3 个场景下 16 步筛选操作（搜索词、来源、生产开关及组合）每一步都比较；`funcIndex` 全部检索项相等 — `tests/parity/prompts.test.tsx`、`prompts-legacy.ts`
- [新增] Markdown 对照测试 6 项：全部 99 篇内容（90 条提示词、更新记录、`core.parts` 8 段）新旧渲染 HTML 逐字符相等（代码卡 60 个以上、外链出现过，不是空比较）；marked 选项、无 `window.marked` 可渲染、代码卡复制 — `tests/parity/markdown.test.tsx`
- [新增] 交互测试 16 项（jsdom + testing-library）：搜索与计数、来源与生产开关高亮、分组、条件跨页保留、相关功能点击写存储、详情页复制（假定时器）、代码卡复制、上下条链接、整个 `App` 下侧栏与顶栏高亮随 hash 变化 — `tests/unit/prompts-pages.test.tsx`
- [新增] jsdom 类型声明（不新增 `@types` 依赖）— `tests/parity/jsdom.d.ts`
- 差异：`#/e/constructor`、`#/e/__proto__` 等原型键，旧 `viewEntry` 取到原型上的函数后读 `e.body` 抛 TypeError，页面停在上一页（测试已实跑确认抛错）；新页面显示“找不到这条提示词”
- 差异：详情页复制按钮旧写法有 `id="cp"`，`CopyButton` 没有 id 参数，该 id 在旧页面脚本与 CSS 里没有别处引用，对照时忽略这一个 id
- 发现：`tests/parity/legacy.ts`、`plugins/load-data.ts` 用 `fileURLToPath(new URL(…, import.meta.url))` 取路径，在 jsdom 环境（`.test.tsx`）里 import 即抛 “The URL must be of scheme file”，所以对照辅助文件自带路径与抽取逻辑；这两个文件未改
- 验证：全包 19 个文件 405 项通过（node 341 项不变，dom 64 项，其中新增 61 项）；`tsc --noEmit` 无错误；变异检验 13 处人为改动（文案、条数、状态截断、6.0 按钮、pick 值、标题剥离、marked 的 gfm 与 breaks、外链 rel、代码卡文案、筛选条件不保留等）全部被测试发现；`vite build` 产物仍只有 `index.html`，`check:dist` 通过，产物 677,200 字节增至 721,884（marked 打进产物）；未做浏览器验证

### 前端 React 重构 P2-C：伙伴计划页与会员页 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `8d86e1e`（该文件最后改动提交 `1cf6f6c`）；追平之后的改动不在本节范围。

- [修改] 伙伴计划页：替换占位，移植旧 `viewPartner`（头图、六个章节、赛道与奖金卡、报名流程与评审表、“报名与评审”锚点平滑滚动到 `#pt-join`、返回键），沿用旧 CSS 类名 — `src/features/partner/PartnerPage.tsx`
- [新增] 伙伴计划横幅 `PartnerBanner`：默认是指向 `#/partner` 的链接形态（标准版首页 P3-A 复用，旧 `partnerBanner()`），`big` 为伙伴计划页头图形态（旧页面对其结果做字符串替换得到的结构，无“了解计划”按钮）— `src/features/partner/PartnerBanner.tsx`
- [修改] 会员页：替换占位，移植旧 `viewMembership`（全屏覆盖层、计费周期页签、四档价格与权益、对比表、关闭按钮；点击购买与选择方案只弹提示，无支付接口）— `src/features/membership/MembershipPage.tsx`
- [新增] 会员方案、对比表、页签的数据与折算月价、无限生成天数函数 — `src/features/membership/plans.ts`
- [新增] 新旧对照测试：经 Node 原生 `require` 加载 `legacy.ts` 与 `load-data.ts`（jsdom 转换下它们的 `new URL(…, import.meta.url)` 会被改写而失效，文件本身未改），在 `node:vm` 里实跑旧 `viewPartner`、`viewMembership`、`partnerBanner`，旧脚本的 `document`、`history`、`location` 指向 jsdom 真实对象，直接渲染进真实 DOM；与 React 渲染结果按节点逐一比较（标签、命名空间、属性、文本逐字；忽略内联 `on*` 属性与仅含空白的文本节点），并在两边各跑同一套交互场景（锚点、返回有无历史、关闭有无历史、6 次页签点击、9 个方案按钮提示、页脚按钮无事件）比较观察结果 — `tests/parity/partner.test.tsx`、`tests/parity/membership.test.tsx`、`tests/parity/static-pages-dom.tsx`
- [新增] 组件测试 10 项：路由挂载真实页面、锚点滚动、返回、关闭、页签、购买提示、横幅两种形态 — `tests/unit/static-pages.test.tsx`
- 验证：全包 22 个文件 426 项通过（含本包新增 3 个文件 21 项）；`tsc --noEmit` 通过；`vite build` 与 `check:dist` 通过；15 处人为改动（文案、属性、类名、价格、取整、提示语、全角空格、历史判断、取消 preventDefault 等）全部被测试发现；未做浏览器验证

### 前端 React 重构 P2-B：6.0 组装器与分镜入口 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `1cf6f6c`（该文件最后改动提交，origin/main 为 `8d86e1e` 时取得）；追平之后的改动不在本节范围。

- [修改] 6.0 组装器：替换占位，移植旧 `viewAssembler`（画风切换、自定义画风文本框、可选条款开关与成人内容警告、补丁条目列表、统计行、下载 .txt、复制全部、返回键“储存并返回”）；组装文本用 `domain/assembler` 的 `assemble`，画风与条款名不拼进选择器，沿用旧 CSS 类名与元素 id — `src/features/assembler/AssemblerPage.tsx`
- [新增] `?ep=` 分镜编辑：初始状态、作品默认画风（`asmGenreStyle`，命中“末日废土写实”选内置画风，否则走自定义）、`pl.asmW` 优先、追加该集剧本、集序超出取最后一集；集序为负或 NaN 时旧页面拼标题抛异常、页面保持空白，新页面同样不渲染也不写存储 — `src/features/assembler/model.ts`
- [新增] 存储行为与旧页面一致：普通模式每次更新（含首次渲染）写 `pl.asm`；分镜编辑模式只在“储存并返回”时写 `pl.asmW` 并提示“已储存” — `src/features/assembler/AssemblerPage.tsx`
- [修改] 分镜入口：替换占位，移植旧 `viewTool('storyboard')`（有氛围写作作品时 `location.replace` 到最近作品分镜页，最近记录失效取第一个，回收站里的作品也算；否则显示占位页与三个入口）— `src/features/assembler/StoryboardEntry.tsx`
- [新增] 对照测试 69 项：旧 `viewAssembler`、`viewTool` 在 jsdom 窗口里实跑，与新组件渲染的 DOM 逐节点比较（标签、属性、class 排序、style、textarea 值、文本逐字）并比较 localStorage；覆盖普通模式 10 种存储状态、分镜编辑 26 种场景（7 个题材分支、模型结果各状态、作品保存的画风、集序边界、回收站与标准版作品等）、3 个抛异常的集序、9 种分镜入口存储状态；画风切换、自定义文字、条款开关、复制、下载、返回的每一步操作后都比较；合成数据（3 画风、3 条款、补丁跨章节与编号 9.12 / 10.1 排序）另 9 项，8 种条款组合全比较；共 157 次比较、约 2.8 万个节点 — `tests/parity/assembler.test.tsx`、`assembler-synthetic.test.tsx`、`assembler-harness.tsx`、`assembler-legacy-dom.ts`、`assembler-dom-snapshot.ts`
- [新增] `assemble` 与 `build.py video` 逐字相等（真实数据下画风 × 条款的全部组合）— `tests/parity/assembler-build.test.ts`
- [新增] 组件测试 21 项（jsdom + user-event）：切换画风、自定义文字、条款开关、复制（假定时器验证 1.3 秒还原）、下载文件名与 BOM、返回键脏状态与保存、分镜编辑各分支、分镜入口跳转与占位 — `tests/unit/assembler.test.tsx`
- 差异：旧返回键的内联 `onclick` 与脏标记 `data-dirty` 在新页面是事件处理函数与状态，对照时忽略这两个属性，变脏后的类名与文字仍逐字比较；点击行为由组件测试覆盖
- 差异：`CopyButton` 不支持传 id，旧“复制全部”按钮有 `id="cpAll"`，本页自带一个等价的按钮组件保留该 id
- 发现：`tests/parity/legacy.ts`、`plugins/load-data.ts` 在 jsdom 环境（`.test.tsx`）里 import 即抛 “The URL must be of scheme file”，所以辅助文件自带路径与抽取逻辑（与 `legacy.ts` 的 `extractTopLevel` 同逻辑，旧页面结构变化时两处一起改）；这两个文件未改
- 验证：全包 26 个文件 520 项通过（本包新增 4 个文件 94 项）；`tsc --noEmit` 无错误；18 处人为改动（文案、class、display、写存储时机、脏状态、集序钳制、画风校验、章节列表、跳转目标与回收站过滤、链接等）全部被测试发现；`vite build` 与 `check:dist` 通过；未做浏览器验证

### 前端 React 重构 P3-B：标准版结果页 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `1cf6f6c`（该文件最后改动提交，origin/main 为 `8d86e1e` 时取得）；追平之后的改动不在本节范围。

- [修改] 结果页替换占位：作品标题与角色卡（头像底色、表面 / 内心 / 金手指 / 关系 / 要点、流派标签）、10 集大纲与完整台词（`sxScript`、`sxHL`、`sxScriptText`、`sxPrompt`、`sxBuildWork` 取自 `domain/sx`）、分页切换、重写（换随机种子写回 works）、AI 精写提示词弹窗（`showModal`）、复制全部、下载 .txt、到 PRO 版细修、删除（确认后从 works 直接删掉，不进回收站）、`?new=1` 的撒花与“剧本大纲完成！”徽章、作品不存在的空状态；沿用旧 CSS 类名与元素 id，不改 `legacy.css`；文件名、导出名、props 不变 — `src/features/simple/result/SimpleResultPage.tsx`
- [新增] 对照测试 83 项：旧 `viewScriptResult` 在 `node:vm` 里实跑、挂独立 jsdom 文档，与新组件的渲染 DOM 逐节点比较；随机数、`Date.now`、剪贴板、下载、`confirm`、滚动、`location.hash` 两边同样打桩并比较记录。覆盖：男频 10 + 女频 10 个角色类型各 fresh 无种子与非 fresh 有种子共 40 例、9 个边界（fresh 带种子、种子为 0、标准版与 PRO 的返回链接、非 simple 的 kind、标题含特殊字符、多作品取对应 id）、作品不存在 3 例（无该 id、无 works 键、works 为 null）、React 服务端渲染原文与旧页面 style 原文逐字符一致（4 组夹具，另有撒花与头像底色的原文检查）、交互 17 例（切页签写种子、完整台词大按钮含滚动、重写三次、重写后切回大纲、重写重挂载条目、复制含 1.3 秒还原边界、下载文件名与 BOM、提示词弹窗 DOM 与开关、弹窗下载文件名、到 PRO 版细修、删除取消与确认、删最后一个、写入时读最新 works、StrictMode 只写一次、换 sid 重挂载、无 sx 的作品）；每个写入点断言 `pl.works`、`pl.pro` 原文与旧页面逐字节相等 — `tests/parity/simple-result.test.ts`
- [新增] 对照辅助：旧页面沙箱（`result-legacy.ts`）、打桩记录（`result-stubs.ts`）、DOM 树归一与比较（`dom-tree.ts`，style 有 css 与 raw 两种模式）、node 环境手动装 jsdom 全局（`dom-env.ts`）— `tests/parity/`
- [新增] 变异检验：对旧页面 DOM 的 9 种改动，以及对组件源码的 18 处人为改动（动画延迟系数、种子范围、返回链接判定、`pl.pro` 写入、提示文案、复制还原时长、删除过滤、跳转地址、下载文件名、时间戳、撒花颜色、初始页签、动画开关、滚动调用等）全部被测试发现；检验中发现复制还原时长改 1200 毫秒能逃过，已把用例拆成 1299 毫秒仍显示“已复制”、再 1 毫秒还原
- 差异：旧页面连点“复制全部”会把“已复制”状态存进还原用的 HTML 而卡住，新页面与 `CopyButton` 一致，重复点击时重新计时
- 差异：作品存在但没有 `sx` 时，旧页面抛 TypeError 并停在上一页（站内链接到不了），新页面显示“找不到这部剧本”
- 差异：旧页面的 `data-x`、`data-dl`、`data-cp` 只是事件绑定钩子，新弹窗（`TextModalHost`，P1-A）没有，对照时忽略这三个属性
- 发现：`tests/parity/legacy.ts`、`plugins/load-data.ts` 在 jsdom 环境（`.test.tsx`）里 import 抛 “The URL must be of scheme file”（vitest 的 jsdom 环境下 `import.meta.url` 是 http 地址）；本测试放 node 项目（`.test.ts`），自己装 jsdom 窗口，两个文件未改
- 验证：全包 20 个文件 488 项通过（含本节 83 项）；`tsc --noEmit` 无错误；`vite build` 产物仍只有 `index.html`，`check:dist` 通过；未做浏览器验证

### 前端 React 重构 P2-D：热词、回收站与会员后台 `packages/web-react`

对照基准：`packages/web/site-template.html` 在 `f331924`（该文件最后改动提交，origin/main 为 `2bc181f` 时取得）；该提交只新增资产回收桶（`viewAssetTrash`、`purgeAssetTrash`），M15 的三个 view 未变；之后的改动不在本节范围。

- [修改] 热词页替换占位：读取 `GET /words`（只走 `getPublic`，无头无选项），分类条（分类多于 1 个时才显示）、序号、热度条（分母取最高热度，至少 1）、走势；点词条把起手话写进 `pl.chat`（沿用旧 `chatState` 的默认值与键序）、`pl.vibeCard` 写 `null`、`pl.pro` 写 `true`，跳 `#/script` 并提示 — `src/features/account/HotwordsPage.tsx`
- [修改] 回收站替换占位：进入时清理 30 天前的作品（`domain/works` 的 `purgeTrash`，已登录时对每个发 `DELETE /works/:id`），按删除时间倒序列出，剩余天数、还原（删 `trashed`、`time` 改为当前时间）、永久删除、清空（`confirm` 文案同旧页面）；列表订阅 `pl.works`，其他来源写入后自动刷新 — `src/features/account/TrashPage.tsx`
- [修改] 会员后台替换占位：口令存 `sessionStorage.tjAdmin`（提交时去首尾空格）并经 `adminApi` 作 `X-Admin-Key`，用户表、调用统计面板（今日调用、成功率、平均耗时、忙线 429、逾时、近 1 小时、分模型）、加点（`POST /admin/points`）、改身份（`POST /admin/role`）、403 提示“密码不对”、其他失败提示“读取失败”；每次重新读取后输入框清空 — `src/features/account/AdminPage.tsx`
- [新增] 对照测试 67 项（`tests/parity/account.test.tsx`）：在 jsdom 里整页运行旧 `site-template.html` 的真实脚本，与新组件在同一份种子、同一组桩响应、同一串操作下逐步比较 DOM（逐节点：标签、属性、style 声明、表单值、文本）、localStorage 与 sessionStorage 原文、fetch 请求（路径、方法、头、体，含参数个数）、toast、confirm 提问、location.hash。覆盖：热词 17 例（读取中、为空、5 种失败、多分类切换、单分类、热度全 0、非空后端地址、点词条 4 种既有存储）、回收站 18 例（空、有数据、已过期登录与未登录、还原、永久删除确认与取消、DELETE 返回 500 被忽略与 401 登出、清空）、后台 31 例（无口令、读取中、403、401 不登出、5 种读取失败、口令提交与空格、加点成功与失败、改身份成功与失败、统计缺失）、对照方法自检 1 例
- [新增] 交互测试 17 项（`tests/unit/account.test.tsx`）：user-event 真实点击，localStorage 原文、请求的路径 / 方法 / 头 / 体逐字符写死，另覆盖卸载后迟到响应、`pl.works` 外部写入后列表刷新
- [新增] 对照辅助 `tests/parity/legacy-page.ts`：jsdom 整页载入旧页面（外部脚本不加载，fetch、confirm、matchMedia、`scrollIntoView`、`Date` 打桩），`go()` 先在静态页启动再清空存储写入种子，避免启动时登录态的 `/me`、`/works` 同步混入记录；自带模板路径与 `build.py data` 取数，不 import `legacy.ts`
- [新增] 变异检验：对三个页面源码的 42 处人为改动（文案、序号位数、分类条阈值、`pl.chat` 键序与字段、`vibeCard`/`pro` 写入、提示文案、热度条取整与分母、剩余天数取整、排序方向、过期边界、`time` 写入、`trashed` 删除、云端删除条件、id 转义、口令去空格、请求方法与体字段顺序、重载清输入框、统计面板各栏、身份下拉选中项、积分与手机号显示等）全部被测试发现；首轮有 3 处逃过（读取中文案、统计缺字段缺省、转义字符），已补用例后复跑 0 存活
- 差异：后台用户列表响应缺 `users` 数组时，旧页面在 `users.length` 处抛 TypeError 被捕获显示“读取失败”，新页面显式判断数组，结果相同
- 差异：直角引号（起手话 `以…为题材，`）在源码里写成转义序列，写入的文本与旧页面逐字节相同
- 发现：`tests/parity/lib.test.ts`、`tests/parity/shell.test.ts` 各 1 项失败，在不含本节改动的 `2bc181f` 上同样失败（`f331924` 新增键 `assetsTrash` 与路由 `#/assets-trash`，`legacy.ts` 读取的是当前模板而非固定快照），不属本节范围，未改
- 验证：全包 29 个文件 687 项，685 通过（含本节 84 项），2 项为上条的既有失败；`tsc --noEmit` 无错误；`vite build` 产物仍只有 `index.html`，`check:dist` 通过；未做浏览器验证

### 前端 React 重构 P3-A：标准版首页（七星、角色库、角色卡与 dock）`packages/web-react`

对照基准：`packages/web/site-template.html` 在 `f331924`（该文件最后改动提交，origin/main 为 `3ed5da5` 时取得）；开工时基准为 `1cf6f6c`，两者之间 `viewScriptSimple` 函数体 sha256 相同，它依赖的 `partnerBanner`、`chatState`、`wzGuess`、`sxOutline`、`sxSaveWork`、`toast` 也未变；之后的改动不在本节范围。

- [修改] 标准版首页替换占位：角色库 / 创作平台切换（写 `pl.homeMode`，挂载时按旧页面原样写回）、伙伴计划横幅（复用 `features/partner/PartnerBanner`）、我的作品列表、角色卡（搜索、选中、随机名）、选频道、dock（主角名改动同步剧名、剧名、骰子、一键产出）；沿用旧 CSS 类名与元素 id，不改 `legacy.css`；文件名、导出名、props 不变 — `src/features/simple/home/SimpleHomePage.tsx`
- [新增] 七星行星排行：剧本热点七星（内置示例按 1 小时 / 24 小时 / 7 天调整热度）与开阳角色七星、实时热点分类页签与渐层配色、核心星 / 行星 / 排行点击、角色排行“角色库”“开剧本”按钮、悬停减速（`getAnimations` 播放速率 0.3）、鼠标落星（35 毫秒节流、900 毫秒移除、减少动态偏好时关闭）；每次重画重建行星与排行节点，轨道动画从头开始，同旧页面 — `src/features/simple/home/Orbit.tsx`、`orbit-data.ts`
- [新增] `GET /hot` 页面级缓存（旧 `window._hotLive` / `_hotLoading`）：走 `lib/api` 的 `getPublic`，请求中不重复发，成功且 `topics` 非空才缓存，失败或为空时下次切换模式再请求，返回后重画七星 — `src/features/simple/home/hot.ts`
- [新增] 角色库四级导航（root、男频 / 女频列表、角色详情、服装库 / 发型库整理中）与 `pl.libNav` 记忆（键顺序、额外键、无数据频道改为 wip 的修正与旧页面一致）、用这个角色写剧本、做角色设定板（写 `pl.assetPick` 跳资产库） — `src/features/simple/home/RoleLibrary.tsx`
- [新增] 写存储的动作：点热点星体写 `pl.chat`（沿用旧 `chatState` 默认值与键序）、`pl.vibeCard`（`WZ_DEF` + `wzGuess` + `depthOf`）、`pl.pro` 并跳 `#/script`；点角色星体写 `pl.sxPick`、`pl.homeMode`、`pl.libNav` 后整页重挂载并滚动；一键产出用 `sxOutline`、`sxBuildWork` 写 `pl.works`、`pl.sxPick` 写 `null`，跳 `#/script/s/<id>?new=1` — `src/features/simple/home/actions.ts`
- [新增] 对照测试 120 项（`tests/parity/simple-home.test.tsx`）：旧 `viewScriptSimple` 在独立 jsdom 窗口里真跑（顶层声明抽取后在该窗口的 vm 上下文运行），新组件渲染在测试 jsdom 里；两边同一 localStorage 种子、同一随机序列、同一 `Date.now` / `performance.now`、同一 `/hot` 桩，每步操作后逐节点比较 DOM（标签、属性、class 排序、style 解析后比较、输入框当前值、文本），并比较 localStorage 原文、`location.hash`、`/hot` 请求序列、提示条、`scrollIntoView` 调用、动画速率、works 推送钩子次数。覆盖：初次渲染 16 种存储 × 有无 `/hot`（两种模式、角色库各层级、wip 修正、额外键、已选角色、搜索命中与无结果、作品列表、未知模式）、三种时间范围下点星体、实时热点 7 个页签与各页签点击、灵感 8 / 9 字边界、缓存与重试 4 例、角色七星、落星与节流、重画时节点重建 5 例、角色卡与 dock、一键产出 6 例、角色库导航与模式往返、用这个角色写剧本 4 例、做角色设定板；另按旧页面 24 个事件绑定逐个建用例（每个断言新旧相等且确有可见效果）
- [新增] `/hot` 缓存单测 7 项（`tests/unit/simple-home-hot.test.ts`）：并发去重、成功缓存与通知、5 种失败不缓存、后端地址前缀
- [新增] 对照辅助：新旧双跑与 DOM 归一（`simple-home-twin.tsx`）、数据与模板路径（`simple-home-data.ts`，不 import `legacy.ts` 与 `plugins/load-data.ts`，绕开 jsdom 下 `import.meta.url` 报错）— `tests/parity/`
- [新增] 变异检验：对源码 31 处人为改动（热度偏移、实时热度公式、灵感长度阈值、`pl.pro` 与 `vibeCard` 字段、`sxPick` 清空、`homeMode` 写入、缓存条件与去重、节流、减速倍率、落星时长、截字、排行按钮冒泡判断、星体尺寸、wip 返回频道、wip 修正、爆款验证标签、剧名同步、同频道不重置、提示文案、闪烁时长、挂载写回、选卡随机名、搜索范围、重画、空状态样式、设定板文案等），1 处匹配不到源码未生效；生效的 30 处首轮 25 处被发现，5 处逃过：灵感长度阈值、闪烁时长、重画重建节点 3 处补用例后被发现，另 2 处为等价改动（`hotData` 下限 45 在内置数据里不会触发；`go()` 每次都覆盖 `lv`，合并前是否修正不可观测）
- 差异：`/hot` 返回缺 `works` 数组时，旧页面切到“爆款”页签会在 `H.works.map` 抛 TypeError、七星不重画，新页面按空列表处理（回落内置示例）；后端 `/hot/push` 总会写入 `works`
- 差异：旧页面在 `/hot` 返回时用发起请求那次渲染的闭包重画（期间若已整页重画，会用旧闭包的板块与分类画到新 DOM 上），新页面总按当前状态重画
- 差异：React 之外追加的落星节点与旧页面一样挂在舞台末尾；旧页面每次 `drawOrbit` 先删后加行星节点，新页面用重画计数作 key 重建，DOM 顺序相同
- 发现：`npm install` 会把根 `package-lock.json` 里 web-react 的 `engines` 改成与 `packages/web-react/package.json` 一致（`^22.22.2 || ^24.15.0 || >=26.0.0`），锁文件与清单不同步，归 P0，本节未提交该改动
- 发现：`tests/parity/lib.test.ts`、`tests/parity/shell.test.ts` 各 1 项失败，在不含本节改动的 `3ed5da5` 上同样失败（`f331924` 新增键 `assetsTrash` 与路由 `#/assets-trash`），不属本节范围，未改
- 验证：全包 31 个文件 814 项，812 通过（含本节 127 项），2 项为上条的既有失败；`tsc --noEmit` 无错误；`vite build` 产物仍只有 `index.html`，`check:dist` 通过；未做浏览器验证

### 前端 React 重构：固定对照基准与测试基础设施收尾 `packages/web-react`

背景：旧模板每天在改，对照基准随之漂移；`f331924`（资产回收站，新增存储键 `assetsTrash` 与路由 `#/assets-trash`）使 `lib.test.ts`、`shell.test.ts` 各 1 项失败。另外 `legacy.ts` 与 `plugins/load-data.ts` 在 jsdom 项目里 import 会抛错，P2、P3 的 6 个包各自写了一份加载旧模板的绕开代码。

- [新增] 旧模板快照：`git show 1cf6f6c:packages/web/site-template.html` 原样存档（329,328 字节，sha256 `e023143e…524e`）；README 写明提交、固定原因、更新办法 — `tests/fixtures/legacy-template.1cf6f6c.html`、`tests/fixtures/README.md`
- [修改] `legacy.ts` 成为读取旧模板的唯一入口：默认读快照，`LEGACY_TEMPLATE=latest` 读仓库最新模板（给 P6-A 追平用），其他取值报错；新增导出 `readLegacyTemplate`、`legacyScript`、`legacyTopLevel`、`legacyHtml`、`inlineScript` — `tests/parity/legacy.ts`
- [修改] 路径改用 `fileURLToPath(import.meta.url)` 加 `path.resolve`，不再写 `new URL('相对路径', import.meta.url)`（vitest jsdom 转换会改写它并替换全局 URL），`legacy.ts` 与 `load-data.ts` 在 node、jsdom 两个项目里都能 import — `tests/parity/legacy.ts`、`plugins/load-data.ts`
- [新增] 快照守卫：快照存在、sha256 与记录一致、README 同步记录 — `tests/unit/legacy-snapshot.test.ts`
- [删除] 6 个包各自重复的加载层：脚本抽取（`extractTopLevel`、`declaredNames`、`inlineScript`）、模板与 build.py 路径、数据加载（`loadDataDom`、`loadContentData`、`simple-home-data.ts`）、用 `createRequire` 绕开 vitest 加载 `legacy.ts` 的代码；各包的 DOM 对照、桩与快照逻辑保留，断言未改 — `tests/parity/prompts-legacy.ts`、`assembler-legacy-dom.ts`、`static-pages-dom.tsx`、`legacy-page.ts`、`result-legacy.ts`、`simple-home-twin.tsx`、`simple-home-data.ts`
- [修改] 调用点改用统一入口：`readLegacyTemplate()`、`data.ts` 的 `loadData()` — `shell.test.ts`、`lib.test.ts`、`domain-vibe.test.ts`、`prompts.test.tsx`、`markdown.test.tsx`、`assembler.test.tsx`、`assembler-synthetic.test.tsx`、`account.test.tsx`、`simple-home.test.tsx`、`tests/unit/prompts-pages.test.tsx`
- [修改] 说明文字 — `packages/web-react/README.md`、`tests/parity/dom-env.ts`（只改注释）
- 验证：全包 815 项（node 436、dom 379）全部通过，含新增 1 项守卫，收敛前后 32 个文件的用例数逐文件相同；`tsc --noEmit`、`vite build`、`check:dist`（后端地址为空与有值）通过；`LEGACY_TEMPLATE=latest` 只有 `f331924` 引入的 2 项失败；快照里改一处文案，jsdom 项目的 27 项对照与守卫失败；3 个包各 3 处变异（提示词库、组装器、结果页）9 处全部发现

### 前端 React 重构 P5-A：写作引擎 `packages/web-react`

对照基准：旧模板快照 `tests/fixtures/legacy-template.1cf6f6c.html` 第 2634–2860 行（`yqReadStream`、`yqOnce`、`yqChat`、`yqWriteEpisode`、`yqDrive`、`startYq`、`listingSources`、`YQ_WAIT`、`YQ_STREAM`）与作品页推进写作状态的部分（第 2932、2955–2974、2992、3014 行）；`startGen` 为死代码，未迁移。

- [新增] 写作调用层：`yqReadStream`（SSE 按行解析、`[DONE]` 或 `finish_reason` 算结尾、100 秒无新字与 15 分钟上限中止、无结尾标记视为流中断）、`yqOnce`（请求头与请求体与旧页面逐字节一致、`X-Points` 回写积分、401 登出并打开登录面板、402 提示积分用完）、`yqChat`（429 / 5xx / 网络 / 空回应 / 流中断重试 3 次，等 5、15、45 秒，末次换 `YQ_PLAN`）— `src/features/writing/request.ts`
- [新增] 单集写作 `yqWriteEpisode`：短集一次写完；3 分钟以上先排分场、每批 2 场 3 路并行、每批写好即存盘、失败后只补没写成的批次；重度自检与修稿 — `src/features/writing/episode.ts`
- [新增] 引擎 `createWritingEngine(deps)`：`driveYq`（旧 `yqDrive`，策划卡、大纲、逐集写、忙线提示、出错写回）、`startYq`、`enterWork`（旧 `viewVibeScript` 前半段的分支）、`redoEpisode`、`resumeWriting`、`retryWork`、`showDraft`、`listingSources`、公开 `yqChat`；新增按作品单飞、`stopYq` / `stopAll`（效果同关闭旧页面）、`subscribe` / `getState`（替代 `yqRefresh`，供 `useSyncExternalStore`）；gen 读写经 `applyGenPatch` 与存储层 — `src/features/writing/engine.ts`
- [新增] 依赖注入接口与默认实现、模块级单例 `writing` — `src/features/writing/deps.ts`、`index.ts`
- [新增] 引擎说明：入口签名与副作用、进入作品页的判断条件、流程、单飞与离开页面的语义、与旧实现的差异 — `src/features/writing/README.md`
- [新增] 对照设施：虚拟时钟、记录写入的 localStorage、可脚本化的 fetch 与 SSE 桩（遵守 AbortSignal）、在 vm 里实跑旧引擎（经 `legacy.ts` 的 `legacyTopLevel`，只给渲染层打桩）— `tests/parity/writing-harness.ts`
- [新增] 对照测试 152 项：SSE 18 种流 × 逐字节单刀切、随机多刀切、逐字节分片，100 秒 / 15 分钟边界，yqOnce 15 种状态码 × 8 种错误体、登录态 × X-Points × 通行码 × 后端地址 × max_tokens，yqChat 1,500 余条失败序列 × 3 个模型（共 4,321 次）；整段写作 557 个场景逐事件比较（每个 fetch 的 URL、头、请求体原文，每次 `pl.works` / `pl.auth` 写入原文，引擎定时器，重画、登录、提示、推送事件，均带时刻）：思考深度 × 尺度 × 时长矩阵、续写与已存批次、分场与大纲异常、各阶段重试 / 重试用尽 / 400 / 401 / 402 / 403、自检与修稿失败、3 路并行调度与失败、运行中改作品、单飞、进入作品页 69 种状态、失败页与进度条按钮、单集重写、13 个时刻停止后再进入；`listingSources` 514 次 — `tests/parity/writing-request.test.ts`、`writing-drive.test.ts`、`writing-listing.test.ts`
- [新增] 单测 15 项：订阅与快照、单飞、停止（3 路在途、重试等待、停止后才到的 401 / 402）、公开 `yqChat`、默认依赖与单例、核心文件不 import React 与 lib 运行时、不读全局 — `tests/unit/writing-engine.test.ts`
- 变异检验：85 处人为改动（等待秒数、重试次数、阈值、条件分支、模型选择、字段名与键序、并行与顺序、停止与单飞），首轮 82 处被发现；补用例后“上一集结尾截 500 字”“重写清 err”被发现；剩 1 处为等价改动（第 4 次换模型时去掉 `model!==YQ_PLAN`，原模型已是 `YQ_PLAN` 时两者相同）
- 差异：`startYq` 参数改为作品 id；`driveYq` 重复调用返回正在跑的那次任务的 Promise（旧为立即 resolve）；`yqDrive` 循环里 `continue` 之后的不可达代码未迁移
- 验证：全包 36 个文件 982 项通过（新增 167 项）；`tsc --noEmit` 无错误；`vite build` 与 `check:dist` 通过；未做浏览器验证

### 前端 React 重构 P4-D：资产库（资产首页与节点编辑器）`packages/web-react`

对照基准：旧模板快照 `tests/fixtures/legacy-template.1cf6f6c.html`（`viewAssets` 第 1261–1291 行、`viewAssetEditor` 第 1293–1408 行）；`f331924` 的资产回收站与“我的资产”选择模式不在本节范围，留给 P6-A 追平。

- [新增] 完整资产菜单常量 `ASSET_MENUS`、`FN`（文案、模板、预览格、参考图节点、多选项与默认值），逐字取自旧页面；`fnOf` 只认菜单里的 id，不命中 `constructor` 等原型键 — `src/features/assets/menus.ts`、`seed.ts`
- [修改] 资产首页替换占位：两张菜单卡与悬停预览、作品导入条（逐项进入编辑器并写 `pl.assetPick`、关闭写 `pl.assetSeed` 为 `null`、全部完成后“去分镜”高亮，目标按旧 `seedBoard`）、我的资产（复制提示词、确认后删除、空状态）；删除与关闭导入条后整页重挂载，同旧页面整页重画；文件名、导出名、props 不变 — `src/features/assets/AssetsHomePage.tsx`、`Pv.tsx`
- [修改] 节点编辑器替换占位：参考图上传只做预览不保存、名称与档案、多选项（按功能原顺序重排）、风格弹层（页签、搜索、选中后收起，格子高亮沿用旧页面只在重画时更新的时机）、比例与分辨率、按节点位置画连线并随窗口尺寸重画、手改提示词（再改表单即被模板覆盖）、保存与“储存并返回”、带入后标记导入条完成并在全部完成时 0.9 秒后跳分镜；功能 id 不在菜单里时显示资产首页 — `src/features/assets/AssetEditorPage.tsx`、`StylePop.tsx`、`prompt.ts`
- [新增] 档案框语音输入（旧 `addMic` / `micListen`）：浏览器支持语音识别时才出现话筒，结果接在原文后，原文不以标点结尾时用逗号连接；卸载时停止识别 — `src/features/assets/Mic.tsx`
- [修改] 提示词搜索的资产功能说明改为从资产库完整菜单取 `desc`，去掉重复的一份；P2-A 对照测试 39 项照常通过 — `src/features/prompts/func-index.ts`
- [新增] 新旧双跑对照：旧页面在独立 jsdom 窗口整页运行（真实内联脚本与 hashchange 路由），新页面经 `RouteView` 渲染；同一 localStorage 种子与同一组桩（时钟、手动推进的定时器、confirm、剪贴板、FileReader、语音识别、元素尺寸、计算样式），每步比较 `#view` DOM、localStorage 原文、hash、请求、提示条、confirm、剪贴板 — `tests/parity/assets-twin.tsx`
- [新增] 对照与单测 123 项：资产首页 30 项、编辑器 74 项（8 个功能 × 新建 / 已存 / 带入，`assetPick` 指向别的功能、缺字段、`?i=` 越界与非数字、`$&` 与占位符、未知风格、自定义画风、未知功能、连线层隐藏；旧代码 21 个事件各有用例并断言可见变化）、常量与提示词拼装 15 项、StrictMode 4 项 — `tests/parity/assets-home.test.tsx`、`assets-editor.test.tsx`、`assets-menus.test.ts`、`tests/unit/assets.test.tsx`
- [新增] 变异检验：源码 53 处人为改动（文案、阈值、键名、键顺序、正则、分支、跳转目标、定时、连线坐标），首轮 49 处被发现、1 处匹配多处未生效；3 处逃过（`assetPick` 键顺序、`seedBoard` 的 kind 判断、导入条标记序号），补 4 个用例后连同修正的 1 处全部被发现
- 差异：旧页面菜单与“我的资产”用普通对象查 `FN`，`#/assets/constructor` 等原型键会抛错；新页面按未知功能显示资产首页
- 差异：语音识别在离开编辑器时停止；旧页面不停止，之后的识别结果会写到已移除的输入框并抛错
- 差异：比较时不比较旧 `backDirty` 的内部标记 `data-dirty`（样式表不用它，`dirty` 类与“储存并返回”文字照常比较），由 P1-A 的 `BackBar` 用 props 表达
- 发现：保存或删除资产后，新侧栏（P1-A `Nav` 订阅 `pl.assets`）立即更新“我的资产”目录，旧页面要到下次换页才重画侧栏
- 验证：全包 36 个文件 938 项通过（node 451、dom 487）；`tsc --noEmit` 无错误；`vite build` 产物仍只有 `index.html`，`check:dist` 在后端地址为空与 `https://api.example.test/` 下通过；`LEGACY_TEMPLATE=latest` 下 36 项失败（既有 2 项加资产库 34 项，均来自 `f331924`）；未做浏览器验证

### web-react 撤销构建工作流

- [删除] 只构建不发布的工作流 `web-react-build.yml`（push main、pull_request 时安装依赖、类型检查、测试、构建、校验产物）；原因：用户决定去掉未被要求的 CI 工作流 — `.github/workflows/web-react-build.yml`
- [修改] 受影响的 README 说明：`packages/web-react/README.md` 里没有关于该工作流的文字，无需改动；根 `README.md` 与 `build.py` 对 `.github/workflows` 的描述（发布网站、长剧本任务、热点同步）本就不含它，也未改

### web-react P4：PRO 首页与对话框、作品卡、五步表单 `packages/web-react`

对照基准：固定快照 `tests/fixtures/legacy-template.1cf6f6c.html`（`viewScriptHome` 至 `wzSeedAssets`，第 1539–2073 行）；`f331924` 之后的模板改动不在本节范围。

- [修改] PRO 首页替换占位：对话框、作品网格（类型标签、规格、时间）、删除作品选择模式、全选 / 取消、移到回收桶（确认框、30 天提示、写 `trashed` 与 `time`、整页重画）、回收桶入口计数、空状态；文件名、导出名、props 不变 — `src/features/pro-chat/ScriptHomePage.tsx`
- [新增] 对话框：连接器（CSS 隐藏，DOM 与点击照旧）、三个页签、输入区只在旧 drawBody 时机重画（“清空”按钮、拖放区按重画时的快照）、字数提示、发送（auto 生成作品卡写 `pl.vibeCard`；paste / novel 合并 `pl.scriptDraft` 后跳 `#/script/new`）、风格 / 比例 / 思考强度弹层（滑杆同步写 `pl.vibeCard.depth`）、麦克风 — `src/features/pro-chat/Chat.tsx`、`chat-data.tsx`
- [新增] 文件读取：docx、pdf 与旧页面一样按需从 cdnjs 加载 mammoth 1.6.0、pdf.js 3.11.174（同地址只加载一次，脚本标签已在即不重试），直接引用全局名使错误提示文字相同；txt / md 依序试 UTF-8、GB18030、Big5 — `src/features/pro-chat/read-file.ts`
- [新增] 弹层开关：对话框与作品卡共用一个“当前打开的弹层”，点页面任意处关闭 — `src/features/pro-chat/pops.ts`
- [新增] 作品卡：七星（`QIXING` 男频 / 女频角色与剧本模式）、9 个下拉（风格、比例、受众、角色、模式、尺度三档、配对、集数、时长）、爽点、独家点子起手句、取名骰子、思考深度、切换受众时清掉不在新组的七星并整卡重画、开写（未登录打开登录面板并提示；已登录用 `wzBuildWork` 写 `pl.works`，设 `W.id` 后写回 `pl.vibeCard`，跳 `#/script/v/<id>`，不启动写作）；接口 `WorkCard` 的 props 写在 `types.ts` — `src/features/pro-chat/card/`
- [新增] 语音输入 hook `useMic`（旧 `micListen` / `addMic`）：对话框、作品卡故事框、独家点子框三处共用；分隔规则、zh-CN、连续识别、再按停止、start 抛错提示同旧页面 — `src/features/pro-chat/card/speech.ts`
- [修改] 五步表单替换占位：三种模式与 txt / md 汇入（4MB 上限）、读取这份文件取剧名、骨架、第一季规格（自定义集数与时长、每分钟字数）、补充设定、撞题比对、辨识度、就差提示、预览与进度、AI 帮我想弹窗（复用 `components/TextModal`）、草稿自动保存（编辑时不存）、建立作品并写 `pl.assetSeed` 跳资产库；输入框不受控，刷新区按 update() 快照渲染 — `src/features/script-form/ScriptFormPage.tsx`、`progress.ts`
- [新增] 对照测试 173 项：PRO 首页 102 项、作品卡 35 项、五步表单 36 项；旧页面在独立 jsdom 窗口里实跑，两边同种子、同随机序列与时钟、同一组桩（confirm、剪贴板、语音识别、动态脚本与解析库、FileReader、滚动、下载），每步比较 DOM 逐节点、localStorage 原文、hash、提示条、弹窗、滚动、焦点、桩调用、登录面板、works 推送次数 — `tests/parity/pro-twin.tsx`、`pro-home.test.tsx`、`pro-card.test.tsx`、`script-form.test.tsx`
- [新增] 变异检验 69 处：首轮 64 处被发现，1 处替换命中注释（无效，改到代码行重做），4 处逃过（回收桶计数阈值、正文只有空白的 paste 状态、弹窗小说截取长度、相似度取整），补用例后全部被发现
- 差异：作品卡切换受众重画、或页面卸载时，正在进行的语音识别会停止；旧页面不停止，识别结果继续写进已脱离页面的旧输入框
- 差异：旧 `viewScriptHome` 给 `[data-cp]` 绑复制 `wzPrompt`，页面里没有该元素，属不可达代码，未迁移；旧 `wcardOpts` 的 depth、genre、ai 三项卡片上从未渲染，未迁移
- 验证：全包 43 个文件 1278 项通过；`tsc --noEmit` 无错误；`vite build` 产物仍只有 `index.html`，`check:dist` 通过；未做浏览器验证

### web-react P5-B：作品页 `packages/web-react`

对照基准：旧模板快照 `tests/fixtures/legacy-template.1cf6f6c.html`（`viewVibeScript` 第 2963–3136 行、`genWait` / `loginGate` / `genFail` 第 2926–2962 行、上架资料第 2846–2900 行）。验证力度按 2026-11-24 决定：关键路径行为对照，不做逐节点 DOM 比较与大规模变异检验。

- [修改] 作品页替换占位：进入时写 `pl.lastVibe`、补 `vname` 与 `seed` 后调 `enterWork`；写作引擎每次刷新按地址里的分页重新进入（替代 `yqRefresh`）；卸载不调用 `stopYq`；文件名、导出名、props 不变 — `src/features/work/WorkPage.tsx`
- [新增] 状态页：登录闸（`doLogin` 后重进，期间已离开本页则不重进）、等待页（秒表；旧版云端作业每 8 秒轮询 `GET /jobs/:id`，90 秒未建单记为出错）、失败页（再写一次、先看草稿）— `src/features/work/StatusViews.tsx`
- [新增] 作品页主体：标题与写作进度（忙线提示、出错后接着写）、统计、五个分页按钮、编辑作品、AI 审稿（复制提示词并打开对应网站）；分页切换写 `pl.vibeTab`、`replaceState` 改地址、`setNavRoute` 进入作品上下文 — `src/features/work/ReadyView.tsx`、`model.ts`、`CopyBtn.tsx`
- [新增] 分页：各集大纲（策划卡、分集表、分集大纲弹窗、跳到剧情对话并滚动）、剧情对话（`sxHL` 高亮、不在写时可重写单集）、角色资产库（角色 / 场景切换，点卡片写 `pl.assetSeed`、`pl.assetPick` 跳资产库）、分镜图（时长与素材数、弹层播放器、编辑与去生成跳 `#/assembler?ep=作品.集`）— `src/features/work/tabs/OutlineTab.tsx`、`ScriptTab.tsx`、`AssetsTab.tsx`、`BoardTab.tsx`、`Vm.tsx`
- [新增] 上架资料：`listingSources` + `yqChat`（2500 tokens，高尺度用 `YQ_HOT`）+ `listingClean` 写回作品；逐行复制、复制全部、下载 .txt（带 BOM）、重新生成；生成中状态为模块级，离开再回来仍显示 — `src/features/work/tabs/ListingTab.tsx`、`listing-busy.ts`
- [新增] 导出：项目 ZIP 与 XTASY 导入包（文件清单、顺序、JSON 键序、BOM 规则同旧页面），XTASY 另开新窗口 — `src/features/work/export.ts`、`ReadyView.tsx`
- [新增] 新旧行为对照 29 项：旧页面在 jsdom 整页实跑，新组件同种子同桩（时钟、随机数、fetch、剪贴板、下载、新窗口），每步比较关键区块文字、`pl.*` 原文、请求、hash、提示条、下载文件逐字节、剪贴板、侧栏上下文、是否在写、上架资料入口参数；写作引擎两边打桩 — `tests/parity/work-harness.tsx`、`work.test.tsx`
- [新增] 组件测试 7 项：StrictMode 只开写一次、卸载不停止并续写、刷新重进、秒表、分页副作用、滚动与弹层 Esc、导出清单 — `tests/unit/work-page.test.tsx`
- 差异：地址里分页不存在（如 `/xyz`）时旧页面画侧栏抛错，新页面不抛错，显示同旧页面（分页不高亮、内容为空、侧栏不进作品上下文）
- 差异：旧页面在登录请求返回前已离开作品页时会把作品页画到当前页上，新页面不再进入；旧页面离开作品页时打开着的分镜弹层不关闭，新页面随卸载关闭
- 验证：全包 45 个文件 1314 项通过（新增 36 项）；`tsc --noEmit` 无错误；`vite build` 与 `check:dist` 通过；未做浏览器验证

### web-react P6-C：错误边界、语音输入合并与锁文件对齐 `packages/web-react`

- [新增] 路由错误边界：页面渲染期抛错时不白屏，保留上一次成功渲染的页面并在控制台记录错误（同旧页面停在上一页）；没有上一页，或保留的上一页再次抛错时，显示“页面出错了”提示与刷新按钮；路由变化（每次 hashchange）自动复位重试；正常路径不增加任何 DOM 节点 — `src/app/ErrorBoundary.tsx`
- [修改] `App` 在 `RouteView` 外层接入错误边界，`routes.ts`、`RouteView.tsx` 未改 — `src/app/App.tsx`
- [新增] 错误边界测试 9 项：正常路径无额外节点、抛错保留上一页并记录错误、连续出错停在最后成功页、路由变化复位、无上一页时提示与刷新按钮、保留页再抛错退回提示，以及 `App` 接入后的整体行为 — `tests/unit/error-boundary.test.tsx`、`tests/unit/app-error-boundary.test.tsx`
- [修改] 合并两份语音输入实现：对话框、作品卡故事框与独家点子框用的 `useMic`，和资产编辑器的话筒，合为 `lib/speech.ts` 一份识别逻辑（`useMic` 增加受控值写回方式 `listenText`）；识别参数、分隔规则、DOM、报错文案不变 — `src/lib/speech.ts`
- [新增] 资产编辑器话筒组件改放共享位置，基于 `useMic` — `src/components/MicButton.tsx`
- [删除] 重复实现：原 `features/pro-chat/card/speech.ts`（移到 `lib/speech.ts`）、`features/assets/Mic.tsx`（移到 `components/MicButton.tsx`） — `src/features/pro-chat/card/speech.ts`、`src/features/assets/Mic.tsx`
- [修改] 调用方只换引用：`Chat.tsx`、`WorkCard.tsx`、`AssetEditorPage.tsx`（`speechRec` 改 `speechCtor`） — `src/features/pro-chat/Chat.tsx`、`src/features/pro-chat/card/WorkCard.tsx`、`src/features/assets/AssetEditorPage.tsx`
- [修改] 根锁文件里 web-react 的 `engines` 记录对齐 `packages/web-react/package.json`（`^22.22.2 || ^24.15.0 || >=26.0.0`，与 jsdom 31 的要求一致）；此前每次 `npm install` 都会改写这一行；只改这一行，未升级或新增任何依赖 — `package-lock.json`
- 验证：全包 47 个文件 1323 项通过（新增 9 项，既有对照测试未改动，麦克风相关 45 项结果不变）；`tsc --noEmit` 无错误；`vite build` 与 `check:dist` 通过；`npm ci` 后与 `npm install` 后 `git status` 均干净；Dockerfile 的 build、deps 两个阶段构建通过；未做浏览器验证

### web-react P6-A：追平 f331924（资产回收桶与共用多选）`packages/web-react`

对照基准：由 `1cf6f6c` 推进到 `f331924`（`git log` 核对：两者之间 `site-template.html` 只有这一次改动，也是开工时的最新改动）。验证力度按 2026-11-24 决定：关键路径行为对照。

- [新增] 资产回收桶页 `#/assets-trash`（旧 `viewAssetTrash`）：剩余天数、清空回收桶、还原到我的资产末尾、永久删除，进入与每次写回后清理过期项 — `src/features/assets/AssetTrashPage.tsx`、`trash-store.ts`
- [新增] 领域函数 `purgeAssetTrash`（旧同名函数的纯逻辑：只在有过期项时写回，缺 `trashed` 的项随之丢掉）— `src/domain/asset-trash.ts`
- [新增] 存储键 `assetsTrash`，键数 18 → 19 — `src/lib/storage.ts`
- [新增] 路由 `#/assets-trash` 解析为 `{ view: 'tool', tool: 'assets', trash: true }`，分派到回收桶页 — `src/app/routes.ts`、`src/app/RouteView.tsx`
- [修改] 我的资产：去掉每张卡的“删除”，改为“删除资产”选择模式（勾选框、全选按已选顺序补齐、取消、移到回收桶确认框与提示条），按勾选顺序放到回收桶最前；标题右侧新增回收桶入口与计数；进入时先清理过期项 — `src/features/assets/AssetsHomePage.tsx`
- [新增] 选择模式样式 `.picking …`（旧模板由 `.works.picking` 放宽而来；`legacy.css` 不改，P6-D 拆分时并回去）— `src/features/assets/assets.css`
- [修改] 作品页多选同旧 `pickMode`：底栏按钮 `id="pkAll|pkCancel|pkGo"` 改为 `data-pk="all|x|go"`，确认框文案随旧模板改为“把 N 部移到回收桶？” — `src/features/pro-chat/ScriptHomePage.tsx`
- [修改] 固定快照换成 `legacy-template.f331924.html`（332,119 字节，sha256 `21bd18c2…6500`），删除 `1cf6f6c` 快照（留在 git 历史）；README 改写为可重复的追平 SOP；统一入口与守卫指向新快照 — `tests/fixtures/`、`tests/parity/legacy.ts`、`tests/unit/legacy-snapshot.test.ts`、`packages/web-react/README.md`
- [修改] 测试随新模板改写：资产首页涉及 `data-del` 的 4 项用例（旧模板已删掉该按钮）改写为选择模式、过期清理与回收桶入口的 11 项；作品页用例的按钮选择器与确认框文案；键表加 `assetsTrash`；路由用例加 3 个 `#/assets-trash` 地址 — `tests/parity/assets-home.test.tsx`、`pro-home.test.tsx`、`lib.test.ts`、`shell.test.ts`、`tests/unit/assets.test.tsx`
- [新增] 回收桶新旧对照 13 项（空、有数据、过期清理、缺时间项、返回、还原、永久删除、清空、完整流程）、`purgeAssetTrash` 7 组新旧对照、StrictMode 组件测试 2 项 — `tests/parity/assets-trash.test.tsx`、`domain-base.test.ts`、`tests/unit/assets.test.tsx`
- 验证：变基到 P6-C 之后全包 48 个文件 1350 项（本节新增 27 项），默认（固定快照）与 `LEGACY_TEMPLATE=latest` 都 0 失败；`tsc --noEmit`、`vite build`、`check:dist` 通过；未做浏览器验证

### GitLab 镜像接入（容器服务模板 `outdoor/service-template`）

依据模板 main `2f28dff9`。组件名 `outdoor-tianji`，制品名 `app`。接入申请材料只写在 Obsidian 项目文档里，未发送。

- [新增] MR 与受保护分支校验 `.gitlab-ci.yml`，与模板逐字一致；Runner 标签沿用模板默认 `devops-verify` 占位，待管理员提供 — `.gitlab-ci.yml`
- [新增] 与中央 CI（`devops/artifacts`）的约定文件，与模板逐字一致：`build-image.sh`、`manifest.py` 及 4 份 `test_*.py` — `.gitlab/`
- [新增] `plan.py`：相对模板只改 `RUNNER = 'outdoor-tianji'` 与 `CHECKS = ('policy', 'web', 'worker', 'web-react')`；`IMAGES` 保持 `{'app': ('Dockerfile', '.')}` — `.gitlab/plan.py`
- [新增] `verify.sh` 项目检查：`web`（`build.py site`，只需 Python）；`worker`（类型检查 + 测试，没设 `TEST_DATABASE_URL` 时 20 项数据库集成测试跳过并打印提示）；`web-react`（类型检查、测试、`vite build`、`check:dist`）；后两项缺 npm 时明确失败；没有 `node_modules` 时先 `npm ci` — `.gitlab/verify.sh`
- [新增] 检查工具链 `Dockerfile.ci`：模板的 Python 3.12 基础镜像加官方 Node.js 24 与 npm，两个基础镜像都固定 digest — `.gitlab/Dockerfile.ci`
- [新增] 运行配置键名示例（只有键名与公开默认值，密钥只列名字）— `config/variables.example.json`
- [修改] `.dockerignore` 补模板项：`*.pem`、`*.key`、`.gitlab-ci.yml`、`.gitlab/`、`config/`、CI 产物；`.gitignore` 补 `.env.*`（保留 `!.env.example`）、`*.pem`、`*.key`、CI 产物 — `.dockerignore`、`.gitignore`
- [修改] Dockerfile：4 个基础镜像固定 digest（多架构索引）；`USER node` 改为固定数字 `USER 1000:1000`；去掉 `# syntax=docker/dockerfile:1`，中央 CI 的 BuildKit 用内置前端，不再拉取 syntax 镜像 — `Dockerfile`
- [修改] worker README 容器镜像一节：数字 UID、只读根文件系统、amd64 schema-engine — `packages/worker/README.md`
- 健康检查沿用已有的 `GET /`（无需登录与 Origin，返回 `{ok:true}`），未新增接口，后端代码未改
- 验证：本机 macOS 上 `policy` 有 1 项失败（模板测试桩用 GNU `stat -c`，只能在 Linux 跑），其余通过；在 `.gitlab/Dockerfile.ci` 构建的 amd64 镜像里跑 README 的循环命令，接临时 PostgreSQL 16 时 4 项检查全过（policy 15 项、worker 23 项、web-react 1350 项）；不接数据库时 worker 3 过 20 跳过并打印提示；用模板的纯 Python 镜像跑时 `worker` 明确失败（npm not found）
- 验证（镜像）：`docker build --platform linux/amd64` 通过，镜像 amd64、`User=1000:1000`，含 `schema-engine-linux-musl-openssl-3.0.x`；`docker run --read-only --tmpfs /tmp` 下空库 `migrate:status` 退出码 1、服务拒绝启动，`migrate` 成功后 `migrate:status` 为最新；服务启动后 `GET /` 200、登录、`/me`、保存与读取作品正常，根文件系统写入被拒；不挂 `/tmp` 时 `migrate:status` 与服务也正常；`docker stop` 退出码 0
