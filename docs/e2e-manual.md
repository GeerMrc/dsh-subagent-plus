# 隔离回归测试手册 / Isolated regression manual

在独立测试 profile（端口 8917）与专用临时工作区中端到端验证插件双半边，生产 profile 零接触。每次 DSH 上游升级后（配合 docs/upgrade.md §3 的升级检测三步流程，**升线轮次先过 `docs/upgrade/watch-items.md` 观察项登记簿——宿主域两案(forge 停更告警/窄窗跳入面板)的触发器命中即按条目回归清单核验**）或插件改动后执行。

## 1. 前置

- 已 `pnpm run pack:artifact` 产出 `dist-artifacts/dsh-subagent-plus-<ver>.tgz`
- 凭据复用：`~/.dsh/.credentials.yaml`（home 级，含 `SZ_API_KEY` / `ZAI_CODING_CN_API_KEY` 等 ref），测试 profile 的 `apiKeyEnv` 直接按名引用，无需复制 key

## 2. 建测试 profile（三文件）

`~/.dsh/profiles/pin-test/package.json`：

```json
{
  "name": "dsh-profile-pin-test",
  "private": true,
  "dependencies": {
    "dsh-subagent-plus": "file:<插件目录>/dist-artifacts/dsh-subagent-plus-<ver>.tgz"
  },
  "dsh": {
    "profile": {
      "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-subagent-plus"]
    }
  }
}
```

`pnpm-workspace.yaml`：`packages: ['.']` + `nodeLinker: hoisted` + `autoInstallPeers: false`。

`cordis.patch.yml` 关键条目（完整模板见 git 历史或按此裁剪）：
`llm-pi-ai`（providers：钉定目标 `sz/Qwen3.8-27B-FP8` + 主窗口用**不同** provider 如 `zai-coding-cn/glm-5.3`，差异可判别）；`agent-default-model` = 主窗口模型；`tool-subagent`（spawn/continuable，**不配 agentOptions**——验证插件指派替代手工耦合）；`dsh-subagent-plus`（钉定轮：provider/model 显式 sz）；`webserver`：`host: 127.0.0.1` + `port: 8917`（host 为必填项，易漏）。注：ADR 0005 后官方授权清单零引用，profile 不再需要 `subagent-model-selection-settings` 数据源行（宿主组合若仍要求该行存在，按原方式保留即可，插件不读它）。

建临时工作区（含 a.md/b.md 两个小文件）后 `pnpm install`。

## 3. 启动与执行

```sh
cd <DSH 仓库>
pnpm dsh --profile pin-test --patch apps/web/tests/pin-browse-picker.overlay.yml --no-open
# 输出 http://127.0.0.1:8917/?token=…
```

浏览器打开 token URL → 关闭"预览版说明" → "选择工作区" → 添加工作区（编辑路径直接输入临时工作区绝对路径）→ 发任务：

> 请用 subagent 工具并行派出 2 个子智能体：第一个总结 a.md 的要点，第二个总结 b.md 的要点。收齐两个结果后用一句话汇总。不要自己读文件，必须通过子智能体完成。

**注意**：sidebar 会显示共享 workspace.json 里生产工作区的会话列表——只读无害，但**必须切到专用工作区再发任务**。

## 4. 验证点

| # | 验证 | 方法 |
|---|---|---|
| ① | 子会话 `request/header` = 钉定路由（非主窗口模型） | 解压 `~/.dsh/sessions/<临时工作区slug>/<子id>/session.v4.jsonl.zstd`（zstd -dc + jq） |
| ② | 每个子会话恰 1 条双语言钉定提示 `[模型钉定 model pinned: …]` 消息 | 同上 grep `model pinned`（双语文案子串） |
| ③ | 主会话路由 = agent-default-model，不受影响 | 同上查主 session 目录 |
| ④ | 子窗口官方模型选择器显示子代理实际路由；触发位模型标签呈**琥珀色** `provider/model`；主/子会话的触发位与根菜单当前值行均带标准色 `provider/` 前缀（v0.1.0 起 `conversation.input.model.label` 槽接管；下拉选项行保持官方默认） | DOM 快照搜 `data-dsmp-child-route`/`data-dsmp-provider` / 截图留档 |
| ⑤ | 主窗口模型选择器正常 | 快照 |
| ⑤+ | **子智能体名册（v0.2.0，第六轮增强）**：进入子智能体窗口 →「≡」会话面板出现「子智能体（全部）」分区，列根会话全部子智能体，**行序=运行中优先→最新在前**（与官方分区同序）；标题计数为官方槽分区惯用的 12px 等宽样式（三级色，行末；悬停标题行时按官方座位语义被拖拽手柄暂隐）；点击任一行直达该子窗口且面板收起；**当前窗口行琥珀高亮+✔，面板展开时自动锚定视口自上而下约 1/3 处**（其上可见更新、其下可见更早子智能体），此后手动滚动不被拉回；**列表不折叠**（长列表全量渲染）；主会话面板只有官方「子智能体」分区（无双分区）；**子窗口左上角标题悬停/点击不再弹出切换器**（旧版目录树弹层已位移隐退）；**负检：根窗口标题恰一份（无双份）**；根/侧窗不受扰；**窄窗（overlay 模式）到达子窗：面板默认隐藏属官方设计语义（报告 `docs/takeover/2026-12-17-r2/official-session-panel-overlay.md`），点 toggle 开面板后名册/琥珀/锚定一切如常——验收预期，非缺陷** | 截图留档 + DOM 搜 `data-dsmp-roster-row`/`data-dsmp-roster-count`/`data-dsmp-crumb`；锚定位置随截图核（当前行约在面板视口 1/3）；计数样式 12px 等宽随截图核；侧会话（其祖先链含子会话）祖先 crumb 标题仍在 |
| ⑥ | 空配置轮：插件 provider/model/清单全部留空后重启派 1 子 Agent（「不指派、继承主会话模型」对照组） | 改 patch 后重启 |
| ⑥+ | **详情卡验收三查（v0.2.0 第八轮，硬门——每个触卡轮次必须渲染面闭环并记录关闭，源码树推断不算验收）**：插件页 → dsh-subagent-plus 详情 | ①结构查：「它做什么」5 条一行一条、「设置与使用」「关闭与兼容」、尾行 repo 链接齐备；②指纹查：无「功能矩阵/从零安装/配置速览/接管语义」等 README 独有标题；③高度查（SKILL M10/§32 本义）：DevTools `scrollHeight ≤ clientHeight`（zh+en+一个缩放档）——机械代理由 `tests/plugin-page-card.spec.ts` 渲染行 ≤13 锁定；同查英文页（界面切 en）同行数同结构 |
| ⑦ | **布局双语验收（v0.2.0 第十轮，硬门——每个改设置卡布局/文案的轮次必须 zh+en 双渲染面闭环并记录关闭；历轮 zh-only 验收是 R10 缺陷的直接成因）**：设置 → 子 Agent 增强，zh 与 en（界面切 en）各走一遍：①Team 区头部四钮（恢复默认/导出调研/导入评估/评分来源）**任一按钮内文字不得折行**（按钮高 26px 单行）；②溢出时行动组**整组**落到右对齐第二行（不得散架/不得侵入说明段）；③zh 回归查：四钮仍单行右对齐（zh 稳态 ~415px + flash 瞬态 ~431px 对 ~536px 内容列有余量）；④钉定策略态路由头同查（en「Pinned route」+待保存徽章+双选择器）；⑤flash 瞬态顺手核（导入后 2s「已导入 {n} 行」不触发 zh 换行）；⑥**悬停全文查（第十一轮）**：策略/路由下拉被 cap 截断时 title 悬停显全文、展开列表永远全文；en 策略下拉不再被长选项撑宽（与 zh 同一 240px 足迹 ceiling）；验收在设置模态宽度（824px 模态）下进行——机械代理由 `tests/client/settings-layout.spec.ts` 锁定行 wrap/按钮 nowrap/组不散架/足迹 ceiling 四决策 | zh+en 双截图留档 + DevTools 核按钮高 26px 单行；关闭记录进当轮 ruling 追记 |

负路径（冒烟）：钉定路由（或候选）指向未注册路由 → failOpen warn + 子请求保持原路由。`routeRegistered` 负分支已有 fake `llm` 单测覆盖（`tests/load.spec.ts` 的 pinned notice vs registration 组），手工仅作冒烟。

## 5. 清理（测完即清）

1. `lsof -ti tcp:8917 | xargs kill`
2. `rm -rf ~/.dsh/profiles/pin-test`
3. `rm -rf ~/.dsh/sessions/<临时工作区slug>`（slug = 工作区路径的 `--` 转义格式）
4. `rm -rf <临时工作区目录>`
5. `~/.dsh/storages/workspace.json`：删 `tables.workspaces.<测试uuid>` 键 **并** 从 `global.workspaceIds` 同步移除（先备份）
6. 关闭浏览器测试标签；`~/.dsh/logs`、`cache` 增量按时间戳可辨，可留

## 6. 共享面说明

跨 profile 共享且被本测试触碰的只有：`sessions/`（按工作区 slug 隔离，专用工作区即天然隔离）、`storages/workspace.json`（第 5.5 步清理）、`logs/`、`cache/`。生产 `profiles/desktop` 目录与依赖零接触。

## 7. v0.1.6 设置页纯 UI 闭环（三 Flow）

前置：profile 的 `cordis.patch.yml` **不放** `dsh-subagent-plus` 配置条目（安装即默认接管，全部配置走设置页）。

| Flow | UI 操作 | 通过标准（会话日志取证） |
|---|---|---|
| A 轮询 | 设置 → 子Agent增强 → 策略=轮询 → 保存 → 新会话派 2 子 Agent | 两子会话 `request/header` 分别 = 清单第 1/第 2 条；各 1 条双语文案 `[模型指派 model assigned: …（策略：轮询｜strategy: round-robin）— dsh-subagent-plus]`；主会话不受影响 |
| B 兜底降级 | 前置：把死路由 provider 先写进 profile patch 的 `llm` providers（目录刷新后才出现在设置页添加下拉）→ 设置页 → 策略=优先级 → 清单添加两条指向 `http://127.0.0.1:9/v1` 的 provider → 兜底=某真实路由 → 保存 → 派 1 子 Agent（主 Agent 可能自动重试委派） | 死路由子会话 `end:error`（冷却记账）；最终子会话落兜底路由 + `[模型兜底 model fallback: …]`（双语文案）+ completed |
| C 空配置不指派 | 设置页 → 钉定路由清空 + 清单清空 + 兜底关闭 → 保存 → 新会话派 1 子 Agent（ADR 0005：页内无开关，空配置=不指派） | 子会话 `request/header` = 主窗口模型（继承）、无任何插件 notice；官方页保持隐藏（编辑面接管不变） |

清理同第 5 节（workspace.json 按 `tables.workspaces.<uuid>.path` 字段定位删除并同步 `global.workspaceIds`）。


## 8. 0.0.x 接管面（takeover）Flow E

前置同第 2 节（profile 的 `cordis.patch.yml` **不放** `dsh-subagent-plus` 配置条目，也不放 `subagent` 覆盖——安装即默认接管，运行限制全部走设置页写入）。

### 8.1 浏览器 UI 全流程（用户实测门）

| # | 操作 | 通过标准 |
|---|---|---|
| E1 | 打开 `插件` 页 | 「已安装插件」出现 dsh-subagent-plus 且开关为开；「内置插件配置」**没有**「子智能体」卡（仅剩 Agent 循环/终端等） |
| E2 | 设置 → 子 Agent 增强 | **页头无开关**（ADR 0005：唯一关闭入口=插件页）；**无独立横幅、无独立运行限制卡**——运行限制是候选模型清单**同一张卡**的顶部子区（深度/并行两个数字输入；接管声明在其 ⓘ 悬停中）；**没有**「官方授权清单」区、没有官方清单状态行；高级折叠首项是 respectExplicit（pinned 下置灰）；行标题与 ⓘ 图标同组不换行；cooldown 输入 88px 居中、上限 86400000（超限阻塞保存）；底部只有**一个**保存按钮 |
| E3 | 运行限制改为 深度=3 / 并行=2 → 保存 | 保存按钮变已保存；`~/.dsh/profiles/pin-test/cordis.patch.yml` 出现 `subagent` 行 `maxDepth: 3`、`maxActiveSubagents: 2`（用户层覆写，官方命名空间同键落盘） |
| E4 | `插件` 页把 dsh-subagent-plus 开关关闭（**唯一关闭入口**，ADR 0005） | 本设置分区消失（hmr 即时；源码宿主需重启）；官方「子智能体」页回归 |
| E5 | 重启宿主（源码宿主必须）→ `插件` 页 | 「内置插件配置」**回归**「子智能体」卡，最大递归深度=3 带「已覆盖」徽章、并行=2（值保留）；无 dsh-subagent-plus 分区 |
| E6 | `插件` 页把 dsh-subagent-plus 开关打开 | 插件页/设置页回到 E1-E2 状态（官方页再次隐藏） |

断言纪律（dont-do 沉淀）：源码启动的宿主对 bundle 开关**不热重组**，E4/E5 必须按「重启后回归」设计；官方条目文案是单数 "Subagent"；web-app 专属行（ui-settings-subagent / subagent-model-selection-settings）在 headless 组合需 `--patch` overlay 补插。

### 8.2 无浏览器降级流程（组合层断言，v0.0.3 开发期已执行留证）

浏览器不可用时的等价组合层验证（证据存 `dist-artifacts/` 下的 e2e 目录）：

1. 按 §2 建隔离 profile → 启动 → `curl -c cookies -L "?token=…"` 取回 `index.html`
2. **E1'**：模块表 `href="plugins/??…"` 中含 `dsh-subagent-plus/client.js` 且**不含** `@deepseek-ai/dsh-client-ui-settings-subagent/client.js`（官方页隐藏）
3. **E3'**：停宿主 → 从 profile `package.json` 的 `dsh.profile.bundles` 移除 `dsh-subagent-plus`（即 `setBundleEnabled(false)` 的落盘动作）→ 重启 → 再取页面：模块表反转（含 ui-settings-subagent、不含 dsh-subagent-plus）
4. UI 写入路径（E2/E3 的保存行为）由单测覆盖（`tests/client/unified-save.spec.ts` 真控制器集成用例），不在本降级流程内重复

### 8.3 已知边界（本轮显式声明）

- 行级禁用 `dsh-subagent-plus` entry（插件详情页行开关）不移除 bundle 层：官方页保持隐藏而插件停用——逃生门为用户层 patch 追加 `- id: ui-settings-subagent / disabled: false` 或重开 bundle。
- 宿主致命恢复（sanitizeProfile）会重置 bundles 列表：插件随之停用、官方页回归，需在插件页重开。


## 9. v0.0.4 默认映射与 respectExplicit Flow D（ADR 0014＋0015）

前置同 §7（设置页配置，profile patch 不放插件条目）；候选清单至少两条**带推理档位**的路由（如 `strata/Qwen3.8-Flash-Next-NVFP4`〔qwen 词表〕＋ `hh/Qwen3.8-27B-FP8`），策略=轮询（spread）。

| # | 操作 | 通过标准 |
|---|---|---|
| D1 | 重启后打开设置页（**无任何操作**） | Team 区直接显示 12 行派生映射，按**能力**指派：评阅族（review/audit/verif/plan）= 评分最高候选＋其**最高档**；执行族 6 行 = 居中候选＋**中档**；test/qa = 评分最低候选＋最低档（并列时按清单顺序）；行内模型下拉**无重复项**；行尾无 ×、悬停**序号**出删除弹层（不越界）；候选清单行为**单行**；显示"默认映射已启用（按能力）"提示；标题行右侧有常驻**恢复默认**按钮；无任何未保存脏态 |
| D2 | 编辑任一派生行（如把 review 行档位改一档） | 全表物化为可编辑自定义行＋"自定义映射（不再自适应）"提示；页脚出现待保存脏态（与候选清单编辑同一条保存路） |
| D3 | defaults 态下候选清单增/删/重排（不点保存） | Team 派生行**即时全表重评**（本地视图重算）；删掉某候选后其承担的家族落到新评出的对应候选 |
| D4 | 点「恢复默认」（**无确认一步到位**）→ 保存 | 行清空＋回到派生态（按当前候选重新能力评分）；`cordis.patch.yml` 落 `nameMapDefaults: true` + 空 `nameMap`；恢复默认按钮**仍在**（常驻） |
| D5 | 高级 → respectExplicit=开 → 保存 → 主 Agent 用 `subagent` 工具**显式指定**某模型（≠主会话当前模型）派 1 子 | 子会话 `request/header` = **显式指定的模型**（插件不覆盖）；关键词命中的队友名也不覆盖（ADR 0013 d4 判别点）；respectExplicit=关时同操作被派生/策略接管（对照组） |
| D6 | 关键词队友实测 | 派出名字带 reviewer/dev/tester 的三个子智能体 → 三子会话分别走 最高/中/最低 物化档位（`request/header` 的 reasoningEffort 取证） |
| D7 | **基准判别（ADR 0016 核心用例）：候选含 `Qwen3.8-27B-FP8` 与 `deepseek-v4.1-flash`（或同厂 27B 与新一代 flash） | 审阅族指 **deepseek-v4.1-flash**——内置基准快照排序，而非清单位置或参数量字面（用户反例成为判别用例；名称猜能力已证伪废弃） |
| D8 | **导入导出闭环（ADR 0016 d3，Z10/Z11）**：点「导出调研任务」→剪贴板得 JSON 包（candidates＝完整目录逐条含多供应商路由；单一英文 prompt 含恰好 N/自包含/禁同上/禁引用标记/自检条款，多路接入标注 (via A / B; current candidate)）→交任意强模型→回传粘贴（**含 ```json 围栏包裹的原样复制**，导入自动剥离）→应用（面板收起，粘贴框清空不留残影） | 重复行**自动合并**（反馈明示已合并）；全空维度/越界分行被拒并逐条指出；每行命中徽章（当前候选/知识库/未命中）；给某候选 90 分→立即成为审阅族目标；**手编 {"provider":"X","model":"Y"} 限定行**→列表显示 X · Y、仅影响该路由（给备份路由低分→派生表分道）；拼错 provider→"未命中任何接入路由"提示；重导入→限定行保留；导入行可删；标题行第 4 钮「评分来源」呈**激活态**（底色/边框/文字差异）且面板**自动展开**（与导入面板互斥、无重复标题）：行栅格列表（序号/模型/分数/匹配徽标/×），同批导入共享日期仅底部单显「评估日期：…」；**「一键清除」**（悬停完整语义）一键清空→Team 重派回导入前分配（截图留证）→面板保持可关（按钮仍在）→手动关闭回三钮＋空态提示行；再次导入可还原；保存→重启→分配与导入分数一致（重派生链）；Team 徽标亮起"待保存" |
| D9 | 分区"待保存"徽标 | 改任一 Team 相关配置（恢复默认/编辑行/导入评估）→Team 标题旁徽标即现；保存后消失；仅改候选清单（Team 无自定义行）时 Team 徽标**不**亮（派生预览非存储变更） |
| D10 | 子窗口模型显示 | 子 Agent 官方模型选择器显示实际路由与档位（徽章 v0.1.0 起退役） |
| D18 | **子窗口面板名册与切换器隐退（v0.2.0 第六轮；编号自原 D15 让位——G 轮判别③占用 D15 且被基准知识库决策档引用）**：派 ≥3 个子智能体（其一命名含 test/qa）→等其中两个完成、一个运行中→进任一子窗口开「≡」面板；再回主窗口看标题 | 名册行序：运行中行最上、已完成按最新在前；当前行琥珀+✔ 并锚定约 1/3 视口；**标题计数 12px 等宽三级色（非裸大数字），悬停标题行时被拖拽手柄暂隐（官方座位语义）**；无折叠条（长列表全渲染）；行点击直达；子窗口左上角标题保留官方形态且悬停无弹层；**窄窗到达子窗面板默认隐藏+岛摘要运行中活动（官方设计，报告在档）；点 toggle 后名册/锚定如常**；主窗口标题恰一份、面板不变；停用插件→名册/琥珀/锚定/位移全部消失，官方切换器与官方面板原样回归 |
| D11 | **F 轮判别①（别名＋多样性）：候选含官方裸 id**——`Qwen3.8-Flash-Next-NVFP4`＋`Qwen3.8-27B-FP8`＋官方路由 `deepseek-flash` 三条 →保存→重启 | 审阅族 4 行翻到 **deepseek-official · deepseek-flash（max 档）**（官方别名表命中 V4.1-Flash 族）；三模型各占至少一族（多样性生效）；无"未收录"徽章 |
| D12 | **F 轮判别②（可见性契约）**：候选换成 1 条已收录（如 Qwen3.8-27B-FP8）＋1 条私有名（如 `my-ft-v2`）→保存→重启→看设置页与日志 | `my-ft-v2` 行出现**"未收录"徽章**（悬停三态说明）；defaultsHint 下出现"N 个候选未收录，暂不参与槽位分配"汇总行；日志出现一次性 warn（含该 id）；给 `my-ft-v2` 导一条 override →徽章消失、参与分配（翻盘路径）；换两条全私有名→12 行照常分配且**无**告警（回退契约） |
| D13 | **G 轮判别①（场景 B 确定性）**：候选 [Qwen3.8-Flash-Next-NVFP4 / Qwen3.8-27B-FP8 / DeepSeek-V4-Pro] →保存→重启→打开设置页 | 三模型各占至少一族且确定性：S 族（review/audit/verif/plan）＝**Flash-Next（首列，噪声带清单序）**＋xhigh；B 族 6 行＝27B＋中档；test/qa＝V4-Pro；无模型 0 行 |
| D14 | **G 轮判别②（三层接管链）**：使 S 族行模型供应商连续失败（如错 key）→观察下一步边界与转录→再使全部候选失败 | 第一步：转录出现"按角色接管"通知、该族子智能体改由**其余健康候选**（非兜底）服务；全部候选失败后转录出现"按角色兜底"、落到兜底模型；设置页出现"N 个候选不占模板行"提示行 |
| D15 | **G 轮判别③（双入口等权）**：候选含同一模型两个供应商入口（如 27B@SZ＋27B@HH）→保存→重启 | 该模型族内行**交替两供应商**（4 行族 2+2、6 行族 3+3），各行档位按各自入口物化；使一入口故障→其行由另一入口接管（同模兄弟第一优先） |
| D16 | **H 轮判别（2 候选覆盖＋先序＋可见性）**：候选 [1.HH·Qwen3.8-27B-FP8, 2.ST·Qwen3.8-Flash-Next-NVFP4] →保存→重启；再换序 [1.ST, 2.HH] 重复 | **两种排序都两模型各占至少一族**（27B 首列时 review/test=27B、B 族=Flash-Next）；换 [1.HH·27B, 2.DeepSeek-V4-Pro] 时 Team 标题 ⓘ 内含"评分接近…调序即可切换"（正文无此行，见 D17 ①）；同一会话派关键词子（如 reviewer）与无关键词子——前者走 Team 行（带档位）、后者走轮询（无行档位） |
| D17 | **I 轮判别（交互一致性）**：① 悬停 Team 标题 ⓘ；② 悬停候选清单行首序号 1./2.；③ 对照 Team 行删除弹层 | ① ⓘ 文本＝基础说明＋（全缺锚时）"排序暂基于 webdev/agentic…"＋（带内分差时）"评分接近…调序即可切换"，正文**无**这两行；② 序号处出 上移/下移/删除 弹层（首行无上移、末行无下移、单行仅删除）；③ 两处弹层样式/锚位观感一致；名称列纯文本、title 含完整 provider/model |
## 10. 版本回退/降级安装注意

从更高版本（如 0.2.5）降到低版本（如 v0.0.1）时，pnpm 视为版本回退——删 `node_modules/dsh-subagent-plus` 后 `pnpm install --force`（必要时先 `pnpm store prune`），并用 grep 安装产物内容确认版本（不要只看 MD5 对比本地 lib）。
