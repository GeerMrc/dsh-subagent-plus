> R9 三路独立审计原始件之一,agent 输出逐字归档(2026-12-18 执行前留存;合并分级见 r9-audit-findings.md;本文件为冻结原始件,不再修改)。

# 独立审计报告 — dsh-subagent-plus v0.2.0 文档↔功能一致性 + 治理/技能合规

审计基线：插件仓 5fa5921（工作树净）、宿主仓 0.3.0-rc.1（tag dsh-v0.3.0-rc.1）、技能 dsh-plugin-dev（MAINTENANCE 复核表 2026-12-14 版）。npm registry 实查（2026-12-18）：`versions = ['0.0.0-stage','0.0.1','0.0.2','0.0.3','0.0.4']`，`latest = 0.0.4`。git tag 仅 v0.0.1–v0.0.4。

先纠正一个审计前提：README 功能矩阵实为 **14 个数据行**（zh/en 各 14，双语对称），非 16 行。

## 一、发现表

| ID | 严重级 | 位置 | 现象 | 建议修复 |
|---|---|---|---|---|
| F-01 | **P3** | `/Volumes/IPFSJK/Zcode/dsh-subagent-model-pin/tests/manifest.spec.ts:35-41` | 注释称 published 列表 =「the versions that actually shipped: 0.0.0-stage…0.0.5」——**0.0.5 从未 npm 发布、无 tag**（npm 实查止于 0.0.4；本仓 ruling-record r1:51「git tag 尚无 v0.0.5…禁推 tag」、r2:92「v0.0.5 tgz 在档未发布」均自证）。列表本身**方向正确且 errs safe**：0.0.5 tgz 确曾装入生产 desktop profile（a808cbc Gate D 取证），占用过 file: 安装面，保留可防同号静默 no-op——错在注释把「占用过安装面」与「shipped/npm 发布」混为一谈，是全仓唯一与治理档案矛盾之处 | 改写注释为两层：「npm-published: 0.0.0-stage…0.0.4（npm view 2026-12-18）；0.0.5 另占用过本地 desktop profile 安装面（tarball 装入、未 tag 未发布，a808cbc）——保守保留」。正确 npm 清单 = `['0.0.0-stage','0.0.1','0.0.2','0.0.3','0.0.4']` |
| F-02 | **P3** | `README.md:89` / `README.en.md:88` | 「`latest` 仍指 0.0.2」为陈旧注册表快照——0.0.3（2026-11-05）与 0.0.4 发布后 latest 已前移至 0.0.4（npm 实查） | 改为「tag 已删；latest 已随 0.0.3/0.0.4 发布前移」或删去 latest 指针（ADR 0004:7 的历史叙述是正确语境，README 是活文档不应带过期态） |
| F-03 | P3 | `README.en.md:20`（对照 `README.md:20`） | en 功能矩阵 Team 行 ADR 引注漏 **0010**（en「0006+0007+0008+0012+0013」vs zh「0006＋0007＋0008＋0010＋0012＋0013」；en:95 正文反而是全的）——镜像 parity 瑕疵 | 补 `+0010` |
| F-04 | P3 | `README.en.md:66`（对照 `README.md:66-67`） | en 配置速览 YAML 块**缺 `nameMapDefaults` 行**，且 en nameMap 注释写「empty = dormant」而 zh 写「仅 nameMapDefaults=false 时生效」——只读 en 配置块的人发现不了默认映射开关（en:97 正文有语义覆盖，故降为 P3 镜像分叉而非语义缺口） | en YAML 块补 `nameMapDefaults: true` 行，注释与 zh 对齐 |
| F-05 | P3 | `docs/e2e-manual.md:139,144` | §9 验收清单 **「D15」编号撞号**：139 行的 v0.2.0 名册检查插在 D10 与 D11 之间也叫 D15，144 行另有 G 轮判别③ D15；顺序呈 D10→D15→D11…D14→D15→D16→D17。编号碰撞使外部引用歧义（CHANGELOG/ruling 未引 D15 编号，暂无实害） | 名册项改号（如 D10b 或顺延 D18），恢复单调序列 |
| F-06 | P3 | `docs/plugin-page.zh.md:19` / `docs/plugin-page.en.md:19` vs `package.json:38,68` | 卡片兼容句「DSH ≥ 0.2.2 且 < 0.4」与 `engines.dsh`/peer 的 `>=0.2.0-rc.1 <0.4.0` 下界不一致。0.2.0–0.2.1 宿主能过准入门但路由不激活（`src/index.ts:533` warn「DSH < 0.2.2 … routing is inactive」）——卡片是功能面真话、engines 是装载面范围，属合理分层但**未在任何文档声明该刻意分叉** | 在卡片或 upgrade.md 加一句「0.2.0–0.2.1 可装载但子路由不激活（warn 提示）」，或统一两处下界 |
| F-07 | P3 | `.github/workflows/release.yml`（对照技能 `templates/workflows/release.yml`） | 对照技能模板缺三件：① tarball 校验未断言 `locale/*.json` 必须随包（技能明言「shipped card with an unshipped locale silently falls back to README」）；② 未做 shape-conditional `lib/client.js` 存在断言；③ 缺 `release-preflight.mjs --tarball` 占位符扫描步与 preflight `--ci` 旗标。现状零实害（tarball 实查 28 项与 files 白名单完全一致，含 locale 与 lib/client.js），属守卫覆盖面缺口 | 按模板补 locale/client 两断言与 `--tarball` 扫描步 |
| F-08 | P3 | `tests/manifest.spec.ts:59`（文档面 `AGENTS.md:15-18`） | 阶梯守卫对 0.2.0 后的下一个版本**必红**：`0.2.1`/`0.2.2` 不满足 `patch>2` 也不等于白名单两值（ruling-record r2:67 已算过 `Number('1')>2=false`）。该 watch item 仅记载于治理档案深处（`docs/takeover/2026-12-17-r2/ruling-record.md:93`「0.2.1+ 阶梯断言需同 commit 更新,在档 watch item」），AGENTS.md 版本策略列阶梯「0.0.2→…→0.0.5→0.1.0→0.2.0→…」暗示下一号 0.2.1 却不提守卫同笔义务；watch-items.md 登记簿按其头部声明只收「宿主域」，不含此项 | AGENTS.md 版本策略加一行：「minor 线内 patch 续号（0.2.1+）须同 commit 更新 manifest.spec 阶梯断言（r2 ruling 在档 watch item）」 |
| F-09 | P3 | `docs/dont-do.md:7` | 教训句括注 dsh-llm peer 范围「`>=0.2.0-rc.1 <0.3.0`」——v0.0.5 起已抬至 `<0.4.0`（package.json:68）。教训本体（放 peerDeps 不放 deps）仍成立，仅区间引文过期 | 仿同文件 ：38 的括注追记风格补「（现 `<0.4.0`，v0.0.5 升线）」 |
| F-10 | P3 | `docs/strategy.md:1,5` / `docs/settings.md:1,5` | 文档版本戳仍写「（v0.0.4）」而正文已含 v0.1.0/v0.2.0 内容（strategy.md §四模型标签 v0.1.0、e2e ⑤+ 名册 v0.2.0）——内容是活的、戳是死的 | 戳改 v0.2.0 或去版本号 |
| F-11 | P3 | `docs/upgrade/2026-12-17-breakage.md:17` | P1#4 处置列仍写「三事件**仅新通道检出时**注册」——该方案已被同批 F2 修正推翻（takeover-report.md:53、dev-plan.md:10 改**无条件注册**，代码 `src/client/index.ts:152-154` 实为无条件，CHANGELOG v0.0.5 ② 同）。breakage.md 作为冻结取证件未带订正脚注；而 dont-do:95 恰恰规定未来升线轮「先取 breakage.md 三列表再动仓」——后来者可能照旧行 | 仿 ADR 0004 订正记录风格，在 breakage.md 该行加一行括注「（F2 修正：改为无条件注册，见 takeover-report）」 |

无 P0/P1/P2 发现。

## 二、验证一致清单（抽查锚点全部落位）

**README 功能矩阵 14 行逐行溯源**：钉定/轮询/随机/优先级/兜底 → `src/strategy.ts:406,482`、`src/pin.ts:36`；推理强度档位 → `resolveSemanticEffort`（strategy.ts:67）＋ locales「Off/Low/Medium/Xhigh」；健康降级「记账先于官方重试」→ `src/index.ts:682,695`（`prepend: true`）、失败码分类 `strategy.ts:793-795` 与 strategy.md §二表格逐码一致；Team ≤32 行 → `MAX_NAME_MAP_ENTRIES=32`（strategy.ts:39）；默认映射 12 行 → `STARTER_TEMPLATE_ROWS` 恰 12 行（strategy.ts:96-109）；候选 ≤5 → `MAX_PRIORITY_ROUTES=5`（config.ts:56）；cooldown 默认 120000/上限 86400000 → config.ts:118 + locales:267；名册（12px 计数、琥珀当前行、1/3 锚定、不折叠、priority:-1 位移）→ `roster-section.tsx`、`settings-styles.ts:364-365`、`roster-logic.ts:167,184`、`client/index.ts:109-111`，fold 键已删净（locales 零命中）；maxTokens 跟随 → 插件零 maxTokens 代码，宿主 `child-agent.ts:98-107` 原生继承（README:100 主张成立）；官方授权清单零引用 → src 全仓 `allowedModels`/`subagent-model-selection` 零命中；统一保存 → `unified-save.ts` 固定序 participants；`ui-settings-subagent disabled` → cordis.patch.yml；配置全 `.volatile()` 热生效。

**README.en 镜像**：10 节对 10 节、14 行对 14 行、行 3 互链对称；R8 修的 maxTokens 段（en:95「persists across route changes」）确认无残留「dropped」矛盾句。遗留分叉见 F-03/F-04。

**docs/ 交叉**：strategy.md §五 9 条已知限制与 README 摘要、settings.md 行为要点互洽（进程内存态/粘性/步边界/remote-web 整区不可用/精简客户端响亮失败）；§四 Host 日志串与 `src/index.ts:567,590,615,636,676` 逐字一致；e2e DOM 探针 `data-dsmp-child-route/-provider/-roster-row/-roster-count/-crumb/-settings` 全部存在于 src；`roster-logic.spec.ts:333` 逐字锁 12px 三件套（R7-1「同笔新增源断言」兑现）；`plugin-page-card.spec.ts` 指纹/克隆/高度三组测试在位（R8-3 兑现）；`package-meta.spec.ts` 16-22 行预算＋zh/en 同行数（两卡各 21 行）。

**CHANGELOG vs git**：v0.2.0（R5-R8＋治理）↔ a66d920/41c23c9/1a6ddc7/ebd8f57/0ff8f8c/44a59dd；v0.1.0 ↔ 9efabba/bfcced7/b33c250/c33db5e；v0.0.5 ↔ c6477fe/ec5ad26；「第七轮订正：计数徽章→槽分区计数」追记在 CHANGELOG:8 ✓、「R2-O1 观感消解追记订正」在 CHANGELOG:20 ✓（compliance-gaps-r2:17 原断言在档）；版本账订正（upgrade-guide `v0.2.2-rc.3/` 目录、tag `dsh-v0.2.3-alpha.1`、commit 261f470411）宿主仓全部实存。

**技能/契约合规**：包名裸名族六面恒等（manifest.spec 机械钉）；`engines.dsh` 与 peer dsh-llm 双声明同值双界（`>=0.2.0-rc.1 <0.4.0`）；exports 含 `./client`＋`./locale/*.json`＋`./package.json`；files 白名单与 0.2.0 tarball 28 项逐一对应、零治理文档泄漏；description truthy；cordis.patch.yml insert 信封 id=name=包名；release.yml OIDC（id-token:write、npm@11、显式 registry、绑定 2 天窗注记）与 ci.yml typecheck→build→test 序（e719ac1 修复后）成立；LICENSE/NOTICES（LMArena CC-BY-4.0＋Aider Apache-2.0＋OpenRouter 署名）在位。

**治理档案链**：R2→R8 追记链内部自洽——R5-1 被 R6-5 取代（ruling-record:66 明记「取代 R5-1『不动』裁定」）；fold 硬规则⑧被 R6-2 取代（:63 引 R5-2 原文）；R2-O1 被 R8-2 订正（:80）；R4-2 的 tag 记账误差由 R5-4 双记法订正且原文冻结不回改；ADR 0004 修订链两笔齐全；ADR 全集（0001-0016）取代/存活清单完备（0006←0007←0008、0011←0013←0014←0015←0016、0002/0003←0004/0005，头均带取代标记）；dont-do 各轮沉淀与现行代码无实质矛盾（除 F-09 引文）；AGENTS 阶梯条款与史实一致（0.0.5→0.1.0→0.2.0 皆有 bump commit）。

**watch-items 登记簿 vs 宿主仓**：W-01/W-02 引用的全部宿主锚点实存且行号吻合——`web/controller.ts:62-63`（`origin !== 'subagent'` 硬条件）、`packages/core/session-store/src/index.ts:629-636`、`ConnectionRow`（experimental/client-ui-forge/EnvironmentRows.tsx）、`visibility.ts:19-40/106-144`（pinned 单持久偏好＋至多一个 overlay＋仅 toggle 手势）、`openOverlay` 全仓确不存在、`ui-open-in-app/index.ts:81`（retainedBy.mainView 先例）、`ui-subagent/README.md:30`＋`index.ts:166-173`（lineage 槽无 priority 注册）；消解记录占位符在位；「MAINTENANCE 复核表前置步」挂钩与技能用法一致。

## 三、结论

**文档可信度判定：高。** 全部 14 个 README 主张、宿主侧行号引文（R5-R8 轮引用的 SessionPanel/ActivitySection/ConversationSession/ConversationRoot.module.css/SubagentCatalog/Forge.module.css/ui-slots/ui-theme 令牌等十余处）在 0.3.0-rc.1 宿主仓逐一复核命中；治理链（裁定→订正→冻结原文）是这个仓的强项，追记订正文化执行到位。11 项发现全部为 P3 级精度瑕疵：1 项事实性注释失准（F-01，保守方向 errs safe，建议仅改注释措辞并区分 npm 面/安装面）、1 项陈旧注册表快照（F-02）、2 项 en 镜像分叉（F-03/F-04）、1 项验收清单编号撞号（F-05）、其余为守卫覆盖面与文档戳/引文的新鲜度问题。无任何「文档承诺而代码不做」或「代码做了而文档反说」的实质背离；0.2.0 发布前建议顺手清掉 F-01/F-02/F-05 三处即可达到可发布文档态。