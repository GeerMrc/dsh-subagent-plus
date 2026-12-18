# dsh-subagent-plus（子Agent增强）

> 语言权威声明：本文件为中文正本；[README.en.md](README.en.md) 是英文镜像，两者不一致时以中文为准。
>
> **本文是开发者文档**（构建/测试/ADR 引用）。终端用户请看插件页详情（[docs/plugin-page.zh.md](docs/plugin-page.zh.md)）。

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）提供**子智能体模型路由策略引擎**的独立 cordis 插件：把所有委派产生的子 Agent 按可配置策略指派到 LLM 路由，并附设置页面与转录路由通知。不修改任何产品代码，随上游升级免疫。

## 功能矩阵

| 能力 | 说明 |
|---|---|
| 钉定 | 所有子 Agent 固定一条路由（默认；修复官方"授权清单不传参即继承主模型"的缺口） |
| 轮询 | 每个子 Agent 按清单顺序轮流领路由（a→b→c→a…），领到后整个生命周期保持 |
| 随机 | 每个子 Agent 随机领一条并保持 |
| 优先级 | 默认第一条健康路由；故障冷却时按序降级，冷却期满自动恢复 |
| 兜底模型 | 候选清单全部不可用或为空、以及钉定路由故障时的最后路由（可关闭；清单空+兜底=单固定模型入口） |
| 推理强度 | 按所选模型自动加载其支持的思考档位（qwen 系 Off/Low/Medium/Xhigh、zai 系 Low/High/Max、无档位模型不显示） |
| 健康降级 | 瞬态失败（限流/5xx/超时/断网）随官方重试换到下一健康路由（记账先于官方重试器，第一次失败即入冷却）；凭据/配额类失败冷却整个 provider，只影响后续指派 |
| Team（角色关键词 → 路由） | 映射表（≤32 行，目标只能取自候选清单）：队友名包含关键词即命中（子串匹配，最长优先）；路由经 `agent.model.select()` 在创建期选定；健康降级步边界生效（v0.0.4 引入，现行为随 v0.2.0 形态演进——ADR 0006＋0007＋0008＋0010＋0012＋0013） |
| 默认映射（安装即生效） | 启用轮询/随机/优先级策略且候选非空时即有 12 行跨领域角色映射（ADR 0014→0016；钉定策略下休眠并有激活路径提示）：按候选模型**三维度基准评分**指派（overall/coding/webdev/agentic，角色族各持权重：质量把关族 coding 主导、执行构建族 webdev 倾斜）——评分锚定**内置基准快照**（LMArena CC-BY-4.0＋Aider Apache-2.0 等，快照日期页内可见）；三族独立排序（同模型可现于多族）；候选增删改全表重评；**未收录模型＝三槽最后备选**（绝不因 argmin 被推去接测试）；编辑任一行即物化为自定义（copy-on-write），「恢复默认」常驻单按钮 |
| 子窗口识别 | 模型标签经 `conversation.input.model.label` 槽接管：全会话带 `provider/model` 前缀（下拉选项行除外，分组标题已示供应商），子会话触发位呈琥珀色（v0.2.0 起）；v0.2.0 起会话面板名册的当前行同 token 琥珀高亮，子窗口左上角旧版切换器弹层已隐退（职能并入名册） |
| 子智能体名册 | 子智能体窗口的「≡」会话面板补全「子智能体（全部）」分区（v0.2.0 起 `conversation.session.panel.section` 多贡献者槽）：列根会话全部后代（官方面板仅列当前会话自身后代，无后代子窗口的分区为空被官方隐藏），行序镜像官方活动分区（运行中优先→最新在前→平手保先序），标题计数为官方槽分区惯用 12px 等宽样式（悬停标题行时按官方座位语义暂隐）；行点击直达目标子窗口；**当前行琥珀高亮+✔，面板展开时自动锚定视口约 1/3 处**（锚定与折叠互斥，列表不折叠、全量渲染）；主会话面板不变（让位官方分区）；旧版切换器独有职能（行内打开侧边栏/树形嵌套展开/目录错误重试）随位移隐退，文档如实披露 |
| 设置页 | 设置 → 子Agent增强：策略/清单（≤5）/兜底/高级全部图形化，保存即热生效（无需重启、不重置运行态） |
| 官方设置页接管 | **安装即 100% 接管（二态互斥，ADR 0005）**：官方「子智能体」设置页隐藏，**运行限制**并入候选模型清单**同一张卡**顶部（接管说明在运行限制 ⓘ 悬停中），全页一个保存按钮按固定顺序提交官方+本插件两个命名空间（单一事实源）；**候选模型清单是唯一路由来源**（官方授权清单零引用）；唯一关闭入口=「插件」页停用本插件（官方页带值回归） |
| 覆盖范围 | `subagent` 委派、Agent Teams 队友、恢复会话中的委派；顶层 Agent 与 fork 子代（默认）不受影响 |

## 从零安装（三步）

```sh
# 1) 构建 tarball
pnpm install && pnpm run pack:artifact   # 产出 dist-artifacts/dsh-subagent-plus-<ver>.tgz

# 2) 安装进 DSH profile（desktop 为桌面端保留 profile）
dsh plugin --profile desktop add /path/to/dsh-subagent-plus/dist-artifacts/dsh-subagent-plus-<ver>.tgz

# 3) 验证
dsh --profile desktop --dump-config | grep dsh-subagent-plus
```

重启桌面端 → 设置 → 子Agent增强：安装即接管编辑面；未配置路由前不指派（子智能体继承主会话模型），请先在钉定路由或候选清单中选择模型，页面会明示当前未指派状态。

### 其他分发方式

- **npm**：`dsh plugin --profile desktop add dsh-subagent-plus@<ver>`（profile 内 pnpm 会拉取并解包）。
- **file: 依赖**：profile `package.json` 手动 `"dsh-subagent-plus": "file:…tgz"` + bundles 数组加同名条目（等价于 `dsh plugin add` 的两步），详见 [docs/upgrade.md](docs/upgrade.md)。
- **源码安装**：clone 后走"从零安装"三步。

## 配置速览

全部配置可在设置页完成；等价的 profile patch 层：

```yaml
- id: dsh-subagent-plus
  name: dsh-subagent-plus
  config:
    strategy: round-robin    # pinned | round-robin | random | priority
    priority:                # 候选路由（≤5，顺序即优先级）——唯一路由来源；清单为空=不指派（继承主会话模型）
      - { provider: sz, model: Qwen3.8-27B-FP8, reasoningEffort: "" }
      - { provider: hh, model: Qwen3.8-27B-FP8, reasoningEffort: xhigh }
    fallbackProvider: ""     # 兜底路由（与 fallbackModel 成对；空=关）
    fallbackModel: ""
    respectExplicit: false   # true=尊重主 Agent 显式指派（也优先于角色关键词映射；仅轮询/随机/优先级，钉定不吃此开关）
    cooldownMs: 120000       # 故障冷却；0=关闭健康跟踪（UI 层上限 86400000）
    showNotice: true         # 子 Agent 转录内显示指派提示（中英双语单行）
    nameMapDefaults: true    # 默认映射（v0.2.0，ADR 0014）：true=由候选清单自动派生 12 行（仅 spread 策略）；false=用下方自定义行；字段缺省时按存量迁移（空表→true、已有行→false）
    nameMap:                 # Team 自定义角色关键词行（ADR 0008；子串匹配；目标取自候选清单；仅 nameMapDefaults=false 时生效）
      - { name: researcher, provider: sz, model: Qwen3.8-27B-FP8, reasoningEffort: "" }
```

完整语义见 [docs/strategy.md](docs/strategy.md) 与 [docs/settings.md](docs/settings.md)。

## 接管语义（v0.0.3 起，纯二进制，ADR 0005）

- **安装即接管，二态互斥**：官方「子智能体」设置页（纯编辑面）被隐藏；其中的**运行限制**（最大递归深度 / 并行数量上限——仍由官方子智能体运行时在委派时强制执行，本插件不复制实现）由本插件设置页**同键读写**官方 `subagent` 命名空间：写进去的就是官方命名空间的值。v0.0.3 起运行限制并入候选模型清单**同一张卡**的顶部子区（官方 SubagentCard 单卡惯例：卡内分区用留白不用边框；接管声明在运行限制 ⓘ 悬停中）。全页**一个保存按钮**按固定顺序（运行限制 → 本插件配置）提交，任一命名空间失败在页脚点名分区；某命名空间失活仅对应分区转不可用并被本次保存排除（接管期间不死锁）。
- **候选模型清单 = 唯一路由来源（ADR 0005）**：策略 + 逐模型推理强度 + 兜底 + 健康冷却完整覆盖并超出官方授权清单的能力；官方授权清单**不设编辑面、运行时零引用**（本插件不读它，它也不约束本插件的候选——候选只需在 LLM 目录注册）。未配置路由（钉定为空且清单为空且无兜底）= 不指派，子智能体继承主会话模型。
- **禁用 / 卸载即恢复（唯一关闭入口=「插件」页开关）**：插件页关闭（或卸载）后官方页面回归（生产宿主 hmr 热生效；源码启动的宿主需重启），上述配置值原样保留。已存在的子 Agent 从**下一次请求**起回到官方解析；在飞请求不受影响。设置页内不再有任何开关——关插件只去插件页。
- **透明与逃生门**：接管事实在插件页的 overrides 列表中可见；任何时候都可在用户层 patch 写 `{id: ui-settings-subagent, disabled: false}` 强制恢复官方页面。
- 本插件只隐藏编辑面，绝不触碰官方运行时行：`subagent` 运行时与 `subagent-model-selection-settings` 服务保持原样（后者被官方 preset 硬依赖，禁用会砍掉委派工具本身）。

## 开关与卸载（v0.0.3，ADR 0005）

- **插件页开关 = 唯一开关**：设置 → 插件 → dsh-subagent-plus 主开关。关闭即 bundle 级禁用本插件并恢复官方页（值保留）；重新启用同处。
- **卸载**：插件页移除——官方「子智能体」设置页与官方路由行为一并恢复。
- **设置页内无开关**：不设"仅停用路由指派"软开关、不设页头开关（v0.0.3 起，ADR 0005）。临时不想让插件管路由时，把策略/清单/兜底清空即为"不指派"状态（编辑面保持接管）。

## 升级与版本线（v0.0.3）

- 产品线固定 **0.0.x** 连续递增（0.0.2 → 0.0.3 → …，用户裁定，ADR 0004）；npm 上的 0.3.0 为 2026-10-28 误 tag 触发的孤儿包（tag 已删、npm 已发布至 0.0.4 且 `latest` 现指 0.0.4），不属于本线。版本号只在用户批准发布时推进，日常完善走规范 commit。
- **从 0.0.2 升级的三条行为翻转（ADR 0005，均为用户裁定）**：① 存量 `enabled: false`（暂停态）升级后即翻转为 100% 接管（字段已删，残键被忽略）；② 钉定路由留空且依赖 autoRoute 采纳官方清单第一条的配置，升级后为不指派（继承主会话模型）；③ 轮询/随机空清单回落官方授权池的配置，升级后为无候选（走兜底或继承）。边角：存量 `enabled: false` 且结构非法的手改 yml 从惰性加载翻转为拒绝加载。已保存的合法值全部兼容，残键透传被忽略且永不写回。

## 已知行为与限制（摘要）

完整清单见 [docs/strategy.md](docs/strategy.md) 第五节：策略/清单变更只影响下一个决策点；粘性失败当前子 Agent 不救回（只影响后续指派）；健康表与轮询游标为进程内存态（重启清零、多窗口共享）；远程 web 会话（非本机访问）设置命名空间整区不可用（官方 memory 持久化语义），关闭本插件请到本机的「插件」页（ADR 0005 删除了页内开关后的已知代价）；未组合 settings/remote 服务的精简客户端中客户端半边响亮失败。

**Team（角色关键词 → 路由）映射（v0.0.4 引入；接管链/双源解析为 v0.2.0 形态，ADR 0006＋0007＋0008＋0010＋0012＋0013）**：队友名包含关键词即命中（子串匹配，最长优先）；命中＝强制指派（`respectExplicit=true` 时显式指派优先，见配置速览）。**路由在子智能体创建时经官方 `agent.model.select()` API 选定**（0.2.2+ 宿主的正规通道；名字解析双源：0.2.0 宿主 roster/tryMembership → 0.2.2+ 宿主 `subagents.namesOf`，ADR 0012）。映射目标只能取自候选清单；冷却中的路由在**下一步边界**自动换到下一健康候选或兜底（宿主禁止步中换路）。fork 队友默认不被改写；钉定下只读。**继承的 maxTokens 跟随新路由**（不再丢弃）。

**默认映射（v0.2.0/ADR 0014→0016，安装即生效）**：映射表在 `nameMapDefaults` 开启时由候选清单按**三维度基准评分**派生——内置快照 KB（LMArena text/coding＋webdev＋agent 子集 CC-BY-4.0、Aider polyglot Apache-2.0；各维度 rank-fraction 百分位；缺段按 0.5 中位填充不重归一——缺席证据不得反超已证实能力；缺 coding 主锚标 estimated 不参与 S/F 胜出）＋**用户导入评估优先**（0-100 线性 /100；维度级覆盖）；渐进匹配（原样→别名→逐层剥量化/日期/新鲜度后缀→变体扇出前缀回退；provider 部署名绝不参与）。角色族权重＝opinionated defaults（S: coding .45/overall .25/agentic .20/webdev .10；B: coding .40/overall .30/webdev .20/agentic .10）；F＝未占用候选中 S 权重下最弱者（占用让位：S→B→F 依次感知前序占用；同模型多入口按行交替分摊等权负载）；**未收录模型对三槽一律最后备选**。KB 随版本月更（快照日期页内可见）；「恢复默认」常驻单按钮（禁用态内联灰显）；仅 spread 策略生效（R1 门控）。名称猜能力已被实证证伪并废弃（deepseek-v4.1-flash 显著强于 Qwen3.8-27B）。

**maxTokens 行为（v0.0.4/ADR 0010 起）**：继承自父 Agent 的 `maxTokens` **跟随新路由持续生效**（不再丢弃）——与官方委托语义一致（`resolveChildAgentOptions` 本来就让子级继承 maxTokens，`agent.model.select()` 也不影响它）。

## 统一命名规范（自有独立插件）

- 裸名 `dsh-<product>` 作为包名（不用 `@deepseek-ai` scope——上游专用）；npm 裸名被政策拒绝时走 scope 分发 + 裸名 tarball 双名模式。
- 注册 id 族六面恒等裸包名：包名 = cordis patch 行 `id` = 行 `name` = client bundle banner id = 插件 `name` 导出 = settings/locale 命名空间；`tests/manifest.spec.ts` 机械钉住。
- `-plus` 等后缀是产品名，不是机制语义；CSS 前缀/`data-*` 等外观短名（本插件 `dsmp-`）与注册 id 分层，不随包名联动。
- 任何触及安装面的改动（含改名）必须 bump 版本：`file:`/tarball 循环开发同版本重装会被 pnpm 跳过。

## 开发

```sh
pnpm run typecheck   # 双 tsconfig
pnpm test            # 全量（宿主 + 客户端纯逻辑）
pnpm run pack:artifact
```

分支模型、版本策略与发版流程见 [AGENTS.md](AGENTS.md)；升级与发布链恢复见 [docs/upgrade.md](docs/upgrade.md)；负向教训清单见 [docs/dont-do.md](docs/dont-do.md)。

## License

[MIT](LICENSE)
