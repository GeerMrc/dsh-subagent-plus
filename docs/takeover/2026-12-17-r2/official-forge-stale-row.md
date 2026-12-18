# 官方 forge 面板停更告警根因报告(第五轮「3.」,2026-12-17)

> 用户报告:子智能体窗口右上角「≡」会话面板出现琥珀警告「状态已停止更新 / Git 与变更请求信息可能已过时(重试)」;同一工作区的主会话面板无此告警。用户裁定:**本轮只交付根因分析与处理方案,修复另轮**。

## 一、现象

- 位置:子智能体窗口的会话面板「环境」分区末行(该工作区非 git 仓库,故 forge 的分支/本地变更两行为官方设计内不渲染——告警行是该分区唯一的 forge 行)。
- 文案逐字对应官方实验包 `@deepseek-ai/dsh-experimental-client-ui-forge` 词典:`connection.title`=「状态已停止更新」、`connection.detail`=「Git 与变更请求信息可能已过时」、`retry`=「重试」(`client-ui-forge/src/client/locales.ts:105-107`)。
- 「重试」点击后告警复现(对该根因无效)。
- 主会话面板正常,无告警。

## 二、根因(证据链,file:line 锚定官方 0.3.0-rc.1 源)

**告警组件**:`ConnectionRow`(`EnvironmentRows.tsx:172-187`),纯由该会话的 forgePanel RPC 数据流(`remote.forgePanel.follow(sessionId)`)结束/失败点亮——`usePanel(snapshot => snapshot.disconnected)` 为真即渲染,**无任何看门狗/心跳**,只有流级翻位(`source.ts:137-149`:流循环退出或抛错后发布 `disconnected: true`)。页面隐藏 30s 优雅暂停与传输层 reset 重连均被显式豁免,不算断流。

**为何只在子会话出现——官方 prepared→live 提升不对称**:

1. 根会话:打开历史连接时客户端带 `activate: true`(`transport.ts:213-218`),宿主将 prepared(磁盘)会话**提升为 live(内存)**(`api/session-controller/src/web/controller.ts:62-71` → `promote()`,`index.ts:185-196`)——此后 forge 面板流的 `session` 参数能在宿主内存 SessionStore 解析到,流持续。
2. 子会话:提升条件**显式排除 subagent origin**——`web/controller.ts:62-63` 硬编码 `observation.header.origin !== 'subagent'`。子窗口历史连接是磁盘支撑的(`session-query` 观察面),所以子窗能正常聊天、回看,但这**不代表宿主内存里有该子会话的活对象**。
3. 流参数解析只查宿主内存:`lookups.register('session', { resolve: sessionId => this.get(sessionId) })`(`session-store/src/index.ts:629-636`,`get` 为纯 map 读,`retire` 即删)——解析不到直接抛 `gateway/lookup-not-found`(`gateway/src/index.ts:1076-1095`)。
4. 子会话何时不在宿主内存:子代理结束后被宿主回收(`subagent/src/manager.ts:1241-1320` finishDisposal),或宿主重启后仅父会话被续活。此时打开子窗口面板 → `followOpened` 客户端门(历史开=磁盘可读)通过 → `remote.forgePanel.follow` 宿主 lookup 失败 → 流结束 → `disconnected: true` → 琥珀行点亮。
5. 官方 git 史:该特性 2026-11-10 落地(`f3b41679cd`);`origin !== 'subagent'` 条件仅一次触碰(`2f2caf88b3`,2026-10-25)且**截至 0.3.0-rc.1 无针对子会话的后续修复**——官方域存量缺口。

**与插件无关**:`dsh-subagent-plus` 客户半区不注册任何 forge/环境行,不触 `remote.forgePanel`;主/子会话行为差异完整由上述官方链路解释。

## 三、日志实证(B0,用户上传的 session 导出)

- 子会话 `833863fc`(「搜索长沙未来一周天气」):`origin:"subagent"`、`parentSession` 指向主会话、`delegationDepth:1`;`turn/end reason:"completed"` 于 **21:16:41**——干净完成,宿主随后回收。
- 截图摄于 22:10+(面板行相对时间「53分钟前」自洽)——**完成后 53+ 分钟回看子窗口**,正是「子会话不在宿主内存」的场景。
- 双日志 `plugin:forge-session/binding`/worktree 等 forge 记录**零命中**——告警与变更请求数据无关,纯流级;工作区(~/Desktop/DSH-Test/temp01)**非 git 仓库**,分支/本地变更行按官方设计不渲染,告警行成为环境分区唯一 forge 行,与截图吻合。

## 四、可证伪边界(供真机复验)

- **正在运行的子会话不会出现该告警**(运行中子代理的 Session 由其 agent 持有,在宿主内存里,流可解析)——派一个长任务子代理,运行中打开其面板应无告警;结束后重开面板告警应复现。
- 一锤定音证据(可选):告警出现时的 web console 应含 `forge-panel: Session <id> is not open`(`mount.ts:170` 客户端门)或 RemoteError 码 `gateway/lookup-not-found`(宿主 lookup)。如有留存请回传,闭环存档。

## 五、处理方案(修复另轮,按侵入度排序)

- **方案 A(推荐,最小侵入)**:`followOpened` 对 `origin === 'subagent'` 会话提前短路,子窗口不渲染 forge 行——子会话的 git 状态本就与父会话同源同工作区,forge 面板流对子窗口的信息价值近零。两个粒度:
  - **A1**:全部 subagent origin 一律不渲染(简单,规则可预测;代价:运行中子会话的可用流也被隐藏——鉴于该流从未在子窗口正常工作过,非功能损失);
  - **A2**:仅当流以 `gateway/lookup-not-found` 结束时不再点亮 `disconnected`(保留运行中子会话的流功能;代价:`source.ts` 需区分错误码,实现面稍大)。
- **方案 B(不推荐)**:宿主 session lookup 对 prepared 子会话经父域回退解析——让子窗口的 forge 面板流真正工作。影响面大(lookup 语义全局,牵连所有以 session 为参数的 RPC),且收益仅是子窗口显示与父重复的 git 状态。
- **插件侧接管:不可行**——`ConnectionRow` 及其数据流为官方实验包内部件,无公开覆盖槽;`conversation.session.panel.environment.row` 为 list 槽但同 id/priority 注册会抛、异 priority 会遮蔽官方行,接管即破坏官方表面,拒绝。
- **用户侧缓解(修复落地前的操作语义)**:该告警对非 git 工作区与已完成子会话均为**误报性残留**,可安全无视;「重试」不必点。

## 六、预防(沉淀)

- 「先核隐藏规则与数据键,再定性断代」——本例告警看似数据问题,实为流生命周期问题(见 docs/dont-do.md v0.2.0 节)。
- 官方域缺口与插件缺陷的**责任边界**须以源码证据链定性(本报告 file:line 全锚定),禁止以"出现在我们插件安装期内"推定插件责任。
