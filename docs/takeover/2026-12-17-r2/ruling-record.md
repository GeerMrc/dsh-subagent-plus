# 裁定记录(第二轮 · 2026-12-17-r2)

- 对象仓 / 裁定日:`/Volumes/IPFSJK/Zcode/dsh-subagent-model-pin`(dsh-subagent-plus,第一轮验收通过后)/ 2026-12-17
- 审核会话标识:执行 = ZCode sess_868170a5;取证 = A1 会话日志判决(独立解包解析);双路探索 = 独立 Explore ×2;交叉验证 = 独立 Agent A3(见 takeover-report §交叉验证)
- 输入报告:`docs/takeover/2026-12-17-r2/compliance-gaps.md` + `a1-effort-forensics.md`
- 版本号:本批定 **0.1.0**——判据:versioning §1b「适配批顺带用户可感知行为变更」行 → **minor**(徽章移除=用户可感知功能面变化;effort 修复+卡补全同批)。数值巧合声明:0.1.0 与目标宿主线无 major.minor 撞号。历史占用声明:**本仓 CHANGELOG 含归档 0.1.0 条目**(:422 `## 0.1.0 (2026-10-25)`,dev-history 归档线,:185 自注「development numbers 0.1.0–0.2.5 are archived history」——A3 核正:首轮「零命中」表述失实,系 grep 带 `v` 前缀所致)——**重号裁定:归档 0.1.0 属 2026-10-26 历史重写前的内部开发线**(archive/dev-history 分支在档),与重开仓后的 0.0.x 公开发布线无交集;npm 实查(2026-12-17)dsh-subagent-plus versions = [0.0.0-stage, 0.0.1–0.0.4],**0.1.0 从未发布**——重号可接受,公开发布线首个 0.1.0 与归档内部编号无冲突(用户计划批准追认)。

| # | 裁定项 | 选项 A | 选项 B | 用户结论 | 依据 |
| --- | --- | --- | --- | --- | --- |
| 1 | 徽章处置(R2-G1) | 移除(官方 0.3.0 已覆盖该表面) | 瘦身 provider-only / 保留 | **A 移除** | 计划批准追认(AskUserQuestion 未答,计划文书显式默认获批生效) |
| 2 | 五项 SPEC 级增强 | 挂账 SPEC 积压(各过 SPEC 门另立批) | 选一项入本批 | **A 挂账** | 同上;技能纪律:新能力先过 spec-brainstorm 门 |
| 3 | 批次终点 | 止于真机验收门(发布另裁) | 一路发版 | **A 止于验收门** | 继承第一轮裁定 4 |
| 4 | F-D provider-managed 守卫 | 维持现状降 watch item | 本批放宽守卫 | **A 降 watch** | R2-O2:0.3.0-rc.1 设置 ns 纯数字 schema,不可达;回看触发=宿主扩宽 subagent 设置 ns |

## 只读纪律解除白名单

- `src/index.ts`(B1:catalogueExtrasOf 缓存条件 + 步边界 effort 刷新;**仅这两处**,其余 host 半区不动)、`src/client/badge-logic.ts`(摘 badgeRoute,其余 4 函数保留)、`src/client/index.ts`(摘徽章注册块 **+ PinBadge 导入行 :28**——A3 遗漏 3)、`src/client/locales.ts`(摘 badge.aria zh/en 同笔 + **`advanced.showNoticeHelp` zh:253/en:383 文案重写**——徽章移除后转录通知成为唯一窗口内通道,A3 遗漏 4)
- 删:`src/client/badge.tsx`、**`src/client/styles.ts` 整文件**(唯一消费者=badge.tsx,孤儿化——A3 遗漏 2;删前核对其余导出零引用)
- `tests/load.spec.ts`(B1 桩测增补)、`tests/client/badge-logic.spec.ts`(摘徽章 6 用例,其余保留)、**`tests/manifest.spec.ts`(A3 BLK-1:版本线断言 `/^0\.0\.\d+$/` 钉死 0.0.x,0.1.0 bump 必红——随裁定 1/版本 0.1.0 同笔改为 0.1.x 线断言并同步 ADR 0004 引注)**
- `docs/plugin-page.{zh,en}.md`(B3 重构)、`README.md`/`README.en.md`/`docs/{strategy,settings,upgrade}.md`(徽章文案波及 10 处同笔)、**`docs/e2e-manual.md`(步骤 ④⑤/:57-58 与 D10/:136 徽章校验改写——A3 遗漏 5)**(decisions/ 与 takeover/ 为冻结历史不改;dont-do.md:68「徽章」为教训比喻不改)
- `package.json`(0.1.0 bump)+ `pnpm-lock.yaml`(如有依赖变化;本批预期零依赖变化,无则注记)
- `CHANGELOG.md`(0.1.0 条目:effort 修复四要素 + 徽章移除理由 + 卡补全)
- `docs/takeover/2026-12-17-r2/`、`docs/dont-do.md`(E′1)
- **伴生(B1 修复面实测后)**:A3 注记的三处行号微漂于本目录档案回校(service.ts:79/strategy.ts:69 引注);r1 ruling-record.md:51 悬空 `-->` 装饰性缺陷**不在本批白名单**(r1 冻结件,遗留为已核实注记)
- git 面:第一轮分支 `fix/host-0.3.0-catalog-adaptation` squash-merge → main(**仅本地,禁推送**;已过用户验收,main=installable 语义);新分支 `fix/badge-card-round2` 承载本批;**禁推 tag**
- **未列入(仍只读)**:`cordis.patch.yml`、`src/pin.ts`/`strategy.ts`/`config.ts`/`settings.ts`/`catalog-load.ts`(第一轮已验收件;B1 仅触 index.ts 两处,strategy.ts 不改)、`src/client/settings-*.ts*`(除 locales.ts 两键)、`locale/*.json`(meta 三键不动)、`.github/workflows/`、`scripts/`

## 挂账项处置

- R2-O5 五项 SPEC 增强:SPEC 积压清单落 docs/strategy.md §五引注(责任方=后续 SPEC 批;回看节点=用户发起任一项的需求时)
- K10 三项既有挂账、F-D watch item:维持,回看节点如上

## 整改终态达成

**达成(2026-12-17)**,四步证据:

1. **初筛归零**:`legacy-diagnose.mjs --host 0.3.0-rc.1` **exit 0**(9efabba 后复跑);核销台账——**已修**:R2-G1 徽章移除(9efabba:badge.tsx/styles.ts 删除、badgeRoute+6 用例摘除、badge.aria 双语键同笔、注册块+导入行、showNoticeHelp 语义更新、11 文档面)/R2-G2 effort 链(D1 空结果不缓存+D3 步边界档位刷新,3 新测试用例)/R2-G3 卡标准化(补设置与使用段+合关闭兼容+footer+差异化 tagline)/B5 版本 0.1.0+CHANGELOG 四要素+manifest 双护栏同笔(A3 BLK-1+重号护栏按裁定改写);**有意偏离**:R2-O3 派生模板分层(test 族 lowest)为 ADR 0013/0014 设计内——已在 CHANGELOG 与卡中澄清;**挂账**:R2-O5 五项 SPEC 增强(SPEC 积压)、F-D watch item、K10 三项既有。
2. **补装验证**:空集注记(本批无补装件)。
3. **门序绿**:typecheck(双 tsconfig)exit 0 → build(tsc+tsdown 225.73 kB)exit 0 → test **387/387**。测试数对账(B7 核正):基线 391 = badge-logic.spec 18→12(−6)+ load.spec 50→52(+2,新增 2 用例:effort-less 自愈+步边界档位刷新),其余 spec 未动——391−6+2=387。
4. **工作树干净**:9efabba 后 `git status --short` 净;本批零依赖变化(pnpm-lock.yaml 未动,注记)。

待 Gate B′ 独立审核(B7)复核后进沙箱。

## 追记:第三/四轮验收反馈裁定(2026-12-17,用户消息明示获批)

- **裁定 R3-1(琥珀辨识回归,官方扩展点形态)**:用户验收指出徽章退役后子/主窗口失去视觉区分——批准经官方 `conversation.input.model.label` 槽接管(子会话触发位琥珀 `provider/model`,主会话/下拉行复刻官方默认),折入未发布 0.1.0;commit `bfcced7`+`906d0bc`。
- **裁定 R4-1(前缀全表面统一)**:用户第四轮消息明示「统一完整引入前缀实现(主/子会话),橙色仅子 Agent 页」——批准 `labelPlan` 矩阵:trigger/menu(全会话)标准色 `provider/` 前缀、子会话 trigger 琥珀、option 行保持官方默认;折入同一未发布 0.1.0。
- **审计结论 R4-2(官方 Session 面板迁移,零整改)**:截图所示「≡」浮层面板为官方 v0.2.3-alpha.3 `session-panel-entries` 断代(头部条目迁入 Session 面板)+ v0.2.3-alpha.4 `session-panel-activities-api` 定形——插件无任何面板域挂接;唯一交叉面(切换器弹窗琥珀行染色 `PAGE_STYLE_CSS`)经 0.3.0-rc.1 源核仍在(`SubagentCatalog.tsx:670` tree/`:351` aria-current),用户截图 2 橙行为实证。无需整改,记录在案。

## 追记:第五轮裁定(2026-12-17,计划经人工批准)

- **裁定 R5-1(子窗口面板「子智能体」分区缺失=官方空目录隐藏,非官方缺陷,插件侧补全)**:取证链——官方面板子智能体活动分区列**当前会话自身后代**(`subagentActivities` 递归 `subagentCatalog` 投影,`SubagentCatalog.tsx:492-553`),无后代子会话列表为空 → 官方面板对空活动分区整节隐藏(`SessionPanel.tsx:306-307`);官方 README:28 明文「root and child conversations alike … absent or empty catalog omits the section」;无任何子会话门控。子窗口左上角标签+切换器同为官方并存设计(「root Sessions have no switcher」),不动。
- **裁定 R5-2(补全走官方多贡献者分区槽)**:插件在 `conversation.session.panel.section`(kind list/scope session)注册 `subagent-plus.roster`(order 205,主/子分界=root return null 让位官方分区);标题计数走 `conversation.session.panel.section.actions` keyed 槽。硬规则(独立审核 8 项全部采纳):①注册必须经 `ctx.slots.inject`(裸 `register` 未声明槽名装载即抛,ui-slots index.ts:1270-1272);②组件空时必须 `return null`(槽分区仅 CSS 隐藏);③孙子行地址 parentSessionId=直接父,external 叶不导航/不递归/不预热;④组件无 ctx,动作经注册 `inject` 工厂闭包(`ctx.get` 逐次惰性,0.2.x 装载性);⑤预热保真(根+逐非 external 子项,官方 `prepareCatalog` 镜像);⑥类型面真 devDep(见 R5-4);⑦label 必须 thunk,locale 键三处;⑧行标记 `data-session-panel-row`/`data-row-part`,点击后 `dismissOverlay()`,>5 行余 ≥2 走官方 fold 工厂。
- **裁定 R5-3(独立审核落 B1 探针改真类型面)**:B1 npm 探针证实 `@deepseek-ai/dsh-client-ui-session-panel`/`-session-status`/`-workspace` 均有 0.3.0-rc.1 在册(结构性合并本为 npm 面不可得时的回退;model-label 的 model-selection 无 0.3.0 面是彼例实情,不矛盾)——分区槽/计数槽/fold 工厂/`uiSession.sessionStatus`/`uiWorkspace`/`sessions` 服务声明经真包 type-only 引入,免手写 SlotMap 合并漂移;三 devDep 不入运行面(client-boundary 守卫不变)。**伴生修正(PropsLocale 语义)**:`PropsLocale<LocaleKey>`(键联合)条件类型静默落 `object`——`t` 不进 props;正确形参是命名空间 id `PropsLocale<typeof NS>`;model-label 先例未用 `t` 故未暴露。教训落 dont-do。
- **裁定 R5-4(版本账订正,双记法)**:`session-panel-entries` 升级指南档位于 `docs/upgrade-guide/v0.2.2-rc.3/`(R4-2 追记所记 v0.2.3-alpha.3 有误),**代码首入 tag 为 dsh-v0.2.3-alpha.1**(261f470411);同文件 R2-G1 model-selector 的 v0.2.3-alpha.3 记账经核无误,不改。R4-2 追记原文冻结不回改,本条为订正记录。
- **裁定 R5-5(静态槽 vs activity 路线取舍)**:`sessionPanelActivities` 路线被拒——该服务 v0.2.3-alpha.4 才存在(槽路线 alpha.1 即生效,engines 区间内覆盖面更广);静态槽路线行控件/`isCurrent` 标记完整自主;静态内容不产生 toggle island 徽记(island 仅 activity 参与)——此点记档防后续误报为缺陷。
- **裁定 R5-6(版本 0.2.0 minor,ADR 0004 第二次修订)**:用户可感知新功能(子窗口面板新分区)开 0.2.x 线(versioning §1b);manifest guard 两行(阶梯正则+重号断言)+测试名同笔;AGENTS.md 阶梯条款二次修订(0.1.0 时已欠账,本轮清);ADR 0004 补修订记录。0.2.0 复用归档开发史区间号,npm 从未发布(published-list 守卫证)。tag 推送/npm 发布仍另裁。
- **裁定 R5-7(「3.」forge 停更告警=官方域,只报告不实施,用户明示)**:根因链与方案 A1/A2/B 归档 `official-forge-stale-row.md`(B0 日志佐证:子会话 21:16:41 `turn/end reason:completed` 干净完成、截图摄于 22:10+,回收后回看;双日志零 forge 绑定;工作区非 git)。插件侧接管不可行(ConnectionRow 为实验包内部件,同 id/priority 注册抛/异 priority 遮官方行)。

## 追记:第六轮裁定(2026-12-18,计划经人工批准;独立审核 7 项裁定全过、2 项修正采纳)

- **裁定 R6-1(名册行序对齐官方,取代 R5 纯先序呈现)**:取证定论——官方「子智能体」活动分区排序=ongoing(attention/running/waiting)优先+活动时间降序(`ActivitySection.tsx:109-122` `groupActivityItems`、`compareByLatest:85-93`),稳定排序平手回退先序,非数值时间排最后;用户观察「最新在前」正确。名册 `orderRosterRows` 逐条镜像(running 优先→时间降序→稳定平手→非有限视为最旧)。既有映射注记:名册 `RosterRowStatus` 仅 running/done/inactive,官方 attention/waiting 态经 `running:false` 落入 settled 组——非缺陷,排序分组与官方一致的前提是状态集一致,后续如扩状态集须同步此裁定。
- **裁定 R6-2(取消折叠,取代 R5-2 硬规则⑧)**:R5-2⑧ 原文「⑧行标记 `data-session-panel-row`/`data-row-part`,点击后 `dismissOverlay()`,>5 行余 ≥2 走官方 fold 工厂。」——本轮由用户锚定需求取代:官方折叠对全 settled 列表默认显示 **0 行**(`defaultShown=min(ongoing.length,4)`,`ActivitySection.tsx:547-550`)会藏锚行,锚定与折叠互斥;移除 fold 工厂/foldWindow/fold 语言键×3/折叠测试组;99-200 行全渲染=官方展开态同款。
- **裁定 R6-3(当前行琥珀+死码树规则移除)**:名册当前行染 `--dsw-alias-state-warn-primary`(dsw 令牌族,`ui-theme design-platform.css:298/453`;审核纠正 `--dsh-` 拼写会静默无效);check 图标随行染,时间列保官方三级色(`SessionPanel.module.css:589-591` 直叠规则)。切换器被位移后其目录树(`CatalogTree` 唯一渲染者)不再挂载——旧 `[role='tree']` 琥珀规则成死码,同笔移除(插件禁用时样式本就不注入,移除安全)。
- **裁定 R6-4(展开即 1/3 锚定)**:面板浮层每次开启重挂载全部分区(`SessionPanel.tsx:268-292` 160ms 退场动画;入场动画仅 opacity/translateX 不影响纵向几何)→ 挂载期锚定=展开即锚定。实现:rows useMemo 化(审核修正:防每 store tick 重建数组),`useLayoutEffect`(官方 `ModelSelect.tsx:253` 先例)键于当前行元素出现,`anchoredRef` 每挂载一次;锚定算术抽纯函数 `anchorScrollTop`(jsdom 无布局,单测走纯函数)。**接受后果(披露)**:①锚定滚动的是整面板 aside(`SessionPanel.module.css:74` 唯一滚动容器),环境分区随之滚出视口——与用户要求一致;②预热完成、锚行首次出现时若用户已滚动会被一次跳正(设计内,锚行必须可见);③dock→overlay 直切不经过 hidden 不重挂→不重锚(锚定语义=每挂载一次)。用户滚动在锚定后永不覆写。
- **裁定 R6-5(旧切换器位移隐退,取代 R5-1「不动」裁定)**:R5-1 原文「子窗口左上角标签+切换器同为官方并存设计(『root Sessions have no switcher』),不动。」——本轮由用户明示取代。官方 `conversation.session.header.lineage` single 槽,官方注册无 priority(=0,`ui-subagent index.ts:166-173`);插件 `priority:-1` 注册即完全位移(单槽最低优先级者渲染并位移官方 fallback;异 priority 永不抛、无装配顺序风险;禁用插件官方零改动回归)。位移组件 `LineageTitle` 守卫走 **crumb 自身列表行 origin**(`useSessions` 读 `byId[lineageSessionId].origin==='subagent'`)而非窗口 subagent 标记——**审核修正(关键)**:官方对根/侧窗 last crumb 是 **additive 派发**(`fallback:null`,标题恒渲染,`ConversationSession.tsx:191-207`),窗口标记守卫在侧会话窗(其祖先链可含 subagent crumb,位移是替换模式)会让该 crumb 标题消失;crumb origin 守卫三态全覆盖(subagent 祖先=按钮/openTitle 跳转、subagent 最后位=当前标题 span、其余 null)。crumb 视觉全值复刻自 `ConversationRoot.module.css`(`.crumb:143-157`/hover `:159-163`/`.crumbCurrent:165-169`,全为全局令牌/字面量)。标题用 owner `displayTitle`(官方 fallback 平价;切换器的目录标签优先不再有,如实披露)。**撤离职能披露**:切换器独有「行内打开侧边栏/树形嵌套展开/目录错误重试」随位移不可达;名册已覆盖跳转/状态/当前标记/时长/令牌数。
- **裁定 R6-6(版本折入未发布 0.2.0)**:引用链=AGENTS.md 版本策略(2026-12-17 二次修订:用户可感知批次开 minor 线)+`manifest.spec.ts:58-59` guard(0.2.0 通过;0.2.1 会挂第二断言 `Number('1')>2`=false;0.3.x 为孤儿禁令排除)+R4 先例(v0.1.0 内「第四轮追加」)。论证:0.2.0 无 tag、未上 npm(published-list 守卫),**0.2.x 线的发布批次=R5+R6 合并**——R6 是同批次的验收完善轮,非新开线。生产换装走同版本 force 流程(remove→删 profile node_modules 包→store prune→add)。
- **dont-do 新教训**:槽位移审计必须核查 **additive `fallback:null` 调用点**(不止 fallback 替换点)——位移组件在 additive 位点返回 null 才无害,返回任何内容都会叠在官方标题后造成双份;且替换位点的守卫维度要按**派发对象**(crumb 的 origin)而非**所在窗口**(session 标记)取,侧会话链上的替换位点会被窗口级守卫误伤。

## 追记:第七轮裁定(2026-12-18,计划经人工批准;独立审核 4 裁定全过、修正采纳)

- **裁定 R7-1(名册计数采官方槽分区 12px 惯用形,勿仿活动徽章)**:官方紧贴标题的 16px pill 徽章为 `kind==='activity'` 硬编码专属(`SessionPanel.tsx:332`,`SessionPanel.module.css:291-317`),槽分区位置(标题正后)与形态均不可达;官方第一方槽分区计数先例=forge 变更请求 `.count`(`Forge.module.css:414-419`:12px 三级色等宽)与官方面板自己的折叠条三件套(`SessionPanel.module.css:673-677`,注释自证「the type of the counts beside the section titles」)——`data-dsmp-roster-count` 采同一三件套;`--dsw-font-xxs-12` 令牌定义 `ui-theme/src/styles/gradient-shadow-text.css:248`。**同笔新增源断言**锁该规则(审核修正:既有测试零断言涉计数,不改动,新增 styles 断言);源注释「count badge」措辞改「count」。座位语义披露:标题行悬停拖拽手柄遮盖行末计数(`SessionPanel.module.css:350/:419-421`,官方 README:46)——所有槽分区同享,非缺陷,e2e 设预期。
- **裁定 R7-2(非全屏到达不展开=官方设计语义,定性报告,零代码)**:归档 `official-session-panel-overlay.md`(沿 R5-7 forge 报告先例)。核心:官方双模成文语义(dock 常驻单一持久偏好;overlay 每会话内存态、仅用户手势、至多一个、不自现——package README「switching back does not reopen it」、设计笔记 2026-11-05「never reappears on its own」);导航不写面板状态;缝隙狩猎无正当缝隙(可见性私有/公开面仅 apply+inject/openOverlay 全仓无/ui-workspace 无导航事件/aside 位移否决);**合成点击 toggle:considered-and-rejected**(破坏共享 pinned 偏好+绕过成文语义+DOM 手势伪造,三轴评估后拒绝记档);同族 6 项差异全扫无一为插件缺陷;侧边栏 subagentchat 无 toggle 为官方 gap(ui-subagent README:30);官方修复方案 A(暴露 sessionPanel 服务)/B(自观察 mainView,先例 ui-open-in-app:81)并列。**island 注记**:静态槽名册不上岛(R5-5),窄窗隐藏时岛显示的是官方子智能体运行计数。
- **裁定 R7-3(版本折入未发布 0.2.0)**:R4/R6 先例续用;guard 零改动;CHANGELOG v0.2.0 内第七轮追加段,并对 R5 追加段的「标题计数徽章」措辞作追记订正(徽章→计数,与 R6 取代 R5 措辞同法);生产同版本 force 流程。
- **dont-do 新教训**:①actions 槽计数必须采第一方 12px 惯用形(forge `.count`/面板 `.fold` 同源),勿仿活动徽章——形态与位置由面板 markup 硬编码分配,槽分区只有行末一席;②缝隙狩猎方法论:私有态+单一手势写入者=无正当缝隙;技术上可达的合成手势路径按「破坏面(共享持久偏好)/语义绕行/手势伪造」三轴评估,拒绝并记档 considered-and-rejected,防后续轮次复燃。

## 追记:第八轮裁定(2026-12-18,计划两版——首版自造私有预算被用户否后修订为统一标准化交付,终版经人工批准)

- **裁定 R8-1(用户三问如实答复)**:①SKILL 功能正式名=「插件页·详细介绍」(「介绍卡」为技能自认旧称);规范(16-22 行/双语对等/高度预算 scrollHeight ≤ clientHeight/四段结构+尾行链接)全部在册,用户表述与记忆无错;②截图页面实渲染标准卡非 README——视觉鉴定实证(卡节「它做什么/设置与使用」可见,README 独有标题「功能矩阵/从零安装/配置速览」零出现),且官方渲染链(plugin-detail readPackageDocument)只渲染一个文档:meta.detail 有效则 README 不可达、命名文件缺失为硬错不回退——生产实包 locale/zh.json+卡文件完备,机制上不可能显示 README;③观感根因三:官方 DetailDocument 对一切文档设 min(560px,60vh) 滚动上限(DetailDocument.module.css:10-12,滚动≠README);R5-R7 加料把名册条撑到 233 显示字符(总渲染行≈20+,超 456px 高度预算——真不合规);卡↔README 逐字克隆句(名册句≥27 字)。
- **裁定 R8-2(流程缺陷四要素入账)**:现象=用户多轮反馈「详情页像 README」未获根治;根因=无卡内容契约测试(行数/对等断言拦不住膨胀)+渲染面验证从未闭环(历轮=源码树推断+tarball grep,用户验收清单发放但未机械断言未记录关闭,R2 gate D′3 ⏳ 悬空);修复=卡模板件同构重写+SKILL 契约测试采纳+扩展守卫(指纹/克隆/高度代理)+验收三查硬门;预防=tests 双件红线+e2e 三查协议。**汇报失真教训**:第三轮口头答复所引「详情页是标准卡,由 v0.1.0 独有文案证明」在档案中不存在(实档 R2-G3 记 v0.0.5 文案句)——汇报引用必须可溯源到在档原文。R2-O1「观感消解」断言追记订正:R5-7 膨胀后不再成立。
- **裁定 R8-3(首版被否→统一标准化,用户方向修正采纳)**:首版自造私有预算指标(≤500 CJK 等)属另立规范,用户裁定「统一标准化交付」——修订为:卡按官方模板件同构重写(5 条一行一条,用户裁定条数,zh/en 同 21 行);测试以 SKILL 自带 package-meta.spec.ts 为基准采纳(22 断言全绿于旧卡——实证标准拦不住膨胀),扩展守卫 plugin-page-card.spec.ts 补两真空档并**标注为扩展**(指纹互斥/克隆重叠按卡内单行粒度防跨行幻影、URL 与标题行豁免/渲染行代理 ≤13);红→绿可证(旧卡 6 红→新卡 0 红)。
- **裁定 R8-4(伴生修正)**:README.en.md:99 陈旧 maxTokens「dropped」段删除(与自身 :95 正确句自相矛盾;zh 侧为 v0.2.0 实际行为——宿主原生继承 child-agent.ts:100-105,插件零 maxTokens 代码);description 修剪为一句(列表两表面单行截断,纯质量项)。
- **dont-do 三教训**:①源码树推断≠渲染验收——介绍卡相关轮次必须渲染面指纹三查+DevTools 高度实测并记录关闭;②卡变更必须复跑标准契约+扩展守卫(无门=轮次膨胀复现——R5-7 即实例);③**优先统一到 SKILL 标准件与自带契约测试,不自造私有规范**(本轮首版教训)。

## 追记:第八轮补充裁定(2026-12-18,用户明示)

- **裁定 R8-5(宿主域两观察项本地存档,现阶段暂不处理)**:用户裁定——W-01(forge 停更告警)/W-02(窄窗跳入不自动开面板)作为债务/隐藏性缺陷**本地存档跟踪**,不向官方提 issue、不由插件接管歪路实现;落地形态=`docs/upgrade/watch-items.md` 登记簿(open/upstream-fixed/dismissed 三态+升线触发器+回归清单+消解记录);跟踪挂点=宿主升线轮次(先过本表再跑 MAINTENANCE 复核表),官方修复落地→回归核验→消解记录→CHANGELOG 记「已消解」。原 R5-7/R7-2 报告继续作为方案库在档。

## 追记:v0.2.0 批次验收闭环与终检(2026-12-18,用户确认)

- **验收闭环**:用户确认「详情卡复验已确认没有问题了」——R8 交付(模板件同构卡/双测试/验收协议)通过真机复验;至此 v0.2.0 批次(R5 名册/R6 琥珀锚定+切换器隐退/R7 计数一致性+overlay 定性/R8 卡标准化+观察项登记)全部真机验收通过。验收台账:R5 名册出现=R6 反馈实证;R6 琥珀/锚定/切换器隐退=R7 反馈(仅余计数样式)实证;R7 计数 12px=R8 反馈(转卡议题,无计数异议)实证;R8 卡=本轮明示确认。观察项 W-01/W-02 按用户裁定登记 `docs/upgrade/watch-items.md` 本地跟踪。
- **终检(门序+四方一致预检)**:typecheck 双绿;test **462/462**(21 文件);工作树净(0 未提交);提交链 13 commits(c6477fe→0ff8f8c);版本四方一致预检过——pkg 0.2.0=CHANGELOG 顶条 v0.2.0、本地无 v0.2.* tag、npm 线最高 0.0.4 无 0.2.0(远端 tag v0.0.1–0.0.4 与 npm 一致,v0.0.5 tgz 在档未发布)。生产桌面 profile 已运行 0.2.0(装内卡指纹核验过)。
- **发布裁定(另裁,呈用户)**:0.2.0 上 npm 与否——tag 推送=发布动作(release.yml OIDC 数秒内 npm publish),须用户明示;发布若行,流程=发布门预检(release-preflight tag 面+tarball 面)→独立合并审核→真合并 --no-ff → main→附注 tag→推送;发布后守卫同笔(published-list 增 0.2.0;0.2.1+ 阶梯断言需同 commit 更新,在档 watch item)。

## 追记:发布裁定(2026-12-18,用户明示)

- **裁定 R9-0(暂不发布,先全面系统性审核)**:用户裁定——v0.2.0 **暂不发布 npm**,发布相关工作(合并/tag/推送)全部暂停;先行按 `dsh-plugin-dev` 规范对插件进行全面系统性审核(代码质量/文档与功能一致性/高可用/易维护/无明显功能缺陷),审核通过后再另议发布。本轮(R9)=全量复审:三路独立审计(宿主半区代码质量/客户端半区代码质量/文档↔功能一致性与治理合规)→差距报告→整改任务清单→独立审核→人工批准→执行。

## 追记:R9 系统性审核与整改执行(2026-12-18,人工批准后落地)

- **裁定 R9-1(三路审计合并分级)**:宿主/客户端/文档三路独立审计完成,合并分级 `r9-audit-findings.md`——无 P0/P1;**P2×2**(H-F1 by-name 同步钩子不查注册、C-1 徽章多语言解析锁 en)+**P3×21**+覆盖缺口 12 项。三路原始件+整改清单独立审核原始件补归档(`r9-audit-{host,client,docs}.md`/`r9-remediation-review.md`,agent 输出逐字冻结)——补上治理链悬空输入(独立审核点名的缺口)。
- **裁定 R9-2(独立审核修正四处修复设计后人工批准)**:审核(96 次源核验)否决/修正——A5 缝隙由 materializeConfig 移 candidateRoutes(原缝隙会抹「重复路由拒载」契约);A2 resolveText 为 plain prop 非 hooks(InjectFace 仅 hooks 仓映 use*);B4 哨兵独立表不入 tierCache(该缓存仅存已结算档位);B5 载重门=仅默认档模式(存储行空档=用户故意选择)。A1 四条约束性修正(独立 verdict map/llm 缺席降级保现行为/candidatesOf 范围/D1 宿主序专测)。清单呈人工,**用户批准「按计划推进」**。
- **裁定 R9-3(整改执行,逐批红→绿)**:T1-T12 全部落地(提交链 7e4464c→cc1baeb,每批证据见 r9-audit-findings.md 台账):2×P2+行为面 P3×4+健壮性 P3×5+文档治理 P3×11+补测(D1/D2/竞态/$ 序列/tick/漂移/超时/门禁/gate 全数同笔)。关键红证:F1 旧码 claimed 实选未注册路由 1 次(bug 复现);B4 旧码挂起查询测试超时 3011ms(bug 本体);C 批 registry.npmjs.org 直查核数(镜像陈旧陷阱避开);卡高度代理当场拦截首个 engines 披露措辞(扩展守卫有效性实证)。全量 test **486/486**+双 tsconfig typecheck 绿;版本维持 0.2.0 折入。
- **裁定 R9-4(D4 渐进清单具名化)**:五项补测(warmRoster/boot 拒载/防抖 dispose/random+priority 接线/EMPTY_STATUSES)具名入 r9-audit-findings.md,渐进不阻塞;W-03(--tarball 占位扫描)按审核裁定降级 watch-item 登记。
- **dont-do 四教训(R9 沉淀)**:见 dont-do.md「独立审核与审计方法论」节。
- **发布裁定**:仍暂缓(R9-0 维持);整改完成后发布与否**另裁**——若行,按 R8 终检所记流程(发布门预检→独立审核→--no-ff→main→tag)执行。

## 追记:R10 设置卡 en 布局修复(2026-12-18,用户批准后落地)

- **裁定 R10-0(版本维持 0.2.0,用户 AskUserQuestion 裁定)**:0.2.0 定版合规——0.0.4→0.2.0 minor 跳跃由 R2-R9 功能集支撑(阶梯规则 2026-12-17 用户裁定:可感知批次开新 minor 线);npm registry 实查无 0.1.x/0.2.x 撞号;远端只见 0.0.x 系 R9-0 发布暂缓所致,非版本号失实。R10 布局修复继续折入 0.2.0,发布门开启时四方一致即可。
- **裁定 R10-1(根因与修复,双路探索+三处亲核+独立审核 GO)**:en 实测 Team 头溢出=行无 wrap/按钮无 nowrap/reset 钮在唯一 wrap 容器外的三重结构缺陷(zh 定宽时代定型);修复取官方 fold-head idiom(wrap 行+nowrap 按钮+整组迁移的行动组),M/N 轮文字弹药已耗尽为档案实证。守卫 spec 红→绿硬证(红 5/5)。审核约束性修正采纳:spacer 源断言改区域作用域(全文件 9 处中 7 处合法存留)。
- **流程缺陷如实入账**:历轮真机验收全部 zh-only,en 渲染验收记录为零——本缺陷穿越九轮的直接成因;e2e-manual 增「布局双语验收」⑦ 号硬步闭环此缺口。zh 版「候选模型清单」疑似裁字亲核排除(cardHeadingStyle 无 maxWidth/overflow)。
- **R9 复核遗留披露**:R9 整改的独立复核 agent 配额墙中断(T1/T2 已 SOUND),重置后原上下文续跑补完——复核未完前 R9 整改不称闭环;补完结果另行追记。

## 追记:R11 控件足迹网格对齐(2026-12-18,用户双语复验反馈后推进)

- **裁定 R11-0(R10 修复验收+新层次反馈)**:用户双截图比对实证——R10 结构修复生效(en 头四钮单行无内折行);残余=en 字母占位致两语排版网格差异大、美感不足。用户两提案(限占位/缩写;悬停全文)经可行性分析合一:cap 足迹+悬停全文(官方 enum-picker 同款),「缩写」否决、代以零信息损失去冗(括注已在 ⓘ)。
- **裁定 R11-1(方向裁定)**:AskUserQuestion 未答,按已标注推荐方向(结构 cap+文案去冗+说明段措辞精简)以最佳判断推进——用户消息原文即「先分析→给方案→再决定走哪个方向推进优化」,推荐方向与其两提案合体一致;生产换装后用户双语复验仍为终门。
- **裁定 R11-2(执行)**:selectStyle cap240+ellipsis(唯一消费方=策略下拉,补 title 悬停全文);routeSelect 280→240;en 策略选项去括注+钉定占位符精简(信息已在 ⓘ:strategy.help/pinnedRouteHelp 逐条核验在案)+defaultsHint 措辞压缩(~293→~248 字符,六角色名全保留——执行中自查否决了裁角色名的半步越界);zh 文案零改动。守卫 spec 扩四面断言,红 4/4→绿 9/9;全量 495/495。
- **如实披露**:中英像素一致不可得(按钮标签宽/文本块行数=语言固有);本轮对齐的是足迹网格;defaultsHint 为措辞级精简(~1 行),文本块厚度差异仍存,后续轮次可再议。

## 追记:R12 按钮单词化——需求锚点修正(2026-12-18,用户二次反馈后落地)

- **裁定 R12-0(需求锚点修正,用户明示)**:用户双截图比对实证——R11 修复下拉足迹后,en Team 头按钮条仍 ~455px(行宽 95%)vs zh ~285px(50%),同一行两语两种布局。用户指出 R11 未精准命中其表述(「限制边框相关字母占位」=按钮条)。执行者入账:需求锚点转移(修复面外延到红框之外的下拉)。
- **裁定 R12-1(方案,用户 AskUserQuestion 确认)**:四钮 en 单词化(Restore/Export/Import/Scores)+四 `*Full` 键载全文+title 全文前缀合成+aria-label 全文——按钮不截断(官方惯例守住)+用户「缩写+悬停完整显示」路线;zh 零改动。效果:en 组 ~250px 与 zh 同构,两语一种布局。
- **流程教训沉淀(dont-do)**:「用户圈选的元素即需求锚点」——修复面禁自行外延转移;官方惯例(如「按钮不截断」)应穷尽其合法推论(缩短标签+悬停全文)再判「不可为」。

## 追记:R12-2 悬停全文撤下(2026-12-18,用户二次裁定)

- **裁定 R12-2-0(用户明示)**:语义精准的四词标签(Restore/Export/Import/Scores)不需要悬停回放完整英文名——中英文保持同构实现(zh 从无短语回放)。悬停 title 回归纯状态/语义提示;aria-label 锚定短词(flash 瞬态换标的稳定名);四个 *Full 回放键全撤,守卫 spec 改钉「无回放键」契约(红 2/2 于修正前)。
- **悬停未显示疑问如实答复**:功能已实现并装进生产(装内 4 命中+守卫钉线+红→绿在案);未见大概率=macOS 原生 title 提示 ~1s 延迟+禁用态不弹(Restore 纯默认模式禁用)——裁定后已无关紧要。
- **沉淀(dont-do 补条)**:悬停只装状态/语义增量,不复读标签;语义精准的短标签自成完整可访问名。

## 追记:R13 发布前终检扫尾(2026-12-19,用户批准计划后执行)

- **裁定 R13-0(三项用户裁定)**:①终点=release-ready 认证(tag/推送/npm 另发指令);②W-01/W-02 属上游官方缺陷,维持「注意上游官方缺陷」存档,非本插件债;③registry `next` 线漂移至 0.3.0-rc.4——取符号级核查(devDeps 维持 rc.1)。技术债范围=D4 五项+R9 复核补完+W-03 清偿。
- **裁定 R13-1(T0 探索报告误判如实入账)**:预检探索 agent(无 git 二进制,以 .git 元数据推断)报「分支不含 origin/main 的 e719ac17,需合并」;执行期亲核 `git merge-base --is-ancestor e719ac17 HEAD` = **已在祖先**——分支为 origin/main 严格超集(领先 38/落后 0),e719ac17 实为 CI build-before-test 顺序修复且早已在分支历史内,**无需合并**。教训:元数据推断的 git 事实必须以真 git 命令复核后才可入计划。
- **裁定 R13-2(执行)**:T1 W-03 清偿(preflight 完整 tarball 面+白名单钉线,commit 02df5ff);T2-T5 D4 五项补测全清(roster-face/拒载/防抖处置可判别/random+priority,变异硬证,commit f49f895/50eb220,全量 514/514);T6 rc.4 核查 56 缝全绿零 P0(报告 rc4-seam-verification.md);T7 scan-secrets 装仓+全历史 1255 blobs 零命中+ci.yml 接线。R9 审计 12 项覆盖缺口至此全部闭。
- **版本门第 9 项声明(撞号,versioning §5 item 9)**:本插件版本阶梯**独立导出,非宿主版本同步**——插件 0.2.0 与 engines/peer 区间字面覆盖的宿主 0.2.x 线(下界 0.2.0-rc.1)构成 major.minor 数值巧合,纯属独立 semver 线的偶合;插件版本不跟随 DSH 宿主版本(AGENTS.md 版本策略常设条款的本记录形态)。
- **版本门第 10 项(重号)**:0.2.0 复用归档开发史区间号——既有裁定 R5-6(见本文件 2026-12-17 记录:「0.2.0 复用归档开发史区间号,npm 从未发布(published-list 守卫证)」),R6-6/R7-3 重申;本轮不重裁,仅引用。CHANGELOG 中 2026-10-26 的 `## 0.2.0` 为归档开发史条目(重号机械面),按 R5-6 裁定接受。
- **R9 复核续跑状态**:配额重置后原上下文续跑(T1/T2 已 SOUND,补 T3→T13+机械门);完成后另行追记。

## 追记:R9 独立复核完成闭环(2026-12-19,T9 终报)

- **复核终报**:R9 整改 13 批(7e4464c→444df60)逐批全 **SOUND**——四处审核修正设计(A5 缝隙/A2 plain-prop/B4 哨兵独立/B5 默认档门)与两个 P2(F1 钩子门禁时序、C-1 解析器官方同式)全部按批准形态落地;断言零削弱(全 R9 范围 0 删 it/0 删 expect);llm 缺席双源用例、NO_CREDENTIAL_STORE ignore、拒载契约、registeredRoutes 语义零回归。**R9 至此闭环。**
- **复核揪出两处文档瑕疵,同笔修正**:①strategy.md 凭据段插入位置割裂失败分类表(UNKNOWN 行成孤儿)——段落移至表后;②「484/484」陈旧计数三处(CHANGELOG/r9-audit-findings/ruling-record:103)订正为 486/486(T12 自身 2 测已越 484;冻结原始件不动)。
- **复核建议项**:T10「abort superseded generations via deriveGeneration」为审核可选项,8s race 已达同一 hang-free 不变量——复核确认实现与批准文本一致,无需补。

## 追记:v0.2.0 发布执行(2026-12-19,用户终验后明示推进)

- **人工实测门(发布前置)**:用户本机重装验证(HEAD 09b8470 现打包,双 preflight 面绿,生产 force 换装指纹核验)后明示「没有问题」——repo AGENTS 的推送/发布前实测门满足。
- **裁定 P-1(用户指令,预检五面)**:「再检查一下,远端仓库相关与 npm OIDC 相关没问题,规范的进行 Tag 推送与发布相关执行」。预检全绿:①preflight tag 面 `ok — dsh-subagent-plus@0.2.0 (v0.2.0)`(脚本直查 registry.npmjs.com);②registry truth 0.0.0-stage…0.0.4、latest=0.0.4、无 0.2.0 撞号;③release.yml OIDC 形态完整(`id-token: write`/npm@11/显式 `--registry https://registry.npmjs.org`/无 NPM_TOKEN/无 environment);④`repository.url` 与 `github.com/GeerMrc/dsh-subagent-plus` 精确匹配;⑤main 无分支保护;TP 绑定经 v0.0.4 同 workflow OIDC 发布成功史(run 45176280079)在案——绑定经成功发布即存续,无 2 天窗之虞。
- **裁定 P-2(本地 main 领先 1 亲核)**:checkout 时发现本地 main 领先 origin/main 一个未推提交 c6477fe9(v0.0.5 编号的 host-0.3.0 适配批次折入,2026-12-17)——推送前亲核:该提交是发布分支祖先(内容全部经 T9/T10 复核与实测门),即 manifest「0.0.5 预留未发」的历史来源(代码入 0.2.0 线、版本号从未上 npm),无意外内容,随 main 一并成为公开历史。
- **执行序(先 main 后 tag,纪律照章)**:CHANGELOG v0.2.0 头日期刷新 2026-12-18→2026-12-19(commit 9a2fb4c)→ main 快进+merge --no-ff(66f3090,分支全量+本地领先折入一并入线)→ 推 main(e719ac1..66f3090,触发 ci 绿 47s)→ 附注 tag v0.2.0 指向 66f3090(注记:阶梯/ADR 0004/五至十三轮内容/engines 区间/双复核/实测门)→ 单独推 tag。
- **发布结果**:release.yml run 50335904466 全步骤绿(34s):preflight 双面/typecheck/build/test/pack+P7/--tarball/GitHub Release/npm OIDC publish——全程零 token 零 TOTP。
- **发布后三验**:registry 0.2.0 上架 `latest=0.2.0`(传播约 50 秒,先以 curl 直查端点判明为传播延迟非发布失败);tarball URL HTTP 200;npm `dist.shasum fea8350f…59cdc9` 与 GitHub Release 资产逐字节一致(179777 B,非 draft)。
- **同笔收账**:manifest.spec 已发版本表 += 0.2.0 并立「休止态」豁免(released 树休于自发布号为合法态;resting 随发布同步,漏更即红——与 CHANGELOG 锁步测合力强制下批先 bump 再改树)。
- **后续(用户指令)**:桌面客户端本地目录安装→npm 仓规范安装替换,使后续版本可在桌面客户端一键自动更新。
- **裁定 P-3(桌面替换执行+镜像滞后事故四要素)**:remove+残迹清扫后 registry 源首次无版本号 `add` 解析出 **0.0.4** 陈旧 latest——根因=`~/.npmrc` 钉 npmmirror(pnpm 生效值)+镜像未同步刚发布的 0.2.0;立即移除错误版本,改**精确版本号** `add dsh-subagent-plus@0.2.0`(env 强制 npmjs.org),以档案锁档 integrity 与 `registry.npmjs.org dist.integrity` 逐字节一致终裁 ✓。依赖记录形态 `"dsh-subagent-plus": "0.2.0"`(registry 精确号)与档内其他 registry 源插件(websearch `0.2.4`/mm-resilience `0.0.3`)同式,桌面端一键更新解析面就绪。生产树指纹终验:headerActionsStyle×4/TIER_LOOKUP_TIMEOUT_MS×2/CHANGELOG 2026-12-19/strategy.md UNKNOWN 行全对——与发布物一致。沉淀入 dont-do「发布日安装与镜像滞后」。
