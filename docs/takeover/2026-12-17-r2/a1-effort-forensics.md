# A1 会话日志取证判决书(F-B:配置 medium 而子会话显示 Low · 2026-12-17)

取证对象:用户上传测试会话包(父 `session-469cb024` + 子 `0ff57acc`,jsonl 明文);解包于隔离目录,事件级逐行解析。

## 事件时间线(子日志逐行,毫秒锚)

| seq | 事件 | 内容 | 判读 |
| --- | --- | --- | --- |
| 0 | `subagent/descriptor` | mode=continuable,label=测试回复任务 | 委派创建 |
| 1 | `model/selection` | **strata/Qwen4-35B-A3B-MXFP8 · xhigh** | 官方 setup 落盘的 `create.initialModel`(`manager.ts:1030`)= 父路由继承——**本次委派未带 agentOptions**(官方侧仅两个追加源:setup 与 `selectModelByUser`,后者为用户动作,日志无) |
| 4 (+4ms) | `model/selection` | **sz/Qwen3.8-27B-FP8 · medium** | **插件策略 select 正确落盘,effort 完好**——候选行 medium 原样传递(`index.ts:552-559`) |
| 6 | `turn/start` | — | 回合开始 |
| 8 (+12ms) | `model/selection` | **sz/Qwen3.8-27B-FP8(无 effort)** | **插件 by-name 钩子覆写**——见 seq 14 通知佐证 |
| 14 | `user/message`(插件通知) | `[按角色指派 model assigned by keyword: 匹配角色 "test-responder" 的队友所有请求运行 sz/Qwen3.8-27B-FP8]` | **by-name 命中实锤**:子代理名 `test-responder` 子串命中派生模板关键词 `test`(test/qa 族) |
| request/header | (首请求) | **reasoningEffort: "low"**(适配器默认物化) | 最终选择无 effort → `resolveCallWithInfo` 物化 provider 默认 `low` → `adapterDefaults` 置位 → 投影 `lastUsed` 按官方规则省略 effort |

## 三假设判决

| 假设 | 判决 | 证据 |
| --- | --- | --- |
| ① 官方 0.3.0 覆写(时序回归) | **否决** | 官方仅两处 `append('model/selection')`:setup(=seq 1,创建期)与 `AgentModel.select`(全部插件/用户路径);seq 8 与 seq 14 插件 by-name 通知同回合出现,载荷无 effort = 插件行路由无 effort |
| ② 插件路径丢 effort | **部分成立(真相)** | 主策略路径不丢(seq 4 有 medium);**派生 by-name 行物化出空 effort** 详见下节根因链 |
| ③ 用户手工改动 | **否决** | 日志无 `selectModelByUser` 通道事件;测试场景无手工交互痕迹 |

## 根因链(缺陷级,全部插件侧)

1. **命中行是派生默认行**:用户 `nameMap: []` + `nameMapDefaults: true`(desktop profile patch 实读)→ 生效映射 = 12 行派生模板;`test-responder` 子串命中 `test` 行(F 族,`strategy.ts STARTER_TEMPLATE_ROWS:96-109`)。
2. **派生行的 effort 物化为空**:`deriveStarterRows` 对每行调 `resolveSemanticEffort(route, intent)`(`strategy.ts:387` 区);当候选的档位表缺失时其文档语义即「materialise nothing」→ 返回 `''`(`strategy.ts:73-74`)。候选档位表来自 `catalogueExtrasOf`(`index.ts:218-243`)→ `llm.resolveModelInfo`。
3. **空结果被永久缓存(缺陷 D1)**:`catalogueExtrasOf` 中 `tierCache.set(key, extras)` 对**成功返回**无条件缓存——含 `{efforts: undefined}` 空结果;仅 throw 路径不缓存("Failures stay uncached" 注释自证)。一次瞬时失败形态(成功但无 reasoning 或 undefined info)即污染缓存,直到下一次 `llm/adapters-updated` 才清除——而适配器无变更时该事件不再来。
4. **空派生无自愈(缺陷 D2)**:某次 derive 中 extras 空(throw 路径返回 `{}` 不缓存,但**该次派生循环照样 settle**),`derivedRows` 以无 effort 形态固化;下一次自愈机会 = 下一外部事件(settings 提交/适配器更新)——测试前无事件即带着空 effort 行运行。
5. **by-name 覆写策略选择(缺陷 D3-形态)**:`rowRoute` 将 `''` effort 折叠为无 effort(`index.ts:394-398`),by-name select(`:654-660`)以 `{sz, Qwen3.8}` 覆写了策略已选的 `{sz, Qwen3.8, medium}`——**路由相等、effort 被丢弃**。与步边界 `:618-619` 早退同属「路由相等即不刷新」缺陷类。
6. **显示链收口**:无 effort 选择 → 适配器默认 `low` 物化 → header `reasoningEffort:"low"` + `adapterDefaults` 置位 → 投影 `lastUsed` 省略 effort(`core/agent/src/model-selection.ts:59-61`)→ 徽章无 effort 段 + 官方选择器显示默认 `Low`——与截图逐点吻合。

**排除项**(宿主面干净):`LlmResolvedModelInfo.reasoning` 形状在 0.3.0-rc.1 完好(`llm/src/types.ts:454-465`);`resolveModelInfo` 签名/存在性完好;设置页目录在用户保存时能取到档位(用户正是经档位下拉配的 medium——证明该宿主上 resolveModelInfo 对 sz/hh 可返回 reasoning)。⇒ 空结果是一次**瞬时失败形态**被缓存固化,非宿主能力缺失。

## 设计内行为澄清(非缺陷,须写入验收预期)

即使 D1/D2 修复后,派生模板**有意**让 test/qa 族行跑 `lowest` 档(`ADR 0013/0014`:质量把关→top、执行构建→mid、快速验证→lowest)——`test-responder` 这类名字的子代理将跑**显式 `low`**(qwen 词表 [low,medium,xhigh] 的最低档),即便候选配置为 medium。这是派生模板的分层设计;用户可关闭 `nameMapDefaults`、改子代理名、或加自定义行覆盖。**Gate D′ 验收预期修正**:「effort 按配置生效」应使用**非关键词命名的子代理**(如 `worker-1`)验证 round-robin medium;`test-*` 名子代理显示 Low 属设计内(修复后为显式 Low 而非适配器默认)。

## 修复面(B1 输入)

- **修 D1**:`catalogueExtrasOf` 仅在 `efforts !== undefined` 时写缓存;空结果同 throw 路径不缓存 → 因 `agent/created` 每次都 `await rederive()`(:550)+ settings 提交(:203)都会重跑,下一子代理即自愈。
- **修 D3 类**(`:618-619` 步边界早退,计划既定无条件修):路由相等但 effort 与意图不符时刷新 selection。
- **测试**:load.spec 桩式验证——首次 resolveModelInfo 返回无 reasoning、再次返回带档位 → 第二个子代理的派生行携带物化 effort;步边界 effort-only 漂移修正用例。
