# ③ 功能状态(阶段 2 · 权威序与对账 2026-12-17)

**权威序现状**:仓无 STATUS.md / session-roadmap.md / progress/*.md;治理文档 = `docs/decisions/` 16 件 ADR(2026-10-29…2026-11)+ CHANGELOG + docs/dont-do.md。无同级冲突 → 无「进度文档自相矛盾」缺口。按「无计划文档仓」重建:代码 + 提交史 + ADR(审计已重建历史弧,见 takeover-report)。

## README/plugin-page 功能声明 × 判定物对账(逐行:判定物类型 = 测试用例名 / Config 读取点 / Remote 方法 / 提交号)

| # | 功能声明(README.md) | 判定物 | 类型 | 对账 |
| --- | --- | --- | --- | --- |
| 1 | 钉定单一路由(策略 pinned) | `load.spec`:"selects the pinned route for an unmatched child";`src/pin.ts`;Config provider/model/reasoningEffort 读取点 | 测试+读取点 | ✓ |
| 2 | 轮询/随机/优先级多候选分发 | `strategy.spec` selectChildRoute(S-02);`coverage-matrix.spec` H1/H2/F3/G4;Config `priority`(≤5,ADR 0005 唯一路由源)+ `strategy` | 测试+读取点 | ✓ |
| 3 | 独立兜底路由 | `load.spec`:"the chain ends at the fallback only when every candidate is cooling (G3)";Config fallbackProvider/fallbackModel/fallbackReasoningEffort | 测试+读取点 | ✓ |
| 4 | 健康感知故障冷却降级 | `load.spec`:"records a failure and selects the next healthy route for the next step"/"cools every route of a provider on a credential failure";`strategy.ts` classifyFailure(S-03)/RouteHealth;Config cooldownMs | 测试+读取点 | ✓ |
| 5 | Team 关键词映射(by-name) | `load.spec`:"selects the mapped route for a keyword-matched teammate";`name-map-row.spec`;ADR 0006/0007/0010;Config nameMap/nameMapDefaults | 测试+ADR | ✓ |
| 6 | 能力 KB 衍生默认映射 | `capability-kb.spec`×5;`coverage-matrix.spec`:"shipped KB (H2)";`strategy.ts` STARTER_TEMPLATE_ROWS/deriveStarterRows;Config capabilityOverrides | 测试+读取点 | ✓ |
| 7 | 徽标(子代理路由可视化) | `badge-logic.spec`×20;`badge.tsx`;conversation.input.right 槽(client/index.ts:76-81) | 测试+槽注册 | ✓ |
| 8 | 设置页(合并卡:运行限制+候选清单+兜底+高级折叠) | `settings-controller.spec`×58;`official-surfaces.spec`×23;`unified-save.spec`×16;settings.section 槽 order 17;configForms.get('subagent')+自有 ns 双面 | 测试+读取点 | ✓ |
| 9 | 双语策略通知(折叠行,不污染气泡) | `load.spec`:"a round-robin child gets the bilingual strategy-assignment notice";`strategy.ts:907-1015` 通知构造器;MessageSourceMap 合并(index.ts:82-86,kind='dsh-subagent-plus/model-selection' 命名空间化) | 测试+声明合并 | ✓ |
| 10 | 二进制接管(安装即接管,禁官方 subagent 编辑面;插件页开关=唯一关闭入口) | `takeover-patch.spec`:"disables ui-settings-subagent; never disables subagent-model-selection-settings/subagent/tool-subagent; still inserts exactly the plugin row";ADR 0005(候选清单取代 allowlist)+binary-takeover ADR | 测试+ADR | ✓ |
| 11 | 兼容声明「DSH ≥ 0.2.2(agent.model.select 通道)」 | `load.spec`:"agent without model property (pre-0.2.2 host): routing is inactive — said ONCE, not silently (PH6)";agentModelOf 结构化守卫(index.ts:164-170) | 测试+守卫 | ✓(**本批适配后将更新为 0.2.2+/0.3.0 双线文案**) |
| 12 | 热配置(保存即活,无需重启) | `settings.spec`:"re-reads handle fields on every current() call in volatile mode";LivePinConfig(settings.ts:32-79) | 测试+读取点 | ✓ |

## 文档失真检查结论

- README.md/README.en.md/CHANGELOG/plugin-page.{zh,en}.md/locale/*.json 声明 **12/12 有判定物**,无「声明了但无判定物」失真项。
- locale 描述句(package.json description + locale meta)"Route every delegated child agent by strategy: pin…round-robin/random/priority…health-aware failover, a fallback route, and a settings page" 与上表 #1/2/3/4/8 逐条对上 ✓。
- `docs/strategy.md` §五已知限制 9 项与 `docs/dont-do.md` 各节——自洽(限制如实披露,不构成失真)。
- 已知技术债在档(CHANGELOG :119):DOM 渲染测试、命名预设集、L1 远程 KB 同步——**挂账如实,非失真**。

## 进行中/未知项

- 无 ⏳ 进行中项;无可重建清单外未知项。当前活跃整改面 = 断代适配(见 `docs/upgrade/2026-12-17-breakage.md`),非功能缺口。
