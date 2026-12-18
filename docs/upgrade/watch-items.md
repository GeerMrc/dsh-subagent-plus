# 宿主域观察项登记簿（债务跟踪，现阶段暂不处理）

> 登记「根因已定性、修复动作在 DSH 官方域」的问题：插件侧经取证裁定无正当缝隙或不应接管，等待官方迭代修复或官方表面变更后转入适配。每个宿主升线轮次必须过一遍本表（MAINTENANCE 复核表前置步）；官方修复落地后，把对应条目迁出至 CHANGELOG 对应版本的「已消解」记录并核验本插件无回归。
>
> 状态：`open`（在档观察）/ `upstream-fixed`（官方已修，待升线核验后消解）/ `dismissed`（官方裁定为设计不修或我们复核后撤销）。

## W-01 · 子会话面板 forge 停更告警（登记 2026-12-18，R5 轮取证，状态 open）

- **现象**：子智能体窗口「≡」面板出现琥珀告警「状态已停止更新 / Git 与变更请求信息可能已过时(重试)」，「重试」点击无效；主会话面板无此告警。非 git 工作区下该行是环境分区唯一 forge 行，具双重误导性。
- **根因**：官方实验包 `client-ui-forge` 的 `ConnectionRow` 由 per-session `remote.forgePanel.follow` RPC 流结束/失败点亮（无看门狗）；官方显式跳过 subagent origin 的 prepared→live 提升（`api/session-controller/src/web/controller.ts:62-63` 硬条件 `origin !== 'subagent'`），流参数仅从宿主内存 SessionStore 解析（`session-store/src/index.ts:629-636`）——已结束回收/重启后未续活的子会话解析不到 → `gateway/lookup-not-found` → 断流点亮。可证伪边界：**正在运行的子会话不触发**。
- **插件侧处置裁定**：不可行、不接管——ConnectionRow 及其数据流为实验包内部件，无公开覆盖槽（同 id/priority 注册会抛、异 priority 遮官方行）。
- **官方修复方案（已备好，报告全文 `docs/takeover/2026-12-17-r2/official-forge-stale-row.md`）**：A1=`followOpened` 对 subagent origin 提前短路 forge 行（推荐，最小侵入）；A2=仅 lookup 失败不点亮断流行（保留运行中子会话的流）；B=宿主 lookup 对 prepared 子会话经父域回退（影响面大，不推荐）。
- **升线触发器**：宿主 `client-ui-forge` / `api/session-controller` 任一相关文件变更；升级指南出现 forge/panel 流/子会话相关条目。命中后：核 `followOpened` 与 `web/controller.ts` 提升门控是否改动，官方若修复→真机回归（运行中子会话面板应可用、完成子会话不应再点亮告警）→ 条目转 `upstream-fixed` 并在 CHANGELOG 记消解。
- **用户侧缓解（修复落地前）**：该告警对已完成子会话/非 git 工作区为无害残留，可安全无视，「重试」不必点。

## W-02 · 窄窗跳入子窗面板不自动展开（登记 2026-12-18，R7 轮取证，状态 open）

- **现象**：全屏（dock 常驻）从主会话子智能体列表跳入子窗，面板可见（名册琥珀当前行/锚定位正常）；非全屏（overlay 模式）同样跳转，面板默认隐藏——两模观感不一致。
- **根因**：官方成文双模设计——dock=单一持久偏好宽窗常显；overlay=每会话、内存态、仅用户手势开启、至多一个、离开/得空间自动关（`visibility.ts:19-40/106-144`；官方 README 明文「the panel docks by default」「switching back does not reopen it」；设计笔记「never reappears on its own」）；导航动作（`replaceMain`）不写面板状态。补偿行为：面板隐藏时 toggle 上的 island 摘要运行中活动。
- **插件侧处置裁定**：无正当缝隙——overlay 态私有、`toggle` 仅挂官方注册闭包、`openOverlay` 全仓不存在、ui-workspace 无导航事件/选中可观察对象；唯一技术歪路（合成点击官方 toggle）经三轴评估拒绝并记档（破坏共享 dock 偏好/绕过成文语义/伪造手势）。
- **官方修复方案（已备好，报告全文 `docs/takeover/2026-12-17-r2/official-session-panel-overlay.md`）**：A=ui-session-panel 暴露 `sessionPanel` 服务（`openOverlay/reveal`，与 `sessionPanelActivities` 同型）；B=面板包自观察会话列表 `retainedBy.mainView`（第一方先例 `ui-open-in-app/index.ts:81`）在主视图进入无 dock 空间会话时开启。伴生官方 gap 一并登记：侧边栏 subagentchat 面板无 toggle（`ui-subagent/README.md:30`，官方域）。
- **升线触发器**：宿主 `ui-session-panel`（visibility/island）、`ui-workspace`（navigation/事件）变更；升级指南出现 session-panel 相关条目。命中后：重跑缝隙狩猎（新服务/新事件即缝隙），官方若提供开启通道→评估接管实现（届时另行裁定与 SPEC）→真机回归后转 `upstream-fixed`。
- **连带注意**：若官方实现「跳入即开」改变了「至多一个 overlay/不自现」语义，本插件 R6 锚定（挂载期锚定一次）不受影响——面板重挂载时锚定自然重触发，无需适配；但仍需回归验证。

## 消解记录

（官方修复落地并回归通过后，在此记条目：版本、commit、验证人、回归结论。）

## W-03 · 发版预检缺 --tarball 占位扫描模式（登记 2026-12-18，R9 文档治理 F-07(3)，状态 RESOLVED 2026-12-19）

- **现象**：SKILL 模板 `release.yml` 在打包后跑 `node scripts/release-preflight.mjs --tarball <path>` 对**包内产物**做 `<...>` 占位符扫描（模板 :97）；本插件 `scripts/release-preflight.mjs` 仅读 argv[2] 作 tag 名（:58-60），无 `--tarball` 模式。
- **裁定**：暂不实现（需脚本扩展；现网防护=本地 preflight + CI P7 白名单断言，发布路径上占位符只能由回归引入——发布前 §5 人工门兜底）。价值低、非阻塞。
- **消解触发器**：~~任一发布日前扩展……~~ **已消解（R13·T1，2026-12-19，commit 02df5ff）**：`scripts/release-preflight.mjs` 增技能模板完整 `--tarball` 面（locale/meta.detail/治理泄露/exports/白名单/占位扫描/manifest 文案；流式 `tar -xOzf` 无临时目录写入），release.yml 于 GitHub Release 创建前接线，P7 步留作 CI 冗余；新纯导出 7 断言红 6/6 于旧脚本；首跑 13 处尖括号逐条定性为本仓文档教学占位入 caller-whitelist 并钉 spec。
