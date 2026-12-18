# Changelog

## v0.2.0 (2026-12-18) — 子窗口面板「子智能体（全部）」分区 · 官方 forge 停更告警根因报告

- **feat(panel): 子窗口会话面板子智能体分区补全（官方空目录隐藏的插件侧补全）**
  - **现象**：官方 0.3.0-rc.1「≡」会话面板在主会话显示 环境/子智能体 分区，进入子智能体窗口后「子智能体」分区缺失（子窗口左上角的标签+切换器为官方并存表面，非回退）——第五轮真机验收反馈。
  - **根因**（官方域裁定，非官方缺陷）：官方面板的子智能体活动分区列**当前会话自身的后代**（`subagentActivities` 递归 `subagentCatalog` 投影），无后代的子会话列表为空 → 官方面板对空活动分区整节隐藏；官方 README 明文「root and child conversations alike … absent or empty catalog omits the section」。
  - **修复**：插件在官方多贡献者分区槽 `conversation.session.panel.section` 注册「子智能体（全部）」分区（id `subagent-plus.roster`，order 205）——**仅子会话渲染**（根会话 return null 让位官方分区），列**根会话**全部可达后代，遍历语义逐条镜像官方投影（先序 / external 叶不导航不递归 / migration-required 分支停 / 环防护），每行经官方地址 `{parentSessionId=直接父, childSessionId, mode}` 跳转并收起面板；当前子会话行 check＋`aria-current` 标记；标题计数走官方 `conversation.session.panel.section.actions` keyed 槽(第七轮订正:措辞原作「计数徽章」,实为槽分区计数——样式见第七轮追加)；超 5 行且余 ≥2 走官方 fold 工厂。状态经 `uiSession.sessionStatus` 惰性探测（缺服务回退列表行 `running`）；目录预热镜像官方 `prepareCatalog`（根＋逐非 external 子项）。全部注册经 `ctx.slots.inject` 休眠通道——宿主未声明槽（<v0.2.3-alpha.1）即不运行，裸 `register` 在未声明槽名上装载即抛，禁用；组件无 ctx，动作经注册 `inject` 工厂闭包携带（`ctx.get` 逐次惰性，保 0.2.x 装载性）。禁用插件 → 槽无注册 → 官方面板原样（list 槽多贡献者，无单槽空回退陷阱）。
  - **预防**：接管官方表面前必核**该表面的隐藏规则**——本例官方「空活动分区整节隐藏」让设计上应在子会话呈现的分区静默消失，形成「断代观感」；多贡献者槽接管时非目标形态必须让位（根会话 return null），否则双分区叠加。
- **第六轮追加（用户验收建议）——名册官方序对齐 + 琥珀当前行 + 1/3 锚定 + 旧切换器隐退**：
  - **行序对齐官方**：官方「子智能体」活动分区排序为 ongoing 优先＋活动时间降序（`ActivitySection.tsx:109-122` `groupActivityItems`/`compareByLatest:85-93`，稳定排序平手回退先序；非数值时间排最后）——名册新增纯函数 `orderRosterRows` 逐条镜像（running 优先→最新在前→平手保先序→非有限时间视为最旧），取代 R5 的纯先序呈现；
  - **当前行琥珀**：名册当前行染 `--dsw-alias-state-warn-primary`（与琥珀模型标签同辨识 token；check 图标随行染色，时间列保官方三级色）——切换器弹窗退役后「所处哪个子智能体」的辨识职能由名册承担；
  - **展开即锚定**：「≡」浮层每次开启重挂载面板（`SessionPanel.tsx:268-292`，160ms 退场）→ 名册在挂载时把当前行锚到面板视口自上而下约 1/3 处（纯函数 `anchorScrollTop`，`useLayoutEffect`＋每挂载一次的 `anchoredRef`：状态翻转不重锚、用户滚后不拉回；预热后行首次出现仍锚一次）；接受后果三条在 ruling 披露（环境分区滚出视口／预热期滚动会被一次跳正／dock→overlay 直切不重挂不重锚）；
  - **取消折叠**（锚定与折叠互斥：官方折叠对全已完成列表默认显示 0 行会藏锚行）——移除 fold 工厂/foldWindow/fold 语言键，99+ 行全渲染＝官方展开态同款；取代 R5 硬规则⑧（ruling 引注原文）；
  - **旧切换器隐退**：官方 `conversation.session.header.lineage` single 槽官方注册无 priority——插件 `priority: -1` 完全位移官方切换器（单槽最低优先级者渲染并位移官方 fallback；禁用插件即官方零改动回归）；位移组件按 crumb 自身列表行 origin 判定（subagent crumb 渲染官方 fallback 形态——祖先=可点按钮、最后位=当前标题 span——其余一律 null：根/侧窗保持恰一份标题；**审核修正**：官方对根/侧窗 last crumb 是 additive 派发（`fallback:null`），窗口标记守卫会让侧会话祖先链上的 subagent crumb 消失，故守卫走 crumb origin 而非窗口标记）；crumb 视觉全值复刻官方 `ConversationRoot.module.css`（`.crumb`/`.crumbCurrent`/hover，经 PAGE_STYLE_CSS）；切换器独有职能随位移不可达（行内打开侧边栏/树形嵌套展开/目录错误重试）——文档如实披露，名册已覆盖跳转/状态/当前标记/时长/令牌数；**取代 R5-1「切换器不动」裁定**（用户本轮明示）；已成死码的切换器树琥珀 CSS 规则同笔移除（插件启用时该树不再挂载，禁用时样式本就不注入）。
- **第七轮追加（用户验收反馈）——名册计数官方一致性 + 非全屏到达不展开的官方域定性**：
  - **计数样式对齐官方槽分区惯用形**：官方紧贴标题的 16px 小徽章为活动分区专属（`SessionPanel.tsx:332` 硬编码 `kind==='activity'`），槽分区不可达；官方第一方槽分区计数先例（forge 变更请求 `.count`＋官方面板自己的折叠条注释自证「the type of the counts beside the section titles」）为 **12px 三级色等宽数字**——名册计数 `data-dsmp-roster-count` 采同一三件套（`color: var(--dsw-alias-label-tertiary); font: var(--dsw-font-xxs-12); font-variant-numeric: tabular-nums;`），消除裸大数字继承标题字号的观感差；座位语义披露：标题行悬停拖拽手柄会按官方规则暂隐行末计数（所有槽分区同享，非缺陷）。
  - **非全屏跳转面板不展开＝官方设计语义（定性报告归档 `docs/takeover/2026-12-17-r2/official-session-panel-overlay.md`，零代码修复）**：官方双模=dock 常驻（单一持久偏好）＋overlay（每会话、内存态、仅用户手势、至多一个、不自现——官方 README/设计笔记成文）；导航动作不写面板状态；缝隙狩猎结论=插件侧无正当缝隙（可见性态私有、`openOverlay` 全仓不存在、ui-workspace 无导航事件；合成点击 toggle 技术可达但破坏共享 dock 偏好＋绕过成文语义＋手势伪造,considered-and-rejected）；同族 6 项差异全扫（初始可见性/island 摘要/焦点返还/分区顺序/旧 overlay 隐式关闭/侧边栏无 toggle——最后一项为官方 gap）；最小官方修复方案 A（暴露 `sessionPanel` 服务）/B（面板包自观察 mainView）并列供官方择。注记：island 摘要只覆盖活动分区,静态槽名册不上岛（R5-5）。
- **第八轮追加（用户验收反馈「详情页一直像 README」）——插件页·详细介绍卡统一标准化交付**：
  - **四路取证定性（如实答复用户三问）**：①SKILL 正式名=「插件页·详细介绍」，行数 16-22/双语对等/高度预算（720px 视口约 456px，`scrollHeight ≤ clientHeight` 设计上不滚动）规范全部在册——用户表述无错；②截图页面实渲染标准卡非 README（视觉鉴定：卡节标题可见、README 独有标题零出现；官方渲染链只渲染一个文档，meta.detail 有效则 README 不可达）；③观感根因=官方 `DetailDocument` 对一切详情文档设 `min(560px,60vh)` 滚动上限（滚动≠README）＋**R5-R7 三轮加料把卡撑肥**（名册条 233 显示字符≈5-6 折行，总渲染行≈20+ 超出高度预算——真不合规）＋卡↔README 逐字克隆句（名册句≥27 字）＋卡↔meta.description 残留 9 字重叠；④流程缺陷入账：历轮验证=源码树推断+tarball grep，无一轮真正渲染过已装详情页；用户验收清单发放但未机械断言、未记录关闭；历史档案不存在第三轮口头答复所引「v0.1.0 独有文案证」表述（实档为 R2-G3 的 v0.0.5 文案句）——汇报失真教训入 dont-do。对 R2-O1「观感消解」断言追记订正：R5-7 膨胀后不再成立。
  - **修复（统一于 SKILL 标准件，用户裁定方向）**：①卡按官方模板件同构重写（「它做什么」**5 条一行一条**——用户裁定条数；策略路由/能力排位/健康接管/窗口辨识[标签+名册合并]/子智能体名册；zh/en 同 21 行）；②`locale/{zh,en}.json` description 修剪为一句；③**采纳 SKILL 自带卡契约测试** `tests/package-meta.spec.ts`（按技能模板协议复制，22 断言——三层对等/同行数/16-22 预算/白名单+exports），运行实证其**拦不住内容膨胀**（旧卡 22/22 全绿）——据此新增**扩展守卫** `tests/plugin-page-card.spec.ts` 补两真空档：指纹互斥（README 独有标题全标题锚必不在卡/卡独有节标题必不在 README，zh+en 双侧）、克隆重叠（规范化后任一连续共享串 ≥8 CJK/≥16 ASCII 即红，双对适用：卡↔description、卡↔README，**按卡内单行为比对单元**防跨行幻影；URL/标题行豁免）、渲染行代理（非标题文本 ≤13 折行，对 456px 预算的 jsdom 替代）；**红→绿可证**：旧卡 6 红（4 克隆+2 高度）→标准化卡 0 红；④验收协议沉淀：e2e-manual 增「详情卡验收三查」硬门（结构/指纹/高度，DevTools 实测），每个触卡轮次必须渲染面闭环并记录关闭；⑤**顺带修正**：README.en.md 删除陈旧 maxTokens「dropped」段（与其自身 :95 正确句自相矛盾；zh 侧与 v0.2.0 实际一致——宿主原生继承，插件零 maxTokens 代码）。
- **治理（第八轮）——宿主域观察项登记簿建立 `docs/upgrade/watch-items.md`（用户裁定：本地存档、后续迭代与官方升线时跟踪，现阶段暂不处理）**：W-01 子会话面板 forge 停更告警、W-02 窄窗跳入子窗面板不自动展开——两案根因已定、官方修复方案已在档（R5/R7 轮报告），各附升线触发器与回归清单；宿主升线轮次过 MAINTENANCE 复核表前必先过本表，官方修复落地→核验回归→条目消解记录。此前「未完成项」表述自本轮起统一收编为本登记簿跟踪。
- **第九轮追加（R9-0 发布暂缓裁定后的系统性审核整改）——全面复审 2×P2+21×P3 清零**：三路独立审计（宿主/客户端/文档治理）合并分级 `docs/takeover/2026-12-17-r2/r9-audit-findings.md`（无 P0/P1），整改清单经独立审核（96 次源核验，修正四处修复设计：A5 缩至 candidateRoutes 选择视图/A2 resolveText plain prop/B4 哨兵独立表不入 tierCache/B5 默认档载重门）后人工批准执行，每批红→绿硬证：
  - **fix(host) by-name 同步钩子注册门禁（H-F1，P2）**：宿主先 await `agent/created` 后才落 residency，创建期 namesOf 必 UNAUTHORIZED→注册检查从不运行；`agent/inbox/claimed` 同步钩子此前只查健康不查注册→退役模型的映射行仍被 select、首个请求 NO_ADAPTER。rederive 尾部刷新候选注册 verdict 快照（同 in-flight promise，宿主 await 链保序），钩子读快照拒绝未注册映射行；llm 缺席保持现行为（0.2.x 兼容）；步边界活检查链接管。红证：旧码 claimed 实选未注册路由 1 次（bug 复现）。
  - **fix(client) 徽章按活动语言解析+官方几何复述（C-1/C-2，P2）**：注册注入面携带 `resolveText: text => ctx.locale.resolveText(text)`（官方 ModelSelectInjected 同式 plain prop），zh 环境徽章不再锁 en（「推荐」vs "Recommended"）；官方 `.badgedName` 三规则（flex 行/名称 ellipsis/徽章不缩）经 PAGE_STYLE_CSS 复述（Tag 不转发 data-*，包裹 span 承锚）。红证：旧码 4 断言红。
  - **fix(host) 档位查询超时护栏（B4）**：挂起的 resolveModelInfo 永久卡死派生（每个后续子代理创建都在等）——8s race+AbortSignal+60s 限时哨兵表（独立于 tierCache，adapters-updated 双清，弃查询 late-rejection 吸收）。红证：旧码测试超时 3011ms。
  - **fix(host) memo 档位重物化（B5）**：无档位窗口期铸成的 by-name memo 此前终身钉死空档——命中时按自身关键词重匹配当前派生行刷新路由，仅默认档模式（存储行空档=用户故意选择，门禁同笔钉死）。
  - **fix(strategy/roster/client) P3 行为批**：凭据族三码入冷却表（ACCOUNT_SIGN_IN_REQUIRED/ACCOUNT_TOKEN_INVALID/MISSING_CREDENTIAL；NO_CREDENTIAL_STORE 有据排除）；候选重复路由选择视图去重（首现胜，拒载契约不动）；名册 done 行时间对齐官方三分支；名册年龄官方三态时钟（1s/30s/无 timer）；目录加载中失效 dirty 锁存尾随重跑；save.* 文案 t 参数化（$ 序列风险消除）；legacyDiff 注释实参订正。
  - **docs 治理 11 项清零**：registry.npmjs.org 直查核数（已发布 0.0.0-stage…0.0.4、latest=0.0.4；0.0.5 有 CHANGELOG 行从未 npm 发布——published 注释两态改写）；README/README.en 陈戳清扫（latest=0.0.4；en 补 ADR 0010 与 nameMapDefaults 配置行；默认映射 v0.0.4→v0.2.0；琥珀标签 v0.1.0→v0.2.0）；e2e-manual 面板用例 D15→D18（让位 G 轮被知识库引用的 D15）；双语卡 engines 披露（admits 0.2.0-rc.1 for load only——卡高度代理当场拦截首个措辞，瘦身回预算内）；release.yml P7 补 locale/*.json+`./client`⇒lib/client.js 断言（SKILL 模板对齐；--tarball 占位扫描降级 W-03）；AGENTS 阶梯守卫同笔义务；dont-do 区间滚动注记；breakage.md 冻结件加日期订正脚注。
  - **test 补测批**：D1 宿主创建序专测（UNAUTHORIZED 窗口→claimed 门禁→失败接管全链）、D2 凭据码用例、目录竞态、$ 序列、名册 tick 三态、memo 漂移+门禁、查询超时、badgedNameOrder 纯函数；全量 **486/486**（复核订正：T12 自身 2 测已越 484，原记 484 为冻结时点数）。D4 五项渐进清单具名入档（不阻塞）。
- **第十轮追加（用户 en 实测反馈）——设置卡头部按钮行 en 布局溢出结构修复（官方 fold-head idiom 对齐）**：
  - **现象**（用户英文界面截图红框）：Team 区头部行动钮行挤占——"Restore Defaults" 按钮**内部文字折成两行**（按钮变高失齐）、"Scoring source" 被挤到独立右对齐第二行并与说明段挤占；zh 界面同排四钮整洁单行。
  - **根因**：头部行样式按 zh 字宽时代定型——行样式无 wrap（溢出挤压子项而非换行）、按钮无 nowrap（受挤时按钮内标签内部折行，违背官方成文惯例「按钮内文字永不折行」）、reset 钮在唯一 wrap 容器（行动簇）之外。en 四钮行 ≈606px（M/N 轮文字缩减后）vs 设置模态内容列 ≈536px；zh ≈406px 恒放得下。M/N 轮已把标题/标签/内边距/flash 文案缩尽（§3g 档案自证），文字弹药耗尽，结构修复为唯一正解。
  - **修复**（官方 0.3.0-rc.1 源核验锚定）：`cardHeaderRowStyle` 加 `flexWrap`+官方双值 gap `4px 8px`（官方 `.foldHead` ModelsSection.module.css:545-551 同款；不溢出零视觉变化）；`resetButtonStyle` 加 `whiteSpace: nowrap`（官方 `.failureRetry` 同语义）；新增 `headerActionsStyle`（官方 `.foldActions` 同构+`flex:none`+nowrap：行动组整组迁移、每折行上右对齐、组内永不散架；三处刻意偏差成文注明：gap 8 保现距/组级 nowrap 强保证/省 minHeight 28 因插件头行 26px；<400px 极窄时组溢出边而非散架=官方同款取舍）；Team 头 reset 钮并入行动组、删两头部 flex spacer（组的 auto margin 独占自由空间）；钉定态路由头双选择器同笔成组（同族已证实 en 溢出面）。守卫 `tests/client/settings-layout.spec.ts`：值断言+区域作用域源断言（两头块无 spacer；全文件另 7 处合法 spacer 存留不受扰），红 5/5 于旧码。
  - **预防**：e2e-manual 增「布局双语验收」⑦ 号硬步（zh+en 双渲染面闭环）；dont-do 两条新教训（布局验收必须双语闭环/语言长度类结构问题取结构解）。**流程缺陷如实入账**：历轮真机验收全部 zh-only，en 渲染验收记录为零——本缺陷因此穿越九轮。zh 版「候选模型清单」疑似裁字经亲核排除（h4 无 maxWidth/overflow，文字只会换行不会裁）。
  - **版本**：维持 0.2.0 折入（用户裁定，2026-12-18）；发布另裁。
- **第十一轮追加（用户双语复验反馈）——中英控件足迹网格对齐（官方 enum-picker idiom）**：
  - **现象**（用户截图比对）：R10 后 en 版无行挤占/内折行（结构修复验收实证），但中英两版排版差异仍大——en 按钮与下拉被字母占位撑宽、说明段 5-6 行文本墙，整体失却 zh 版的紧凑网格美感。用户提出两方向：默认限制字母占位/缩写；悬停显全文。
  - **可行性裁定**：两方向天然合一——「限制足迹」必须有溢出显示机制，那机制就是「悬停全文」（ellipsis+title）；「缩写」子项否决（无官方先例/伤清晰度/可及性倒退），代之以**零信息损失的去冗**（括注信息已在 ⓘ 帮助中）。锚定官方 enum-picker 惯例（`select.input max-width 240px`+成文理由「a field-width dropdown reads as a text field」+值级 ellipsis+title，R10 已独立审核过的同族锚点）。
  - **修复**：①`selectStyle` 补 maxWidth 240+ellipsis+nowrap（唯一消费方=策略下拉，en "Round-robin (in order)" 曾撑其 ~2x zh 宽）+策略下拉补 title 悬停全文（展开列表永远全文）；②`routeSelectStyle` cap 280→240 对齐官方数（en 占位符曾顶满 280 而 zh 内容宽 ~150）；③en 文案去冗：策略选项去括注（"Round-robin (in order)"→"Round-robin" 等——「in order/single model/failover」及「empty assigns nothing」均已在 ⓘ 帮助文案中）、钉定占位符精简（信息已在 pinnedRouteHelp）、defaultsHint 措辞压缩（~293→~248 字符，全部机制信息含六角色名保留）；④守卫 spec 扩四面断言（足迹 ceiling/悬停 title/去括注/文案反膨胀 ≤260）。
  - **如实披露**：zh 文案零改动（其紧凑形态为用户认可的基线）；中英像素一致不可得（按钮标签宽/文本块行数为语言固有，en 按钮 ~110-130px vs zh ~64-72px 属官方 en UI 同款形态）——本轮对齐的是**足迹网格**（cap 一致/行结构一致/悬停全文兜底）；defaultsHint 精简为措辞级（~1 行），文本块厚度差异仍存。
  - **预防**：e2e-manual ⑦ 号双语验收步补「悬停全文」子查；守卫断言防未来字符串再膨胀。
- **第十二轮追加（用户双语复验二次反馈——需求锚点修正）——Team 头四钮英文单词化+悬停全文**：
  - **现象**（用户双截图逐像素比对）：zh 版 Team 头按钮组 ~285px 仅占行宽 50%（标题+紧凑钮簇+大留白）；en 版四钮 2-3 词标签撑到 ~455px 占行宽 95%+——**同一行在两语下呈两种布局**（en 整行平铺）。
  - **根因（执行者如实入账）**：第十一轮把「限制边框占位」落在了**下拉框**足迹上，未动用户圈选的**按钮条**——「官方按钮不截断」惯例挡住了截断路径，却没推到「标签缩短」这步；**需求锚点转移**（修复施于红框之外的元素），非用户表述不清。
  - **修复（用户原提案路线：缩写+悬停完整显示）**：四钮 en 标签单词化（Restore/Export/Import/Scores），新增四个 `*Full` 键承载全文（Restore defaults/Export research/Import evaluation/Scoring source），title 以全文前缀+既有语义提示合成、aria-label 载全文（读屏器零损失）；zh 零改动（zh 全文键=短键同串）。效果：en 组宽 ~455px→~250px，与 zh ~285px 同构——两语回归**一种布局**。
  - **预防**：dont-do 新教训「用户圈选的元素即需求锚点——修复面禁自行外延/转移到红框之外的元素」；守卫 spec 钉死四词+悬停/aria 接线（红 3/3 于旧码）。
  - **第十二轮修正（用户二次裁定，同日）——悬停全文撤下**：用户裁定「语义精准的单词不需要悬停回放完整短语，中英文保持同构」；悬停 title 回归纯状态/语义提示（禁用原因/快照日期/粘贴格式/导入计数——按钮文字装不下的真信息），aria-label 锚定短词（flash 瞬态换标时的稳定名），四个 `*Full` 回放键全撤。用户「悬停未见全文」的观察如实答复：功能已实现并装进生产（装内 4 命中+守卫钉线），未见大概率系 macOS 原生 title 提示延迟（~1s）与禁用态不弹（Restore 纯默认模式禁用）——本裁定后已无关紧要。守卫 spec 改钉「无回放键」契约（红 2/2 于修正前）。**沉淀**：悬停只装状态/语义增量，不复读标签——语义精准的短标签自成完整可访问名。
- **第十三轮追加（发布前终检扫尾，用户裁定终点=release-ready）——技术债清零+rc.4 承诺核实**：
  - **分叉核验（T0）**：origin/main 的 e719ac17（CI build-before-test 顺序修复）经 `git merge-base --is-ancestor` 亲核**已在分支祖先**（分支为 origin/main 严格超集，领先 38 提交、落后 0）——预检探索报告的「分支不含 e719ac17」为 .git 元数据推断误判，如实入账；无需合并。
  - **W-03 清偿（T1，watch-item 消解）**：仓内 `release-preflight.mjs` 增加技能模板**完整 tarball 面**（locale 在包/meta.detail 目标含跨语言指向检测/治理泄露/exports 目标/files 白名单覆盖/占位扫描[CHANGELOG 豁免仅限 12 身份 token 逐组，内容占位仍报]/manifest name+description 文案）；tag 面与消息串零改动（既有 spec 全绿逐字过）。首跑抓到 13 处尖括号——逐条定性为本仓文档教学/示例占位（`<ver>` 命令示例等），按模板 caller-whitelist 钩子入白名单并钉 spec（防静默放宽）；release.yml 在 GitHub Release 创建前接线，P7 步留作 CI 冗余。新纯导出 7 断言，红 6/6 于旧脚本。
  - **D4 五项补测缺口全清（T2-T5，全量 514/514）**：roster-face 行为测试（warmRoster 经 face.prepare 官方镜像跳集行为化+EMPTY_STATUSES 恒等稳定契约，套件首个 .tsx 运行时导入经 primitives stub）；启动拒载端到端（repeated route 绕过宿主 schema 形状校验、直证插件 boot 检查——变异检查红）；防抖处置卫生（处置 plugin fiber 于 200ms 窗内取消 rederive，判别性经「根 llm 保持可达」构造——移除 disposer 变异必红）；random（seeded Math.random 无放回抽牌端到端）与 priority（首健康路由+冷却降级）经宿主接线层。至此 R9 审计的 12 项覆盖缺口全部闭（2×P2 修复批随附、D4 五项本轮、其余历轮）。
  - **rc.4 符号级核查（T6，用户裁定，报告归档 `docs/takeover/2026-12-17-r2/rc4-seam-verification.md`）**：registry `next` 线 0.3.0-rc.4 而 engines 承诺覆盖之——56 消费缝（机械派生自 src/）对照 rc.4 包逐缝判定**全绿**（含 R10 修复的官方锚 `ModelSelectInjected.resolveText` 与 model-label 槽完整类型面）；rc.2 四断代条目（chat-tools/CUA 族）与消费面零相关；rc.3/rc.4 无断代目录；vendored cordis 4.2.1 在 peer 窗内。**零命中无 P0**——engines 承诺经符号级核实成立；devDeps 维持 rc.1（与已装宿主一致）。
  - **密钥扫描装仓（T7）**：`scan-secrets.mjs` 按模板协议入仓（读回一致）；git 全历史 1255 blobs 扫描**零命中**；ci.yml 增模板同款工作树 secret-pattern 步（命中=定位候选非结论）。
  - **版本门软项证据在档（T8）**：第 9 项撞号声明入 ruling-record R13（见下）；第 10 项重号引既有裁定 R5-6（0.2.0 复用归档开发史区间号，npm 从未发布——manifest 守卫可证）。
  - **W-01/W-02 维持官方域存档**（用户裁定：属上游官方缺陷，非本插件债；升线触发器监控在册）。
- **治理（第九轮）**：三路审计原始件+整改审核原始件补归档（`r9-audit-{host,client,docs}.md`/`r9-remediation-review.md`，agent 输出逐字冻结——补治理链悬空输入）；ruling-record R9 追记四裁定；dont-do 新增「独立审核与审计方法论」四条（审计开药方须亲核/镜像陈旧数据引 packument/同步钩子异步查表=先缓存/InjectFace 仓位映射）。发布仍暂缓（R9-0 维持），另裁。
- **feat(panel): 分区槽走真类型面（B1 探针修正）**：npm 探针证实 `dsh-client-ui-session-panel` / `-session-status` / `-workspace` 均有 0.3.0-rc.1 在册（区别于 model-selection 仅 0.0.1-rc.3 的孤面），分区槽与 fold/行契约经真包类型面接入，免手写 SlotMap 合并的漂移风险；三个新增 devDep 均 type-only，不入运行面（client-boundary 守卫不变）。
- **docs(takeover): 官方 forge 面板流断根因报告归档**（`docs/takeover/2026-12-17-r2/official-forge-stale-row.md`，修复另轮）：子窗口「状态已停止更新 / Git 与变更请求信息可能已过时（重试）」＝官方实验包 `client-ui-forge` 的 `ConnectionRow` 由该会话 forgePanel RPC 流结束/失败点亮（无看门狗，纯流级）；子会话 origin 被官方显式跳过 prepared→live 提升（`web/controller.ts:62-63`），流参数仅从宿主内存 SessionStore 解析——已结束子会话（本轮日志实证：21:16:41 完成回收、22:10 回看面板）解析不到 → `gateway/lookup-not-found` → 断流行；「重试」对此根因无效；正在运行的子会话不触发（可证伪边界）。插件侧接管不可行（实验包内部件、无公开覆盖槽），方案 A1/A2 供官方另轮修复。
- **版本账订正**：`session-panel-entries` 官方升级指南档位于 `docs/upgrade-guide/v0.2.2-rc.3/`，**代码首入 tag 为 dsh-v0.2.3-alpha.1**（此前 ruling-record 记 v0.2.3-alpha.3 有误，订正为双记法；同文件 R2-G1 model-selector 的 v0.2.3-alpha.3 记账无误不改）；0.2.0 复用归档开发史（repo reset 前）区间号，npm 从未发布（published-list 守卫可证）。

## v0.1.0 (2026-12-17) — 徽章退役交还官方表面 · 派生档位自愈 · 琥珀子会话标签 · 插件页详情卡标准化

- **feat(label): 琥珀色子会话模型标签——辨识职能回归官方座位**:真机验收第三轮反馈(用户截图)指出徽章退役后子/主窗口失去视觉区分。官方 `conversation.input.model.label` 槽(single/session/inline,`ModelSelect.renderModelLabel` 官方默认 fallback)接管:子会话触发位标签呈琥珀色 `provider/model`(与切换弹窗同色 token `--dsw-alias-state-warn-primary`,title 悬停全文)——官方折叠态不显示的 provider 前缀随辨识一同回归;主会话与下拉行逐像素复刻官方默认(badge Tag trigger 前置/菜单后置,`Tag` 原语);禁用插件即槽无注册、官方默认零改动回归。类型面:声明包 0.3.0-rc.1 未发布 npm,槽名经插件侧 SlotMap declaration merge + 结构化 owner 视图接入。**第四轮追加(用户验收建议)**:前缀统一到全会话——主/子会话的折叠标签与根菜单当前值行均带标准色 `provider/` 前缀(悬停显示供应商名),琥珀差异化仅保留子会话触发位;下拉选项行保持官方默认(分组标题已示供应商)。

- **fix(effort)!: 派生行档位（reasoning effort）空值固化链修复**
  - **现象**：候选配置档位 `medium`，子代理官方模型选择器却显示 `Low`（且 0.3.0 输入栏徽章无档位段）——0.3.0-rc.1 宿主真机测试发现（会话日志取证：seq 4 策略选择 `{sz, medium}` 落盘正确，seq 8 被 by-name 派生行以无档位选择覆写，适配器默认 `low` 物化）。
  - **根因**（取证判决 `docs/takeover/2026-12-17-r2/a1-effort-forensics.md`）：① `catalogueExtrasOf` 对「成功返回但无档位表」的 resolveModelInfo 结果**无条件缓存**——一次瞬时失败形态污染缓存直到下一次适配器事件；② 空档位派生照样 settle 无自愈；③ by-name 覆写与步边界「路由相等即不刷新」同类——同路由上的档位漂移永不修正。
  - **修复**：① 仅 `efforts !== undefined` 才入缓存（空结果与 throw 同等待遇不缓存→每次子代理创建 await 的 rederive 自愈）；② 步边界检查改为「路由相等但档位与意图不符时刷新选择」。
  - **预防**：派生输入（resolveModelInfo 档位表）的缓存键必须区分「成功但有缺」与「完整成功」；路由相等守卫须比较全部被管理维度。测试锁定：`load.spec`「effort-less 结果不缓存自愈」+「步边界档位漂移刷新」两用例。
  - **设计内行为澄清**：派生模板有意让 test/qa 族行跑 `lowest` 档（ADR 0013/0014 分层）——`test-*` 名子代理修复后仍将跑**显式** `low`（非适配器默认）；非关键词名子代理按候选配置档位运行。
- **feat(badge)!: 输入栏徽章退役——官方已拥有该表面**：宿主 v0.2.3-alpha.3（`04a735f556`/`28eff4efd0`/`e65f956950`）起，continuable 子会话的官方模型选择器渲染子代理自身持久 `modelSelection` 投影（可经 `subagents.selectModelByUser` 切换）——0.2.x 时代徽章作为唯一信息源的前提消亡，保留即同栏重复同源信息（用户截图实锤双显示）。移除：`badge.tsx`/孤儿 `styles.ts`/`badgeRoute`/注册/`badge.aria` 键/6 测试用例/11 处文档面；策略来源信息保留于转录通知行。provider 身份仍可达（官方选择器展开菜单分组标题）。
- **feat(card): 插件页详情卡标准化至技能标准结构**：补「设置与使用」段；「关闭」与「兼容」合并；尾行补「问题反馈与版本发布」repo 链接；tagline 重写为与列表描述差异化的定位句（消除同屏三处近重复观感）。
- **docs(takeover): 第二轮审核档案落 `docs/takeover/2026-12-17-r2/`**（effort 取证判决书/差距报告/A3 交叉验证条件吸收/裁定记录）；F3 `provider-managed` 守卫重定性为 watch item（0.3.0-rc.1 `subagent` 设置命名空间为纯数字 schema，该值仅存在于 tool-subagent 自身 Config——插件不编辑该面，当前不可达；回看触发＝宿主扩宽该 schema）。

## v0.0.5 (2026-12-17) — DSH 0.3.0 宿主线适配（models-remote 断代修复）

- **fix(host-adapt)!: 模型目录双通道（官方 `models-remote` 断代跟进）**
  - **现象**：DSH 0.3.0-rc.1 宿主上设置卡报「模型目录加载失败，模型下拉暂不可用」，候选行全部
    「当前不可用（目录中不存在）」；且旧 peer 上界 `<0.3.0` 将在 stable 0.3.0 发布当日整包拒装。
  - **根因**：官方 v0.2.3-alpha.3 断代条目 `models-remote`——`remote.session.modelCatalog()` RPC
    已移除，目录迁至 `remote.models.catalog()`（settings-controller `ModelController`，信封
    `{ok, value|error}`）；插件仍调旧 RPC 必然失败 → `catalogFailed` 横幅＋空路由表。叠加
    devDependencies 滞留 0.2.1-rc.3 线（react 18 类型面对不上宿主 React 19.3 运行面）。
  - **修复**：① 目录加载经 `loadCatalog` 双通道——`remote.models` namespace 逐次惰性探测
    （`ctx.get`，禁 `ctx.remote.models` 属性链：未静态 inject 会抛；禁 apply 期快照：装配顺序
    是他包实现细节，逐次探测才能后挂自愈）优先，0.2.x 旧 RPC 结构化兜底；② 失效事件族补齐
    `llm/models-updated`＋`credentials/record-updated`＋`credentials/reference-updated`
    （无条件注册——`$on` 无键校验，不触发的宿主上是休眠监听）；③ 准入双声明同笔：peer
    `@deepseek-ai/dsh-llm` 上界抬至 `<0.4.0`＋新增 `engines.dsh` 同值声明；④ devDependencies
    全系对齐 0.3.0-rc.1 线（react 19.3 类型面、cordis 4.2.0、补 dsh-credentials 声明依赖）；
    ⑤ typecheck 暴露面四处机械迁移（mock Agent cast / pre-step payload 必填化 /
    ReasoningEffortId branded 类型 / 旧 RPC 结构化视图）。
  - **预防**：宿主升线先跑官方 `docs/upgrade-guide/` 索引法（区间目录逐条对仓扫描，见
    docs/upgrade/2026-12-17-breakage.md），再动仓；devDependencies 随宿主发版节奏对齐，滞留旧线
    等于对着运行面永不使用的类型做校验。
- docs(takeover): 完整接管审核档案落 docs/takeover/2026-12-17/（项目概况/功能对账/合规缺口/风险登记/审核报告（A8 独立交叉验证）/用户裁定/开发计划）；断代命中清单落 docs/upgrade/2026-12-17-breakage.md。

## v0.0.4 (2026-11-23) — Team（角色关键词 → 路由）· agent.model.select() 架构 · 默认映射安装即生效（ADR 0006-0016）

- feat(team-map)!: **角色关键词子串匹配（ADR 0008）**：设置卡「Team（角色关键词 → 路由）」
  分区（≤32 行），队友名包含关键词即命中（最长优先）；未命中走策略链。
- feat(team-map)!: **agent.model.select() 架构迁移（ADR 0010）**：路由在子智能体创建时经
  官方 API 选定（0.2.2+ 正规通道），替代已禁用的 agent/request 瀑布改写。健康降级在步边界
  生效（宿主禁止步中换路）。异常封堵：创建监听器内任何错误降级不冒泡（防回滚子代理创建）。
- feat(team-map): **双源名字解析（ADR 0012）**：0.2.0 宿主 roster/tryMembership → 0.2.2+
  宿主 `subagents.namesOf`（含 UNAUTHORIZED 创建窗口吞错）；`agent/inbox/claimed`
  确定性挂钩补选（步准备捕获 selection 之前）。
- feat(defaults)!: **默认映射安装即生效（ADR 0011→0016）**：12 行跨领域映射由候选清单按**三维度
  基准评分**派生（内置 KB 快照：LMArena text/coding＋webdev＋agent 子集 CC-BY-4.0、Aider polyglot
  Apache-2.0；rank-fraction；缺段 0.5 中位不重归一；角色族独立权重三族独立排序；未收录＝三槽最后
  备选），候选增删改全表重评＋adapter 自愈，仅 spread 策略生效（R1 门控）；编辑即 copy-on-write
  物化为自定义＋「恢复默认」常驻单按钮（禁用态内联灰显）；`nameMapDefaults` 缺省按存量迁移
  （#sync 双侧同边界归一化）。**名称猜能力（"27B 压 flash"）被实证证伪并废弃**——
  deepseek-v4.1-flash（激活 8-16B）显著强于 Qwen3.8-27B（AA 40vs20/DeepSWE 77vs42），
  同族 Flash-Next(6B激活) 亦压过 27B 稠密。取代起步按钮形态。
- feat(evaluation)!: **能力评估导入导出闭环（ADR 0016 d3，L2）**：「导出调研任务」生成候选清单＋
  双语分布位置判断提示词的 JSON 包；「导入评估」三层校验（schema 0-100 边界＋条数≤64 / 导入器
  语义——重复拒＋逐条命中反馈＋全空拒＋asOf=调研执行日 / 运行时容错——手编坏行降级不 brick）；
  `capabilityOverrides` 维度级覆盖 KB（0-100 线性 /100）；导入行列表/逐条删除/清空回退；
  评分来源与快照日期页内可见。L1 远端自动同步留位下版（LiteLLM 模式四件套）。**Z10/Z11 修正（用户两轮裁定）**：评分层
  provider 路由感知——同模型多供应商接入为一等公民（generic 评分共享＋provider 限定行逃生门、
  两段式解析、整行替换、不外溢）；导出 candidates 恢复全目录逐条（Z9 折叠撤销）；调研包改
  **单一英文 canonical prompt**＋输出契约硬化（恰好 N/自包含/禁同上/禁引用标记/自检；语言决策
  证据入 ADR）；导入重复行**自动合并**（真实回传实证修订 B-3 拒绝裁定）＋重导入保留手编限定行；
  匹配实现三处收敛＋route-miss 徽章；copyConfig 深拷修复 overrides 删除从不落盘的既有 bug。
  **Z8 修正（用户裁定）**：导出范围从候选清单
  扩至宿主完整模型目录（评估语料配置无关——导入的全目录评分在模型日后加入候选时即刻生效，
  零重复调研），上限 64→256；单次调研不追求全社区覆盖（质量坍塌），全社区动态性由 L0 快照＋
  L1 远端同步承担。
- feat(effort): **语义档位意图（ADR 0013 d1＋0014 修订）**：档位按模型实际档位表物化（梯子
  off<minimal<low<medium<high<xhigh<max，off/none 不自动选，全不在梯子按目录顺序，偶数上中位）；
  B 族改 **mid**（qwen 三族 Xhigh/Medium/Low——"medium 呢"的答案；zai 系 B=High 为有意识升档），
  各家供应商词表差异无字面 id 依赖。修复 D1：qwen 系上旧模板全部静默降默认、效果与意图相反。
- fix(config): **respectExplicit 死开关复活（ADR 0013 d4，二审 P-18）**：0010 迁移漏接导致
  UI/locale 承诺的行为运行时零引用；现于 agent/created、步边界、inbox/claimed 三处接回
  `explicitRouteOf`——显式指派（创建路由≠父路由）优先于关键词映射与策略链（钉定除外）。
- fix(ship): **交付级审计修复（S 轮，全面用户旅程审计 2🔴+7🟡+11🟢）**——🔴R-1 spread 转录通知链
  补实现（策略指派/步边界换路双语文案，e2e Flow A/B 通过标准首次有运行时背书）；🔴R-2 新装默认
  （钉定）下"未配置按名映射"反事实文案改"默认映射休眠＋激活路径"，README 补前提；Y-1 B 槽
  unknown 例外（known 池内取中位，A-1 对三槽完整成立）；Y-2 未收录行级悬停标注（死键复活）；
  Y-3 五区待保存徽标补齐（共享 anyFieldDirty 谓词与 fieldOps 同口径）；Y-4 导出剪贴板回退陷阱
  （包形态识别＋本地化提示）；Y-5 nameMapDefaults+存量行从阻塞 degraded 改非阻塞 advisory；
  Y-6 inbox/claimed 尊重路由冷却；Y-7 estimated 泛滥现状披露＋调研 prompt 增接地/校准两条款
  （完整多阶段协议婉拒，取舍记录 ADR）。G 项：strategy.md 版本头/日志串、README 路由限定行、
  导出日期本地化。
- fix(ux): **交互反馈统一（事件瞬态/状态常驻分界）**——页脚"已保存"3 秒自动消失（定时器
  卫生：新保存重启窗口/dispose 清除；失败冲突仍常驻）；导出/导入/恢复默认改**按钮级动态反馈**
  （文案瞬时替换＋边框脉冲，reduced-motion 降级纯文字），移除突兀的段落式反馈行与硬编码
  "→ clipboard"；导入被拒逐条原因移入导入面板内；limits 区双份"已保存"chip 删除；Info ⓘ
  双实现合并；死 locale 键清理。
- fix(ui): 行内模型下拉去重（用户截图命中）；悬空行显示位修复；关键词框 140→96/模型框填满
  弹性轨；删除移至**序号 chip 悬停**（行尾 × 越界；五轨→四轨）；候选行单行渲染；子窗口徽章
  maxWidth 240→360（长 id 截断）；**恢复默认按钮伪下拉修复**（误用 dsmp-select 样式带下拉箭头
  外观＋纯默认态点击零反馈——改专用按钮样式＋禁用态内联灰显＋title 说明）；Team 区**待保存徽标**
  （分区脏态即改即现，免滚底）；恢复默认后分区即时反馈（徽标出现＋按钮回禁用双信号）。
- feat(cap): nameMap 上限 16→32（ADR 0013 d5；原 16 对齐的官方 roster 已随 0.2.2-rc.2 删除，
  起步配置 12 行＋存量手工行需合并空间）。
- feat(guard): 客户端/宿主边界守卫（任意 import 形态＋宿主包名集）。
- docs: README 双语、settings/strategy 手册、ADR 0006-0013、dont-do 两条沉淀
  （跨 provider 硬编码字面档位 id／配置承诺须随迁移审计运行时引用）。
- feat(resolver)!: **模型 id 解析全面加固（F 轮，ADR 0016 3b，269-id 实证审计驱动）**：官方裸 id 别名表（`deepseek-flash`→V4.1-Flash 族——用户实测第三候选加入 Team 不重派的根因：官方目录显示名 DeepSeek-V4.1-Flash 与存储 id `deepseek-flash` 分裂，而 KB 全族键带版本中缀）；版本分隔符归一（点/连字符等价，带防 `4-32k`/`2-72b` 腐蚀守卫）；上下文后缀剥离（k3-256k→k3 族）；保守扇出级联＋**单 token 守卫**（裸厂牌永不桥接）；OpenRouter 构建期别名交叉（`--aliases-only` 免源重建、只桥接运行期折叠不了的 slug、OR 署名入 NOTICES）。
- feat(visibility): **未收录可见性契约**——kbStatusOf 三态统一驱动候选行"未收录"徽章、"N 个候选未收录"汇总行、estimatedAll 互斥、运行时混合列表一次性排除告警；导入评估对任意 id 立即翻盘（已收录并参与分配）。审计结论：全 unknown 清单照常 12 行分配（契约锁定），真正的坑是混合列表静默零分配——不再沉默。
- feat(strategy): **槽位多样性偏好**——B 中位撞 S 时向两侧外步进（等距取强侧，≥3 不同模型门）；F 在 canonical 去重池上重跑（可互换判据保护 provider 限定双路由）；用户三候选场景实测 review 族翻 deepseek-official/deepseek-flash（max 档）、三模型各占一席。

- feat(strategy)!: **G 轮：槽位占用链＋S 噪声带＋三层接管链＋同模型多入口分摊（ADR 0016 3c）**——F 撞 B 无人管致"第三候选 0 行"（占用链现按 S→B→F 全前序完备，≥3 不同模型时 F 让位给未占用最弱者）；S 槽 0.02 噪声带内非零分差按**清单顺序**裁定（用户裁定；精确平局保留结构链）；Team 行故障接管三层成链 **行模型 → 其余健康候选 → 兜底**（原先直跳兜底、候选闲置——接管路由 memoize＋计入冷却＋转录接管/兜底通知＋"不占模板行"提示行；兜底保留为终末级）；**同模型多供应商入口＝部署副本**：族内行交替分摊等权负载（双入口 6+6/12，各行按自身档位表物化；槽位胜者领头取奇数行；qualified 分化主备不拆分）。

- fix(strategy)!: **H 轮：2 候选覆盖契约（ADR 0016 3d）**——修复 [27B 首列 + Flash-Next] 全表单模型/换序翻盘的 G2 回归：多样性门 ≥3→≥2，含 ≥2 不同模型即每个至少占一族；新增**全排列覆盖不变量套件**（2-5 候选×含双入口×全 unknown×锚定估计混合——已收录模型任何排序零搁浅，F 覆盖让位跨 A-6 池，S 永远锚定严格）；钉死**双消费先序**（显式>Team 行>策略链，同一清单两消费方无分歧）；噪声带结果**就地可见**（带内分差提示行，调序即切换把关族；I 轮起并入 ⓘ）；KB text 源探测留证仍中断（2026-11-15）。

- feat(ux): **I 轮：设置页交互一致性＋KB 债务根因定性**——Team 标题 ⓘ 动态吸收"全缺 coding 主锚"与"噪声带分差"两行提示（正文不再占行）；候选清单 上移/下移/删除 改锚**行首序号**（与 Team 行同约定，IndexActionsCell 取代 RowNameCell，零新增视觉 token）；KB text 源中断定性修正为**上游 config-parquet 转换失败**（rows "temporary spike" 是症状）＋构建脚本空源自诊断＋每日自动守望（恢复即报）。

- fix(import): **J1：一键粘贴围栏容错**——真实评估回传以 ```json 围栏＋空行包裹（DSH 实测会话取证），裸 JSON.parse 误报"不是 JSON 数组"；粘贴清洗提为纯函数 parseResearchPaste（剥围栏→数组／整包误贴→友好提示／其余→invalid），applyImport 改用——复制评估结果即可直接粘贴导入。真实回传契约核验 10/10 通过（恰好 N/顺序/字段/0-100/asOf/note≤120/无同上/无引用/未压缩/接地），提示词无需再加约束。

- fix(import): **J2：网页端评估回传容错**——DeepSeek 网页聊天等执行调研提示词时的常见畸形输出全部可导入：前后散文包裹（围栏内/裸数组）、尾逗号、数值字符串（"84"→84）、白名单解包（{"results":[…]}）、多代码块取末块（修正稿优先）；**数组未闭合＝截断专报**（提示重新完整复制，不再笼统报错）；内容级不猜（模型名拼错仍走既有 route-miss/未收录反馈）。导入始终整批全有或全无，畸形输入只会得到逐条拒绝理由，绝不部分写入。

- fix(ux): **导入评估粘贴框应用后清空**——粘贴框是入口不是存储，应用成功后旧 JSON 残影会让用户误以为“导入内容长驻在输入框”；实际长驻显示在「评估来源」列表（逐行 × 删除＋一键清空按钮，均为既有能力，无需改动「恢复默认」）。

- fix(ux): **评估回退杠杆可发现性**——用户三轮询问才定位到「清空」按钮＝设计证据：回退一键改为全尺寸主控件「一键清除评估·恢复默认评分」（原 20px 灰色小链接），悬停说明完整语义（清空导入分数→评分回落内置 KB→Team 自动重派；候选/行/兜底不动；保存生效不保存可撤销）。

- fix(ux): **回退按钮空态提示**——「一键清除评估·恢复默认评分」只在已有导入评估时渲染（评估来源节的存在条件），空态用户找它＝Catch-22（找它的人恰好看不到它）；空态现在明示"当前使用内置知识库评分（安装时默认，无需回退）——导入评估后此处出现一键回退按钮"。

- fix(ux)!: **L 轮：locale 语言错位修复＋评分来源折叠化**——zh 字典曾被正则误写入英文（评分来源＋英文按钮，用户截图取证），值锚定修复＋**全字典语言守卫**（zh 必含汉字/en 必无）防复发；「评分来源」重构为高级折叠同款（状态 chip 内置快照/N 条评估、默认收起、导入成功自动展开、行栅格列表、pinned 下照常渲染）——排版与全页一致；全仓统一「评分来源」命名。

- fix(ux): **M 轮：评分来源入列标题行**——整宽折叠头（即便收起）会把 12 行 Team 表下移挤出页面，改为标题行第 4 钮（仅有评估或面板开启时出现；导入成功自动展开、与导入面板互斥；搁浅态机保证清空/删末行后面板仍可关）；动作簇 EN 长标签换行不裁切；面板间距与导入面板逐值一致；sourceBundled 退役；重派生链入档（应用即预览重派、保存后运行时全表重评——默认映射＋spread 下）。

- fix(ux): **标题行单行收口**——「待保存＋恢复默认/导出调研/导入评估/评分来源」在 zh 面板宽下被挤成两行：导出调研任务缩短为导出调研（悬停 title 保留完整语义）、合并导入闪现文案紧凑化（闪现期按钮膨胀约 190px 是瞬时换行元凶）、四钮内边距 10→8px；更窄窗口仍优雅换行不裁切。

- fix(ux): **Team 标题缩短（用户裁定）**——「Team（角色关键词 → 路由）」→「Team」，释放 ~160px 令 待保存＋恢复默认/导出调研/导入评估/评分来源 在 <575px 面板宽度内稳定单行（M6 压缩后仍两行的根因＝面板内宽不足，几何不可行）；完整语义保留在 ⓘ 悬停（双语原文已含）；语言守卫白名单纳入该双语同形拉丁标题。

- fix(ux): **面板开启时提示行退位**——「默认映射已启用…」等 Team 下方提示行在 导入评估/评分来源 面板打开期间隐藏（聚焦面板、去噪），关闭即恢复；顺带消解"面板开着仍显示'导入后出现入口'"的措辞边缘（入口即在眼前）。

- fix(ux): **O 轮：评分来源面板五项细节**——面板内重复标题删除（按钮即身份）；开关钮激活态 `.dsmp-open`（底色/边框/文字三重差异，类实现保留悬停层级）；「一键清除」短标签（完整语义留悬停，取代 K 轮长标签决定）；评估日期去重（同批导入仅底部单显，混合日期自动回退逐行）；添加模型/分配策略/添加映射/兜底模型 四标签行统一 fieldLabelRowStyle（垂直居中/换行/标签簇一致）。

- fix(ux): **P 轮：垂直节奏两档规范**——全量审计定位行高不一致根因（添加映射行/两面板嵌套携区块档样式＝双倍内边距＋块内杂散发丝线；statusTextStyle 漏 margin:0；块内 gap 三拍混用）；规范为 区块档 12px＋发丝线（仅卡级间隔行）/行内档 8px 无边框（区块内一切行，advanced 先例）/列表档 6px（不动）；添加映射与两面板落行内档；全页同档行高一致。

- fix(research): **导出提示词围栏子句（渲染确定性）**——三真实会话取证：同提示词下模型对包裹格式不稳定（两次裸 JSON 在 DSH 渲染为纯文本无复制键、一次 ```json 围栏渲染为可一键复制代码卡片；DeepSeek 网页端有 JSON 自动高亮故恒正常）；提示词增补"整个数组包在单个 ```json 围栏内、围栏外无内容"——每次渲染为代码卡片、一键复制导入；内容契约不变（三次内容均合规），导入端已兼容围栏双保险。

- fix(research): **R2 过程纪律三子句**——①搜索义务能力条件化（有工具＝必须逐模型先搜后评；无工具＝标 no-search）——会话取证"搜不搜"逐次漂移且与同模型 74-75 vs 62-64 分差直接相关；②双源印证（≥2 独立来源，单源标 single-source）；③逐模型流程（取证→裁决→评分→note，全完成才输出）。刻意不加网站清单/固定锚点表/过程表演指令（各有反效果）；跨次方差为 LLM 固有，子句收敛路径不消灭方差。

- fix(research): **R3 可见交叉验证**——会话 fb461bc8 取证：双源子句遵循最弱（8 行 note 仅 1 个标记，抽检实际单源未标）＝成功不留痕的不对称验证＋每分数双源过重被静默省略；精化为每模型 ≥2 独立来源＋**每行 note 强制尾缀 (2src)/(1src)**（两种结果都留痕、逐行可审计）＋终检扩展核标记。如实上限：标记可审计声称、不机械证明双核——硬保证待 L1。

- fix(ux): **Q 徽标占位统一**——评分来源行命中徽标缩为统一短 chip（候选命中/知识库命中/未命中/路由未命中），完整语义移悬停 title；原长文徽标（"未命中（仍将存储…）"）撑破行栅格致排版参差。

- feat(kb)!: **PH1 能力知识库全量重建（2026-11-22 快照）**——text 源恢复后重建：497 条（原 228）、coding 锚 447（原 65）、overall 408（原 0）、estimated 降至 50；"全候选缺 coding 主锚"提示自然消退、多数模型回归锚定严格排序；构建脚本增页间限速＋429 专用退避（全量分页不再被限流掐断）＋别名瘦身（预算 39686/40000B）；快照钉子测试随新锚全量更新（含场景 B 严格分序、覆盖矩阵不变量全绿）。

- feat(ux)!: **PH2 插件页文档分离（P2 模式）**——新增 locale/zh.json＋en.json（meta.title/description/detail）指向用户向双语插件页文档 docs/plugin-page.{zh,en}.md（定位/设置项/三层接管/**插件页开关＝唯一关闭入口**）；package.json exports ./locale/*.json＋files 含 locale；README 双语顶部加开发者/用户分工注记；契约测试锁定 detail 路径合法性（P2 规则）＋文件存在性＋发布清单（命名文件缺失＝上游硬错不回退）。

- fix(notices): **PH4 通知接线与死代码清零**——三个文档已承诺却从未发出的转录通知接入运行时：钉定子智能体落到兜底→「模型钉定兜底」；钉定/角色映射路由未注册且无接管与兜底→「模型钉定跳过」/「按角色跳过」（此前前者显示通用兜底文案、后者静默）；删除 ADR 0010 后无调用方的 `pinnedRoute`/`PinOverride` 遗留导出；未注册判定在通知点现查（不缓存，路由恢复注册后不粘连）。

- docs(PH5): **手册与实现对齐**——strategy/settings 手册的重试/换路说明改为步边界语义（ADR 0010 实况：`select()` 只影响后续步骤，步内重试沿用本步已捕获的路由——此前文案仍描述已退役的步中改写）；如实登记已知限制：`retryPolicy.mode: 'always'` 的 provider 上路由持续失败时该步会一直重试故障路由（原文案误称"无饿死"）；Host 日志引文换成运行时真实字串；覆盖承诺的门限由 ≥3 更正为 ≥2。

- chore(release): **PH6 发布守卫（P6 对齐）**——`private: true` 回归（发布提交移除，契约绊线同步）；release-preflight 前置到建 Release 之前（tag↔版本/非 private/未重复发布，注册表 fail-closed，误打 tag 零副作用被拒）；旧宿主无 agent.model 时一次性告警（原静默）；CI 敏感测试改轮询；whileServed 包裹记录为接受偏差（接管面语义优先，逃生口保持）。


- 留待：DOM 渲染级测试仍为既有技术债；命名预设集（多套映射＋切换）与 per-workspace 覆盖为后续方向（ADR 0014 不做面）；auto-save 页级改造不做（全页统一保存为既有架构）；L1 远端知识库同步留位下版（ADR 0016 §7）。

- fix(publish)!: **P7 files 白名单修复（治理文档泄漏）**——`"files": ["docs"]` 整目录入包把 16 份 ADR＋dont-do/e2e-manual/release-runbook/upstream-feedback 草稿全部泄漏进公开 npm 包（tarball 实证 219KB）；修复为逐文件白名单（plugin-page×2＋settings/strategy/upgrade 产品手册，包降至 151KB），契约测试补静态两半（detail 目标精确在列＋禁裸目录项＋白名单不触治理文档）＋ release.yml 增 tarball 内容物断言（pack 后、建 Release 前）——正是姊妹插件 v0.0.1 事故记录的根因闭合。

## v0.3.0 (2026-10-29) — 官方设置页接管（takeover surface）

> 版本指针：本条目内容以 **v0.0.3** 发布（npm：2026-11-05）。标题里的 `v0.3.0` 是产品线裁定（ADR 0004）前的编号；npm 上另有一次 2026-10-28 误发布的同名 `0.3.0`（已下架），与本条目无关。

- feat(takeover): 启用期间官方「子智能体」设置页（纯编辑面）经 bundle patch
  隐藏；禁用/卸载即整层移除、官方页面立即回归（hmr），配置值保留。弃用
  plugins.item 同 id 遮蔽方案（插件页清单层不去重，会双卡 + React key 冲突；
  依据与取舍见 docs/decisions/2026-10-29-takeover-surface.md，ADR 0001）。
- feat(takeover): 本插件设置页新增「官方子智能体设置（已接管）」卡：运行限制
  （maxDepth/maxActiveSubagents）与官方授权清单（enabled/allowedModels）两
  section 经 configForms **同键读写**官方命名空间——不复制运行时，单一事实
  源；授权清单语义重标注（逐次显式指派 / autoRoute 采纳 / 回落池）。
- feat(takeover): 任一官方命名空间失活仅对应 section 转 unavailable，接管卡
  不消失（T7）；失活时清除 stale draft（T7 测试发现的真缺陷）。
- fix(pin): 路由变更时丢弃继承的 maxTokens（**有意偏离官方语义**，README 已知
  行为）：继承预算按父模型容量设定，跨模型携带会溢出新模型上限且官方 runtime
  无 clamp；丢弃后 runtime 按新模型物化默认输出预算。effort-only 覆盖保留
  maxTokens。
- docs: README 双语接管语义章节/已知行为、docs/settings.md 页面结构与行为要
  点、ADR 0001（接管机制取舍、maxTokens 偏离声明、0.0.2→0.3.0 跳号理由）。
- 未达项/留待：插件页"不出现重复卡"与 fiber 生效/回归链路的真机断言归隔离
  E2E Flow E（发布前执行）；DOM 渲染级测试仍为既有技术债。

## v0.0.2 (2026-10-26)

- fix(review): the E1 regression test actually discriminates now — a mock
  llm lets the registration cache memoize, the adapter set drops the pinned
  provider, and after `llm/adapters-updated` the next child moves to the
  surviving route instead of pinning onto the gone one (the previous test
  passed even with the fix reverted).
- chore: iconButtonStyle dead export removed; ci.yml pinned to
  `contents: read`; AGENTS.md local-dev note reflects the npm-based
  production dependency; archived doc reference annotated; upgrade handbook
  section numbering closed.

## v0.0.1 (2026-10-26) — first public release

Public-release baseline of the standalone DeepSeek Harness plugin
`dsh-subagent-plus`. Version line restarts at v0.0.1; the internal
development numbers 0.1.0–0.2.5 (21 commits) are archived history and remain
below for reference — the v0.0.1 tree is content-identical to the internal
0.2.5 final plus the release-readiness pass:

- release readiness: dead code/keys removed (iconButtonStyle, badge.title,
  usableFallback deduplicated into the host hook), the registration cache now
  invalidates on `llm/adapters-updated` (a removed adapter no longer pins
  children onto a gone route), the unregistered-pin warning is prefixed and
  latched to one line per lifetime, the settings page explains an unreadable
  stored value instead of a permanent ellipsis, the amber identity rule is
  scoped to the official sibling popup's `role="tree"` container, and the
  catalogue wire type lives once (shared CatalogGroup).
- docs: bilingual README (zh authoritative / en mirror), LICENSE, AGENTS.md
  (branch model, versioning, release gates), upgrade runbook with the
  release-chain failure-recovery table, dont-do lessons list.
- publishing: GitHub Actions release (tag-triggered, npm publish) and CI
  (typecheck/test/build on node 22/24).

## 0.2.5 (2026-10-26)

- polish(child-window identity, per user review): the `#N · label` header
  chip and the header-utilities badge are gone — which subagent window you
  are in now shows by hovering the lineage title, which tints the plugin's
  amber identity color (a page-lifetime style on the renderer's documented
  `[data-slot]` anchor seam; no hashed official selectors, no !important).
  The composer-side badge (provider/model · effort) stays as the single
  in-window model readout; one-shot read-only child windows fall back to the
  transcript notice.
- polish(settings): the page description drops to the settings-General row
  description size (12px/18px label-secondary, DeveloperToolsRow precedent)
  instead of the Models-page intro size.

## 0.2.4 (2026-10-26)

- feat(badge): the child-window badge now also names the reasoning effort the
  request actually carried — a two-segment render mirroring the official
  model trigger (amber `provider/model` main segment, caption-colored effort
  segment that shrinks first, 240px cap with ellipsis; title/aria stay the
  single `provider/model · effort` string). No effort on the request keeps
  the badge exactly as before.
- feat(identity chip): entering a child window shows `#N · label` beside the
  header title — which subtask this window is, N being its position in the
  parent's child catalog order (official SubagentHeaderLineage data chain;
  tooltip `第 N / 共 M 个子任务`). Registered additively on
  `conversation.session.header.actions` (order -25, beside the official
  catalog action at -30); nothing on top-level sessions, and a
  not-yet-loaded parent catalog degrades to the label alone.

## 0.2.3 (2026-10-26)

- fix(list rows): the name-anchored popover could not be reached reliably —
  a 4px margin between the name and the popover was a dead zone that closed
  it (mouseleave fired) before the pointer crossed, and clicking the name
  toggled closed what hovering had just opened. The popover now sits
  flush against the name (no dead zone), a click PINS it open (pointer-down
  elsewhere closes; Escape closes), and the action buttons carry larger hit
  areas — hover → move → click lands on the first try.

## 0.2.2 (2026-10-26)

- polish(list rows): the ⋯ trigger is gone — hovering (or clicking) the
  model NAME itself now reveals a compact horizontal action popover, so the
  row is just index · name · effort. The popover adapts to the row position:
  first row shows 下移+移除, last row 上移+移除, middle rows all three —
  a boundary row never renders a dead action. Two two-char text buttons in
  one line replace the multi-row menu card.

## 0.2.1 (2026-10-26)

- polish(list rows): the three always-on row buttons (up / down / remove)
  collapse into one ⋯ trigger revealed on row hover (and keyboard focus);
  its menu carries 上移/下移 (boundary items disabled) and a destructive
  删除 — no more dead arrows on the first/last rows and no dedicated
  remove column.
- polish(effort select): the default row is now just「默认」/「Default」—
  the closed box shrinks accordingly; hovering it (or any selected value)
  explains what it resolves to, e.g. 跟随模型默认档位（当前：Low）.

## 0.2.0 (2026-10-26)

- **renamed to `dsh-subagent-plus`** (the dsh-browser-plus product naming;
  no official `-plus` semantics). The whole identity family moves together —
  package name, cordis patch row id/name, client bundle banner id, plugin
  name export, settings namespace, locale namespace — pinned by a new
  `tests/manifest.spec.ts`. Upgrading an installed profile requires the
  three-line migration (dependency key, bundles entry, patch row id/name —
  the config block is preserved verbatim); same-version `file:` reinstalls
  are skipped, hence the 0.2.0 bump.
- feat(effort): per-model reasoning-effort selects. Picking a route into the
  pinned row, the fallback row, or a candidate list row now loads that
  model's own effort levels from the host catalogue (off/low/medium/xhigh
  for qwen-style, low/high/max for zai-style, none for non-reasoning models)
  as a dropdown: an always-present "Default (<name>)" row (empty value keeps
  the key omitted, the host materialises the model default), the model's
  levels by name, and a visible stale option when a stored id falls outside
  the current set (never silently rewritten; runtime validation owns
  rejecting it). Clearing a route clears its effort; switching keeps the
  stored id only while the new model still supports it. The two free-text
  effort inputs left the Advanced fold.

## 0.1.6 (2026-10-26)

- feat(settings page): an independent settings section (设置 → 子智能体模型
  策略) replaces manual cordis.patch.yml editing — strategy picker (pinned /
  round-robin / random / priority), ordered candidate list (add / remove /
  move up-down, capped at 5), fallback-model card, and an advanced fold
  (respectExplicit, showNotice, pinForkChildren, failOpen, autoRoute,
  cooldownMs). Visual conventions mirror the official settings page
  (13px/500 labels, 34px inputs, hairline separators, ⓘ click-to-expand
  help, reversed primary save button); model options come from the host
  catalogue. Saves land in the same profile-patch layer as manual edits,
  atomically behind the shared config form's revision fence.
- feat(hot config): every editable field is volatile — a committed settings
  change reaches the next child request without restarting the plugin and
  without resetting the health table, rotation cursor, or sticky decisions
  (LivePinConfig read-time evaluation; a materialization failure keeps the
  last good configuration).
- feat(fallback): an optional fallback route (`fallbackProvider` /
  `fallbackModel` / `fallbackReasoningEffort`, empty = off), independent of
  the candidate list, used when no candidate is usable (all cooling or
  unregistered — also the "empty list, single fixed model" entry, and the
  pinned strategy's no-pinned-route case). Failover still prefers the next
  healthy candidate; the fallback participates in health tracking; its
  transcript notice is `[model fallback: …]`.
- feat(anti-brick, review P0): structural problems (>5 routes, half-filled
  or repeated priority entries) still refuse to load, while cross-field
  combinations a settings page could persist (priority strategy with an
  empty list, half-filled or duplicate fallback) degrade with a warning
  instead of throwing — a persisted combination can no longer brick the
  plugin on the next host restart. The settings page blocks both classes
  through the same shared validation before writing.
- fix(review P1): save() now survives a rejecting mutate (transport down)
  instead of stranding the saving state; request-error recording is fully
  inert while disabled; a pinned-route failure attributes to the pinned
  model, never to a same-provider fallback.
- packaging: `dsh.client.inject` adds `@deepseek-ai/dsh-client-ui-settings`
  and `@deepseek-ai/dsh-api-remotes` (the settings shell and remote faces);
  a lean composition without them fails the whole client half loud, the
  same trade-off dsh-websearch makes.
- polish(ui, same 0.1.6): interaction and layout aligned with the
  dsh-websearch section — every ⓘ is a hover tooltip (Tooltip primitive +
  question icon, `dsh.client.external` adds ui-primitives), selects are
  compact auto-width boxes, switches are 36×20 green-when-on at row right
  edges, the takeover switch moved to the page header (status text became its
  aria/title), and the assignment-strategy row merged into the bottom of the
  single model card (pinned form titles the card 钉定路由). Page renamed
  子Agent增强 / Subagent Boost; dead locale keys removed; zh/en parity kept.
  Follow-up pass merges everything into ONE card — the fallback row sits
  right below the assignment-strategy row, and Advanced folds at the card's
  bottom behind a right-edge chevron (default collapsed); advanced rows are
  single compact lines with the explanation only in the ⓘ tooltip (the
  duplicated hint paragraph under each title is gone).
  Third pass: the header ⓘ is gone (the description line already carries it),
  the fallback-effort input moved into Advanced (shown only when a fallback
  is set), route selects show short labels in a capped box with the full
  route on hover (browser-plus translate pattern), and the advanced fold's
  rows lost their dividers — the fold header keeps the one boundary line.
  Fourth pass unifies the row rhythm: the pinned-route select joins the card
  header's right edge (identical to the fallback row), the add-model row
  becomes label-left/select-right, and both reasoning-effort inputs
  (pinned and fallback) live only inside Advanced behind clear titles —
  the puzzling bare "留空 = 跟随模型默认" box is gone from the main card.

## 0.1.5 (2026-10-25)

- feat(strategy): multi-route selection engine. New config `strategy`
  (`pinned` default, `round-robin`, `random`, `priority`), `priority` (ordered
  candidate routes; empty falls back to the official allowed-model list in its
  stored order), `respectExplicit` (default false) and `cooldownMs` (default
  120000; 0 disables health tracking). A spread strategy decides a child's
  route once on its first request and keeps it for the child's lifetime; the
  next child draws the next route. `pinned` keeps the exact v0.1.x behaviour,
  so an unchanged configuration behaves identically.
- feat(failover): route health. `agent/request-error` failures are classified
  by Harness code — transient (RATE_LIMIT/SERVER/TIMEOUT/TRANSPORT/
  EMPTY_RESPONSE) cools the exact route, credential/quota codes cool the whole
  provider, NO_ADAPTER/UNSUPPORTED_REASONING_EFFORT cool the route, request-
  shaped failures are ignored. The listener always delegates, so the official
  retry plugin keeps every retry decision; a retried request lands on the next
  healthy candidate (`request/header` records the change) and new children
  skip cooling routes. Sticky failures end the current child as before and
  only steer later children (decision D-3).
- feat(notice): spread strategies emit `[model assigned: … (strategy: …)]`
  once per child and `[model reassigned: route X is cooling down (CODE); …]`
  after a failover; notices are de-duplicated per child.
- docs: `docs/strategy.md` (decision matrix, recipes, known limits),
  `docs/v0.1.5-strategy-plan.md (archived)` (approved execution plan).

## 0.1.4 (2026-10-25)

- style(badge): drop the border/background chrome and mirror the official
  model-selector trigger geometry exactly (13px / 28px / transparent), so the
  badge reads as a native sibling in the composer row. Differentiation now
  rides on the text color alone: the stable amber state token
  `--dsw-alias-state-warn-primary` marks "this child runs a pinned model"
  at a glance. Read-only cursor kept; link/accent blue deliberately avoided
  so the badge never reads as clickable.

## 0.1.3 (2026-10-25)

- feat(badge): client half — read-only pinned-model badge on
  `conversation.input.right` (beside the official model selector) and
  `conversation.session.header.utilities` (header fallback for one-shot
  read-only child windows). Data: durable `modelSelection` projection
  (`lastUsed`, folded from `request/header`); top-level sessions and sessions
  without a readable route render nothing. Requires a web-app-class
  composition (the client entry binds `slots` + `locale`; a composition
  without them fails the web boot loud).
- feat(autoRoute): zero-config install — with `provider`/`model` unset and
  `autoRoute: true` (default), each child request adopts the FIRST route of
  the official subagent model-selection settings when they are enabled. The
  official list is a per-call allowlist, not a priority order; taking its
  first entry is a deterministic default only. Explicit configuration always
  wins; Hosts without the service (base/headless compositions) pin nothing.
- fix(packaging): `@deepseek-ai/dsh-llm` moved from an exact runtime
  dependency to `peerDependencies` (`>=0.2.0-rc.1 <0.3.0`) — inside a dsh
  profile the import resolves to the Host runtime's own copy, so a single
  module instance is guaranteed across Host upgrades.

## 0.1.2 (2026-10-25)

- feat(notice): add a visible one-line pinned-model notice to each child
  agent's transcript (config `showNotice`, default on). Hooks `agent/pre-step`,
  reuses the official `model-selection`/`notice` message source so the desktop
  renders it with the product's own collapsed notice row — the model a child
  window runs is now visible at first glance instead of inferred. One notice
  per child per pin target; none for top-level agents or (by default) fork
  children.

## 0.1.1 (2026-10-25)

- fix(packaging): declare `dsh.bundle.patch` in package.json. Without it the
  official plugin manager reports "这个包没有声明组合包，不能作为插件管理" and its
  reconcile step drops the package from `dsh.profile.bundles` on the next
  manager operation, silently unloading the plugin (observed in the wild when
  a plugin-page click triggered reconcile).

## 0.1.0 (2026-10-25)

- Initial release: pin all delegated child agents (subagent delegations and
  Agent Teams teammates) to one configured LLM route via the `agent/request`
  waterfall; top-level agents untouched; fork children excluded by default;
  fail-open on unregistered routes.
