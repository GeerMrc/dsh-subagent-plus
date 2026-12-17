# 第二轮接管审核 · 差距报告(2026-12-17-r2 · 阶段 3–5)

输入:用户真机验收反馈(双模型信息/详情页观感/effort 显示 Low)+ 会话包取证([a1-effort-forensics.md](a1-effort-forensics.md))+ 双路独立探索(官方输入栏契约变更史 + 插件仓全面审计)。第一轮(0.3.0 适配)已用户验收通过;本报告只列第二轮差距。

## 整改面(进本批)

| ID | 缺口 | 级 | 证据锚 | 处置 |
| --- | --- | --- | --- | --- |
| R2-G1 | **徽章与官方选择器结构性冗余**(用户截图 1):官方 v0.2.3-alpha.3(`04a735f556`/`28eff4efd0`/`e65f956950`)起为 continuable 子会话提供完整交互式模型单元(读同源 `modelSelection` 投影、`subagents.selectModelByUser` 可切换、折叠态显示模型+档位);插件徽章(`conversation.input.right` order 10)与之同栏相邻、数据同投影族,0.2.x 时代「唯一信息源」前提消亡,唯一残留差异 = provider 前缀(官方折叠态不显示,展开菜单分组标题可见) | **P1(用户可感知)** | `ui-model-selection/src/client/directory.ts:45-47`(现行)vs `service.ts:78`(rc.5:`available = subagentAddress === undefined`);`InputBar.tsx:546-547`(right 槽紧邻 model 槽);`slot-catalog.ts:2465`(right 官方占用者空) | **B2 移除**(裁定 1 追认):删 `badge.tsx` + `badgeRoute`(`badge-logic.ts` 其余 4 函数保留)+ 6 测试用例 + `badge.aria` 键(zh/en)+ 注册块(`client/index.ts:62-73`)+ 10 处文档面(README.md :7/:22/:94、README.en.md :7/:22/:93、plugin-page.{zh,en}.md :11、strategy.md :74/:84、settings.md :29、upgrade.md :17) |
| R2-G2 | **派生行 effort 物化空值固化链**(用户截图 1 的 Low 根因):D1 空结果缓存污染(`catalogueExtrasOf` 对成功返回无条件 `tierCache.set`,含 `{efforts: undefined}`;仅 throw 不缓存)+ D2 空派生 settle 无自愈 + D3 路由相等即不刷新(by-name 覆写与步边界 `:618-619` 同类)→ 策略已选的 medium 被无 effort 选择覆写 → 适配器默认 low 物化 → 显示 Low | **P0(功能缺陷)** | 判决书全链;`index.ts:225-243`(D1)/`:257-296`(D2 settle)/`:394-398`+`:654-660`(by-name)/`:618-619`(步边界) | **B1 修复**:D1 仅 efforts 非空才缓存(空结果同 throw 不缓存→下一次 rederive 即每个子代理创建/设置提交都重跑,自愈);D3 类步边界早退改「路由相等但 effort 与意图不符时刷新」;load.spec 桩测(首次无 reasoning/再次带档位→第二个子代理行携带物化 effort)+ 步边界 effort 用例 |
| R2-G3 | **详情卡不合技能标准结构**(用户截图 2/3):非 README 回退(meta.detail 链正常,兼容句=v0.0.5 新文案可证),但**缺「设置与使用」段、缺尾部 footer「问题反馈与版本发布」、关闭/兼容分段**;且卡 tagline 与 `locale/{zh,en}.json` meta.description 近乎逐字重复(同屏三处重复观感的插件可控面) | **P2(规范缺口)** | `docs/plugin-page.{zh,en}.md`(19 行,缺段对照 ui-patterns §1 标准结构);`tests/manifest.spec.ts:58-121`(无文案锁——重构面小);repo-url `package.json:98-101` | **B3 标准化**:补设置与使用段(设置页入口+统一保存语义);合「关闭与兼容」;尾行 footer;重写卡 tagline 与 meta.description 差异化;en 镜像 |

## 已核实记录(非缺口/重定性)

| ID | 项 | 结论 |
| --- | --- | --- |
| R2-O1 | 详情页「疑似 README 引用」 | **误判澄清**:页面即详细介绍卡正常渲染;「像 README」观感来自三重近似文案重复(头部描述+卡引用块+组件行,后者宿主渲染不可改)+ 缺段导致信息量薄。R2-G3 修复后观感消解 |
| R2-O2 | F-D(原 F3 provider-managed 守卫) | **重定性为当前不可达**:`subagent` 设置 ns 在 0.3.0-rc.1 纯数字 schema(`z.number()` 默认 1/8,`subagent/src/index.ts:198-201`);`'provider-managed'` 仅存在于 tool-subagent 自身 Config(插件不编辑该面)→ 降 watch item,回看触发=宿主扩宽 subagent 设置 ns。落 ruling-record(r2) |
| R2-O3 | effort「Low」的另一半真相 | **设计内行为**:派生模板有意分层(test/qa 族→`lowest`;ADR 0013/0014)——`test-*` 名子代理修复后仍将跑**显式 low**;非缺陷,写入验收预期与文档澄清(用户可关 nameMapDefaults/改名/自定义行) |
| R2-O4 | 官方覆盖面证据(第一轮遗漏面) | `conversation.input.right` 官方占用者空(`slot-catalog.ts:2465`);官方折叠态不显示 provider(`ModelSelect.tsx:525/:539-542`,provider 仅展开菜单分组标题+`model.label` 扩展点+transcript 通知)——徽章移除后 provider 信息仍可达 |
| R2-O5 | 五项 SPEC 级增强 + 三项既有挂账(CHANGELOG :142) | 裁定 2 追认:挂账 SPEC 积压,各过 spec-brainstorm 门另立批;不入本批 |

## 风险登记更新(round2 增补)

| # | 面 | 风险 | 级 | 处置 |
| --- | --- | --- | --- | --- |
| K13 | 徽章移除 | 用户可感知功能移除(0.2.x 时代唯一信息源)——后悔窗口:分支历史可回滚;发布(验收门)为最后拦截点;验收清单显式确认项 | 用户裁定已追认 | Gate D′ 验收确认 |
| K14 | B1 修复面 | D1 修后若宿主 resolveModelInfo 对某 provider **永久**无 reasoning,派生行仍空 effort(诚实降级:该模型确无档位表时 `''`=跟随默认是正确语义)——非缺陷 | 注记 | 判决书「排除项」已证宿主能力完好 |
| K15 | 文档波及 | 徽章移除涉 10 处文档面;遗漏任一处即「文档失真」缺口 | P2 | B2 白名单逐处改;B7 独立审核对账 |
| K16 | 验收预期 | 「effort 显示 Medium」对 `test-*` 名子代理**不成立**(设计内 lowest)——照旧验收会误判为未修复 | 预期修正 | 判决书「设计内行为澄清」节 + Gate D′ 清单改用非关键词名子代理验证 medium |

## 待用户裁定项(计划批准时已追认,记录于 ruling-record-r2)

1. 徽章处置 = **移除**(R2-G1;版本联动 **0.1.0 minor**——用户可感知行为变更,versioning §1b)
2. 五项 SPEC 级增强 = **挂账**(R2-O5)
3. 批次终点 = **止于真机验收门**(继承第一轮裁定)
4. F-D 重定性 = 维持现状降 watch item(R2-O2)
