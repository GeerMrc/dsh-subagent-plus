# 官方 Session 面板 overlay 到达不展开:定性报告(第七轮,2026-12-18)

> 用户观察:全屏(dock 常驻)从主会话子智能体列表跳入子窗,面板默认展开(琥珀当前行/锚定位可见);非全屏(窄窗 overlay 模式)同样跳转,面板默认隐藏——观感不一致。用户裁定:先审官方源码定性(缺陷 vs 设计),全面扫描同类不一致后处置。**结论:官方成文设计语义,非缺陷;插件侧无正当缝隙;交付最小官方修复方案二则,不实施。**

## 一、现象与复现

- 全屏宽窗:面板 probe 报有空间 → dock 常驻(pinned 默认开)→ 任何会话(含新到达的子窗)面板可见;
- 窄窗:probe 报 0px → 面板只能以 overlay 呈现;跳转(`replaceMain`)不写面板状态 → 到达会话面板 `hidden`,仅用户点 toggle 后 `overlay`。

## 二、根因(官方双模设计语义,四类证据)

1. **状态模型**(`ui-session-panel/src/client/visibility.ts`):`pinned` 为唯一持久态(localStorage `dsh.sessionPanel.pinned`,默认 true= dock 偏好,`:7/:39`);`overlay` 为**会话 id 内存态、无持久化**(`:40`),写入口仅 `toggle`(`:106-115`,用户手势)与 `closeOverlay`;`setOverlay`(`:136-144`)私有,probe 摘除/获得空间时自动关(`:164-186`)。
2. **导航不触面板**:ui-workspace `replaceMain`(`navigation.ts:567-599`)只写私有 selection + `ctx.layout.selectPanel`(中央主面板,与会话面板无关);ui-subagent 的行点击 handler 只调 `openSession`(`ui-subagent/src/client/index.ts:82-90`)。旧会话 overlay 的关闭是 probe 摘除的隐式副作用,非显式调用。
3. **官方成文自证**:package README:「the panel docks by default」「switching back does not reopen it」「Narrow frames overlay rather than dock」「at most one Session's overlay is open」;设计笔记 `.agents/notes/implemented/feature/2026-11-05-session-panel.md:21`「never reappears on its own」;`slots.ts:214-218` overlay 定义=「opened from the toggle」。
4. **补偿行为**:面板隐藏时 toggle 的 island 以活动图标+计数摘要运行中工作(`SessionPanelToggle.tsx:48-57`)——官方对「隐藏但有事在跑」的闭环设计。

**定性**:到达即开 overlay 与「至多一个、用户开启、不自现」的成文规则正面冲突;两模差异是同一状态模型在两种 probe 结果下的涌现行为,官方文档与实现完全自洽,非缺陷。

## 三、缝隙狩猎(插件侧可实现性,结论=无正当缝隙)

| 缝隙 | 结论 | 证据 |
| --- | --- | --- |
| 可见性状态服务 | ✗ 不存在——包唯一 provide 是 `sessionPanelActivities`(`index.ts:78`);`SessionPanelState` 是 `apply` 内局部 const(`index.ts:73`) | visibility.ts:40/index.ts:73/78 |
| 公开导出面 | ✗ `./client` 仅 `apply`+`inject`+类型 | lib/types/client/index.d.ts:19-38 |
| `openOverlay`/reveal API | ✗ 全仓零命中 | repo grep |
| toggle 的 inject 闭包 | ✗ 仅官方 toggle 注册可达(ui-slots 框架只把 inject 面发给本注册的组件) | index.ts:100-104 |
| ui-workspace 导航事件/选中可观察 | ✗ 事件仅 `workspace/archive*`;selection store 私有 | ui-workspace/index.ts:83-114/navigation.ts:182-184 |
| `conversation.chat.aside` 位移 | ✗ single 槽位移=整面板消失(须重造面板),否决 | ui-chat/contract/slots.ts:456 |
| localStorage | ✗ `pinned` 只影响 dock 偏好且写到 false 反而隐藏;overlay 无持久化 | visibility.ts:7/:39-40 |
| **合成点击 toggle 按钮** | **✗ 已考虑并拒绝**——技术上 DOM `.click()` 可触发 `toggle(sessionId)` 开 overlay,但 (a) 有 dock 空间时会**破坏性翻转共享 pinned 偏好**(b) 绕过「用户开启/不自现」成文语义 (c) 属 DOM 合成用户手势,本仓 dont-do 纪律禁止(防手势伪造类实现) | visibility.ts:106-115;dont-do 合成手势教训 |

**只读可观察**(可用于诊断、不可开面板):会话列表 `retainedBy.mainView`(第一方读取先例 `ui-open-in-app/index.ts:81`)、DOM `data-session-panel` 属性。

## 四、同族不一致全扫(6 项,全部定性)

| # | 差异 | 定性 | 证据 |
| --- | --- | --- | --- |
| 1 | 初始可见性:宽窗 dock 常驻 vs 窄窗到达 hidden | 设计(双模) | visibility.ts:19-24/39;README:33 |
| 2 | island 摘要仅在隐藏时;开面板后让位于面板本体 | 设计 | SessionPanelToggle.tsx:48-57 |
| 3 | 焦点返还仅 docked 面板消失路径 | 设计 | SessionPanel.tsx:70-87 |
| 4 | 分区顺序全局一份持久化(不分会话、不分模) | 设计 | sections.ts:17 |
| 5 | 旧会话 overlay 隐式关闭(probe 摘除),面板内导航显式 dismissOverlay | 设计 | visibility.ts:164-186;ActivitySection.tsx:324-331 |
| 6 | 侧边栏 subagentchat 面板:面板组件会挂载但**无 toggle**(侧边栏省略主会话头)、嵌入视图永不 dock | **官方 gap**(一半已文档化) | ui-subagent/README:30;SessionPanel.module.css:40-44;ui-session-panel/README:165/171 |

**注记(防误读)**:island 摘要只覆盖活动分区;静态槽分区(含本插件名册)不上岛——窄窗子窗面板隐藏时,岛显示的是官方「子智能体」运行计数,非名册本身(R5-5 裁定:静态内容不产生 island 徽记)。

## 五、最小官方修复方案(供官方择一,不实施)

- **方案 A(服务暴露)**:ui-session-panel 将可见性经 `ctx.reflect.provide('sessionPanel', { openOverlay/reveal, closeOverlay, toggle, visibility })` 提供为服务(与 `sessionPanelActivities` 同型,`index.ts:78` 先例);调用方(或 ui-subagent 的 openHandler)在导航到达子会话且无 dock 空间时 `reveal(sessionId)`。侵入最小、语义显式,需官方定义「哪些导航触发」策略。
- **方案 B(面板包自观察)**:ui-session-panel 内部观察 `ctx.sessions.list` 的 `retainedBy.mainView`(第一方读取先例 `ui-open-in-app/index.ts:81`),主视图进入无 dock 空间的会话时调用内部 `setOverlay`。无需新 API,但「哪些会话该自动开」的策略固化在面板包内,与「不自现」成文语义的修订需同步。

## 六、处置与预防

- 本插件本轮**零代码修复**(计数样式一致性除外,另一裁定);本报告归档 + ruling R7 追记;若用户裁定需要,可向官方仓库提 issue 附本报告。
- 预防(沉淀入 dont-do):缝隙狩猎的方法论=「私有态 + 单一手势写入者 = 无正当缝隙」;技术上可达的合成手势路径必须按破坏面(共享持久偏好翻转)+语义绕行+手势伪造三轴评估后拒绝并记档。
