# 宿主 0.3.0-rc.4 符号级核查报告(R13·T6,2026-12-19)

> 用户裁定(R13):registry `next` 线已推进至 0.3.0-rc.4 而 `engines.dsh ">=0.2.0-rc.1 <0.4.0"` 覆盖之——发布将承诺一个未实测宿主,取符号级核查;devDeps 维持 rc.1(与已装宿主一致)。核查方法:消费缝清单**机械派生自 src/**(import 语句+`ctx.get`/`$on`/`on`/槽名/事件名字符串字面量),对照 registry.npmjs.org 直装 18 包(17 devDeps+model-selection 孤包)的 0.3.0-rc.4 类型/运行面逐缝判定;断代条目经官方仓 tag `dsh-v0.3.0-rc.4` 的 `docs/upgrade-guide/` 只读取证。

## 一、判定总表(56 缝,全绿)

**Host 半区(事件 6+服务 4+API 17+数据形态 8)**:agent/created、agent/inbox/claimed、agent/pre-step、agent/request、agent/request-error 五事件与 `agent.model.select(selection)` 在 dsh-agent rc.4 健在;`subagents.namesOf`、`SubagentAddress`(主包 control-types)、`agentTeams.tryMembership` 健在;llm 三 API(listProviders/listModels/resolveModelInfo)健在且 `resolveModelInfo(provider, model, signal?: AbortSignal)` 三参签名不变;LlmFailure 载荷(providerRetryAfterMs)与凭据族码表(ACCOUNT_SIGN_IN_REQUIRED/ACCOUNT_TOKEN_INVALID/MISSING_CREDENTIAL——R9 T1 新入冷却表的三码)健在;createUserMessage/boundContextSummary/MessageSourceMap 健在;sessions.requestHeader/refreshProjections 健在;投影数据形态全链(projectionsBySession[].state 含 'migration-required'、subagentCatalog、subagentTiming.lastTurnCompleted、byId.formatStatus/origin:'subagent'/parentId、end-seed fork 判别、eventAt/inheritedEventCount)在 typert/remote-client 面健在。

**事件族(5)**:llm/adapters-updated、llm/models-updated、credentials/record-updated、credentials/reference-updated、settings/document-updated、connection/reset 在各声明包 rc.4 健在。

**Client 半区(槽 5+注入面 6+服务 3)**:conversation.session.panel.section(+.actions)在 ui-session-panel rc.4 健在;conversation.session.header.lineage 在 ui-conversation 健在;settings.section 在 ui-settings 健在;**conversation.input.model.label 在 model-selection 0.3.0-rc.4 完整类型面声明**(slots.d.ts+ModelSelect.d.ts)且 **`ModelSelectInjected.resolveText` 注入面健在**(R10 A2 修复的官方锚在 rc.4 不变——插件照旧合法);ui-slots 的 inject/register/InjectFace/PropsRuntime/PropsLocale/HostObservable/Translate 全健在;Tag 原语、uiSession.sessionStatus、uiWorkspace.openSession、remote.models、configForms.whileServed 健在;locale.register/bind/resolveText 健在。

**Cordis delta**:宿主线 vendored `@deepseek-ai/cordis` 0.3.0-rc.4 = **4.2.1**,在插件 peer `>=4.0.1-rc.1 <5` 窗内(rc.1 为 4.2.0,+1 patch)。

## 二、断代条目核对(官方仓 tag 直读)

- **v0.3.0-rc.2**(`docs/upgrade-guide/v0.3.0-rc.2/`):chat-tools / computer-use-skill / cua-default-enabled / cua-native-cleanup 四条——全部为 Chat 预设/CUA 面,与 subagent 路由插件消费面**零相关**(与 2026-12-17 断代扫描的既有判定一致,当时即全不命中)。
- **v0.3.0-rc.3 / rc.4**:官方仓**无对应 upgrade-guide 目录**——非断代修复版,无插件适配义务。

## 三、结论与处置

- **判定:零命中,无 P0**。插件 0.2.0 对 0.3.0-rc.4 宿主的 `engines.dsh` 承诺经符号级核实成立;rc.1→rc.4 为同线非断代演进,消费面全兼容。
- devDeps 维持 0.3.0-rc.1(与已装宿主一致,用户裁定;类型面不升不改)。
- 升线触发器:宿主 stable 0.3.0/0.4.x 发布时,按 watch-items 登记簿+MAINTENANCE 复核表再走适配流程。
