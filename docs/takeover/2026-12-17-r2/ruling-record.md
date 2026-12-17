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
