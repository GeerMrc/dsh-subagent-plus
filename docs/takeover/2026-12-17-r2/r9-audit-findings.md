# R9 全面系统性审核——三路独立审计合并差距报告(2026-12-18)

> 用户裁定 R9-0(发布暂缓):发布前按 dsh-plugin-dev 规范对 v0.2.0 做全量复审。三路独立审计(宿主半区/客户端半区/文档与治理)已完成;本报告合并分级,整改清单经独立审核后呈人工批准。基线:插件 v0.2.0(44a59dd+5fa5921 工作树净),宿主 0.3.0-rc.1 实源逐点核验。

## 总判定

- **无 P0/P1**。三路一致:代码合同面(事件键/槽契约/生命周期/并发/处置对称)对 0.3.0-rc.1 源逐点合规;文档可信度高(README 14 行矩阵逐条溯源命中,治理链自洽)。
- **P2×2**(行为性缺陷,值得修复):
  - **H-F1(宿主)**:by-name 层的 failOpen 注册检查在 0.2.2+ 宿主创建序下失守——注册检查挂在 `agent/created` 异步路径,但宿主先 await `agent/created` 后才注册子代理名(`manager.ts:1095` 晚于 `agents.create()` 返回),创建期 `namesOf` 必 UNAUTHORIZED→检查从不运行;真正执行 by-name 选路的 `agent/inbox/claimed` 同步钩子只查健康不查注册→**退役/ghost 路由的映射行仍会被 select**,首个请求 NO_ADAPTER(能否自愈取决于失败路径形态)。复现场景与修复选项见审计原文。
  - **C-1(客户端)**:model-label 非目标形态(带徽章模型在主会话 trigger/menu)未逐像素复刻官方默认——`resolveBadgeText` 硬编码取 `en`,而官方经注入面 `resolveText: ctx.locale.resolveText`(走活动语言回退链)——zh 环境下官方徽章显示「推荐」、插件显示 "Recommended"。**正解已核实**:官方 `ModelSelectInjected.resolveText` 即 `ctx.locale.resolveText`(ui-model-selection/index.ts:191),槽 owner 无此字段——但我们的注册可自带 `inject` 工厂闭包携带解析器(`ctx.get('locale')` 惰性),组件经 `InjectFace` 收 `useResolveText`;连带 C-2(徽章几何:官方 `.badgedName` inline-flex gap4px/名称 ellipsis/Tag flex:none 三规则,我们用空格文本节点连接)同笔以 PAGE_STYLE_CSS 复刻。
- **P3×21**(精度/残余/覆盖面,分批清):
  - 宿主:F2 effort memo 终身空档残余(已知,测试明示接受)、F3 凭据族失败码缺口(MISSING_CREDENTIAL/ACCOUNT_SIGN_IN_REQUIRED/ACCOUNT_TOKEN_INVALID 未入冷却表)、F4 legacyDiff 注释实参反写(代码正确有测试钉)、F5 手改文档重复路由双权重、F6 目录查询无超时/永久重复(已知取舍)。
  - 客户端:C-2 徽章几何(随 C-1 同笔)、C-3 done 行时间回退与官方分叉(max 形套了 done)、C-4 名册行无时钟(dock 态年龄冻结;官方 1s/相对节拍)、C-5 目录加载中失效被丢(无 dirty 锁存)、C-6 save 文案 $ 序列替换风险(应改 t 参数形态)。
  - 文档/治理:F-01 published 注释失准(0.0.5 从未 npm 发布——列表保守正确,注释混两态)、F-02 README latest 陈旧(现 0.0.4)、F-03/F-04 en 镜像小分叉、F-05 D15 编号撞号、F-06 卡片下界与 engines 分叉未声明、F-07 workflow 守卫覆盖缺口(对照技能模板缺 locale 断言)、F-08 AGENTS 阶梯同笔义务未写明、F-09 dont-do 引文过期、F-10 文档版本戳陈旧、F-11 breakage.md 冻结件无订正脚注。
- **覆盖缺口**(三路合计 12 项,择承险者优先):F1 宿主序路径无测试、by-name memo 档位漂移未测、凭据族码无用例、random/priority 未走过宿主接线层、防抖处置路径未测、boot 拒载路径未测、组件级渲染测试缺失(现依赖源断言)、warmRoster 无测试、done 时间回退未测、并发失效未测、$ 序列未测、EMPTY_STATUSES 回退仅源断言。

## 整改批次建议(待人工批准后执行)

- **批次 A(行为修复,P2+高值 P3)**:A1=H-F1 by-name 注册门修复(inbox/claimed 钩子查注册缓存或 failOpen 降级不 select,含负缓存预热);A2=C-1+C-2 徽章官方复刻注入工厂+CSS 三规则+测试更新;A3=C-3 done 时间回退对齐官方;A4=F3 凭据族三码入表(含 strategy.md/测试同步);A5=F5 候选去重;A6=F4 注释修正。
- **批次 B(健壮性/体验 P3)**:B1=C-5 dirty 锁存;B2=C-6 t 参数化;B3=C-4 名册时钟(镜像官方节拍);B4=F6 目录查询超时+空档哨兵(与 F2 memo 重物化联动评估);B5=F2 by-name memo 档位重物化(失败触发路径最小版)。
- **批次 C(文档/治理清一色)**:F-01/F-02/F-05(发布前必清)+F-03/F-04/F-06/F-08/F-09/F-10/F-11+F-07(workflow 补断言)。
- **批次 D(覆盖缺口补测,随对应批次同笔)**:D1=F1 宿主序用例;D2=凭据码用例;D3=组件级渲染测试骨架(RosterSection/LineageTitle/ModelLabel 最低集);D4=其余源断言→行为测试升级(渐进,不阻塞)。

## 整改执行台账(2026-12-18,人工批准后逐批落地)

独立审核(96 次源核验)修正四处修复设计后执行:A5 缝隙由 materializeConfig 移至 candidateRoutes(选择视图);A2 resolveText 为 plain prop(InjectFace 仅 hooks 仓映 use*),注册补 locale:NS(注册原有);B4 哨兵独立表不入 tierCache(仅存已结算档位),超时经 race+AbortSignal;B5 默认档门为载重门(存储行空档=用户故意选择)。每批红→绿硬证在案。

- **T1/A4+D2+A6** commit 7e4464c:STICKY 三码(ACCOUNT_SIGN_IN_REQUIRED/ACCOUNT_TOKEN_INVALID/MISSING_CREDENTIAL;NO_CREDENTIAL_STORE 有据排除钉于 spec+strategy.md)+ legacyDiff S-slot 注释实参订正。红证:未知码忽略契约 :267 不动。
- **T2/A3** commit 233bbba:名册 done 时间三分支(官方 :511/:513 分叉)。红证:旧码 `[1000,1000]` vs 新 `[200,1000]`。
- **T3/A5** commit dac4639:candidateRoutes 按 routeKey 首现去重。红证:旧码 3 路由 vs 期望 2。
- **T4/A2** commit 5a15884:徽章 resolveText 注入 prop(官方 :191 同式)+`.badgedName` 三规则 PAGE_STYLE_CSS 复述(Tag 不转发 data-*,包裹 span 承锚)。红证:旧码 4 断言红(2 resolver 路径+2 源断言)。
- **T5/B1** commit cdb1eb3:目录脏锁 trailing-edge(拒绝置脏/finally 重跑/disposed 守卫)。红证:旧码竞态测试 1011ms 超时红。
- **T6/B2** commit(同批):save.* 三调用点 t 参数化+$ 序列源守卫(防 `String.replace` 替换模式 `$& $' $` $$`)。红证:旧码 replace 幂等断言红。
- **T7/B3** commit 7ae7556:rosterTickMs 纯函数(1s 运行中/30s 已停/0 无)官方三态时钟。红证:旧码 frozen-now 断言红。
- **T8/A1+D1** commit 4972751:F1 同步钩子注册门禁——rederive 尾刷新 verdict 快照(同 in-flight promise,宿主 await 链保序),钩子读快照拒绝未注册映射行,llm 缺席保持现行为(双源无 llm 用例零回归)。红证:旧码 claimed 时实选未注册 zai 路由 1 次(F1 bug 复现)。
- **T9/B5** commit 4b6a743:memo 无档位+默认档模式按名重匹配刷新路由;存储行故意空档门禁同笔钉死。红证:旧码同子步边界重选无档位。
- **T10/B4** commit 6cdaf53:resolveModelInfo 传 AbortSignal+8s race 超时+60s 限时哨兵表(adapters-updated 双清,弃查询 late-rejection 吸收)。红证:旧码挂起查询测试超时 3011ms(bug 本体)。
- **T11/C 批** commit 1fb72e6:11 项全清(registry.npmjs.org 直查核数 0.0.4/latest;D15→D18 让位重编;en 配置块补 nameMapDefaults;双语卡 engines 披露——高度代理当场拦截首个 en 措辞,瘦身回预算内;release.yml P7 补 locale+client 断言;--tarball 扫描降级 W-03)。
- **T12/D 批**:badgedNameOrder 纯函数提取+测试(徽章排序官方序,零 DOM);全量 484/484 绿。

### D4 命名补测清单(渐进,不阻塞发布;防匿名蒸发)

1. **warmRoster 无测试**:rosterFace 的 warmRoster(官方 prepareCatalog 镜像)仅源断言,升级为行为测试(FakeContext+投影服务)。
2. **boot 拒载路径未测**:validateStrategyConfig 结构性发现→插件拒载(warn+空态)的端到端路径无 load.spec 用例。
3. **防抖处置未测**:adapters-updated 200ms 防抖窗口内 fiber dispose→adaptersTimer 清理路径(:812)无用例。
4. **random/priority 宿主接线层**:两策略经 ctx.plugin 完整接线的选路行为(现仅 strategy.spec 纯函数层覆盖)。
5. **EMPTY_STATUSES 回退**:RosterSectionCount 的 EMPTY_STATUSES(状态服务缺位→列表行 running 回退)仅源断言。

## 治理结论

- 版本维持 0.2.0 折入(未发布;registry latest=0.0.4 直查证实)。发布仍暂缓,另裁。
- 全部整改经独立红→绿硬证;全量 484/484+双 tsconfig typecheck 绿;沙箱/换装/真机复验按批准计划门序另行执行。
