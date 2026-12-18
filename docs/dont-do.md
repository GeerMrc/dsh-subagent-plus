# Dont-Do — 负向教训清单（准入：踩坑 → RCA → 系统性确认）

## 打包与安装

- **同版本号重打包/降级安装**：pnpm store 按 version 缓存，`rm node_modules/<pkg> + pnpm install` 可能装回旧副本——必须 bump 版本，或 `pnpm store prune + rm -rf node_modules + pnpm install --force`，并用 **grep 安装产物内容**（非仅 MD5 对比本地 lib）确认。（2026-10-26 v0.2.5 事故：本地 lib 新、安装副本旧，MD5 对比两旧同值。）
- **缺 `dsh.bundle.patch` 清单**：官方插件管理器报"这个包没有声明组合包"并在下次 reconcile 时把包从 bundles 剔除，插件静默卸载。（v0.1.0 事故。）
- **`@deepseek-ai/dsh-llm` 放 dependencies**：装出与宿主不同的第二实例——放 peerDependencies（范围随宿主线滚动，当前 `>=0.2.0-rc.1 <0.4.0`，须与 `engines.dsh` 同值），profile 内解析到宿主自身副本。

## 配置与迁移

- **settings 命名空间 = profile patch 行 id**：改名（包名/行 id）时必须同步手改 patch 行 id+name（config 块逐字节保留即零丢失），漏改则旧行成孤儿（boot 时静默忽略）。
- **发布前删内部治理文档**（计划/审核过程记录）：公开树只留最终态；历史在本地 archive 分支留档。

## UI 交互

- **悬停弹窗与触发器之间禁止任何间隙**：margin 是无属死区，鼠标跨过即触发 mouseleave 关闭弹窗（漂移感根因）。
- **"悬停开 + 单击 toggle"是反直觉组合**：单击应固定弹窗（外部点击/Esc/动作后关闭）。
- **React 受控 select 的快照同一性**：useSyncExternalStore 依赖快照引用变化——原地修改状态字段不触发重渲，必须重建状态对象。
- **类方法直传事件回调丢 this**：控制器公开动作一律箭头函数类属性。

## 发布链

- **首推 workflow 与 tag 同批不触发**（GitHub 限制）：先推 main 再推 tag。
- **npm 裸名被反抢注政策拒**（与既有包过近）：走 scope 分发 + 裸名 tarball 双名模式（参照 dsh-websearch `scripts/pack.mjs`）；banner id/patch 行/name 导出保持裸名。
- **`npm publish` 裸参数被解析为 GitHub spec**：必须 `./` 前缀 + 显式 `--registry https://registry.npmjs.org`。

## E2E 与宿主组合（v0.3.0 接管轮沉淀）

- **patch 行的 config 是整对象覆写，不是逐字段合并**：后层只写 `modelSelectionSettings: false` 会抹掉前层的 `provider`/`toolName`（激活报 `$.provider missing`）。跨层改 config 必须携带完整目标 config。
- **standing `tool-subagent` 行不认 preset 作用域选项**：`modelSelectionSettings: true` 只在 preset 内合法；headless 组合给 standing 行配上它直接激活失败，模型退化走 fork/workflow 委派——测试组合要按 base bundle 语义配置。
- **源码启动的宿主对 `setBundleEnabled` 不热重组**（写 manifest + pnpm 移除都执行了，运行中组合不变）：E2E 里"禁用即官方回归"的断言必须按"重启后回归"设计；生产桌面的 hmr 即时性需实机另验。
- **UI 断言字符串先核单复数**：官方插件页条目是 "View Subagent"（单数）——正则按复数写导致 E3a 假阴性，差点误判"官方页未回归"。
- **web-app 专属行在 headless 组合里不存在**：`subagent-model-selection-settings` 行由 web-app bundle 插入；headless E2E 需要它时用 `--patch` overlay `insert` 补行（profile 层的 config 行无法配置"更晚层才插入"的行）。

## 发布门（v0.3.1 轮沉淀）

- **tag 推送 = 发布动作本身**：release.yml 由 `v*` tag 触发并在数秒内 `npm publish`——0.3.0 在 AGENTS.md 人工实测门写入前 7 分钟被 tag 推送泄漏上 npm（latest 事后拨回 0.0.2，包体无法撤回）。推 tag 前必须逐字核对人工实测门条件；"先推 tag 再补验证"不存在。事后处置三选一（保留/deprecate/unpublish）只能由用户本人决策，执行侧不得代行。
- **版本线以 registry 为准，不以本地认知为准**：发版决策前先 `npm view <pkg> versions` 实测——本轮计划原定 0.0.3，实测发现 0.3.0 已面世后改为 0.3.1 续接（低于已发布版本的号在任何 semver 区间下都无法安装覆盖）。（后续：2026-10-29 用户裁定 [ADR 0004](decisions/2026-10-29-product-line-is-0.0.x.md)——产品线固定 0.0.x，0.3.0 定性为误发孤儿包、不走续接；但"发版前先实测 registry"这一步本身仍然必须。括注里的绝对化表述按 0.0.x caret 锁 patch 位的语义理解。）

## 产品叙事自洽性（R7 轮沉淀，2026-10-30）

- **"文档与实现一致" ≠ "产品模型对用户自洽"**：R6 审核把所有文案对齐到了当时的实现（部分接管+双桥接），逐条"一致"但整体叙事自相矛盾（"完整替代"却保留官方清单桥接；"100% 接管"却有三种关法）。两轮用户实测连续命中。产品级审核必须加一个独立镜头：**让一个不知道内部实现的用户读三句话——装了以后谁在管路由？怎么关？空配置会怎样？**三句话答不出唯一答案即存在叙事分歧。
- **决策留下的"兼容承诺"要随产品演进重新审**：v0.0.2 `enabled:false` 零迁移承诺（ADR 0002 D1）在二元化裁定后成为叙事负担——软开关的存在本身制造了第三态。兼容承诺不是永恒义务，推翻时要走 ADR 并把翻转写进升级注记（0005 先例）。

## npm 认证与删除（0.3.0 物理移除轮沉淀，2026-11-02）

- **npm 2026-01 起彻底关闭新 TOTP 注册**（官方 staff 在 community discussion #182325 确认 "users can no longer config new TOTP 2fa methods"）：账号 2FA 页没有"验证器应用"入口是设计而非故障，别再找；现行唯一体系是通行密钥/安全密钥（WebAuthn，仅网页端配置）。
- **恢复码不能当 `--otp` 用**：64 位 hex 恢复码实测被 EOTP 拒绝；恢复码只用于网页端账号自救（丢第二因子时登录）。
- **发布/删除类写操作的正解 = npm ≥ 11.7 ＋ 通行密钥浏览器审批**：命令在**用户交互终端**执行 → 打印/弹开 `https://www.npmjs.com/auth/cli/<id>` → Touch ID 确认 → 终端自动继续，全程零动态码。npm < 11.7 或无 TTY 环境（agent shell）直接 EOTP 退出，打印的 URL 随进程消亡、转交他人无效。node 20 下 `npm i -g npm@11` 可升到 11.21.1。
- **bypass-2FA granular token 别为发布而建**：对 unpublish 类操作当场被拒；2026-07-31 起敏感操作（建删 token/包权限等）受限；**2027-01 起失去直接发布资格**。CI 无人值守发布的官方替代是 trusted publishing（OIDC）。
- **连续敏感操作触发账号临时冻结**（"temporarily suspended due to a recent security-sensitive action"，写操作 403、读操作不受影响、包对外服务不受影响）：实测多次 unpublish 失败＋建 token＋2FA 开关切换后触发，约 24-72h 自动解除；冻结期间任何触碰都可能重置冷却——失败后停手，隔天再试。
- **72h 窗口不是铁截止**：发布 72h 后单版本 unpublish 仍可行（前提包 0 依赖方）；网页端无删除入口，物理删除只有 CLI unpublish 与工单（https://www.npmjs.com/support）两条路。
- **npmjs 操作必须显式 `--registry https://registry.npmjs.org`**（本机默认 npmmirror）。
- **聊天截图通道把图片压到 ~562px**：整页截图里的二维码不可解码；传二维码/密钥必须 Cmd+Shift+4 紧裁二维码块或直接复制文本。
- **CI 发布链的 token 有效期检查**：release.yml 的 `secrets.NPM_TOKEN` 指向的令牌可能已被账号清理（2026-11 用户清理过）；且该类 token 2027-01 失去直接发布资格。每次发 tag 前先确认 secret 指向的令牌仍存在有效；2026-12 前完成 trusted publishing（OIDC）迁移或改走人工终端发布。（处置：v0.0.3 当轮删除 NPM_TOKEN 自动 publish、走用户终端 Touch ID 发布；v0.0.4 起切换 **trusted publishing（OIDC）**恢复全自动——绑定须发布日当天建（2 天内未首发即过期）、workflow 需 `id-token: write`＋npm ≥ 11.5.1；人工终端通道保留为兜底。）
- **npm 网页登录 token 是短时效的**（v0.0.3 发布实测，2026-11-06）：11-02 login 的 token 四天后 `npm whoami` 401 失效；**死 token 的 publish 报 E404 "could not be found or you do not have permission"（权限遮蔽假象）而非 401**——勿误判为包归属/权限问题，先 `npm whoami` 验 token，失效就重新 `npm login`（浏览器 Touch ID）后**立即**在同终端发布。
- **publish 撞上在途事务报 E409 "Cannot publish over previously staged version"**：同版本有发布事务已上传未定稿（另一终端在跑/浏览器仪式刚完成在收尾）。勿盲目重试——等几秒用 `npm view <pkg> versions dist-tags --json` 查最终态（注意 **curl 裸查 packument 可能命中 CDN 陈旧缓存**，以带凭证的 npm view 为准），成功则收工，未成功再排查。
- **发布验证三验以 npm view ＋ shasum 对物为准**：`dist.shasum` 与本地 tarball 的 shasum 逐字节一致才能确认"上的是这份产物"；tarball HTTP 200 与版本清单作旁证。

## 能力评估（v0.0.4 KB 轮沉淀，2026-11-14）

- **模型名猜能力被实证证伪**："有参数量≥16B 压过 flash 变体词"在 deepseek-v4.1-flash（激活 8-16B）显著强于 Qwen3.8-27B 的实证下方向全错；同族反例 Flash-Next(6B 激活)>27B 稠密连"同族同代参数可比"都不保——跨族能力比较唯一可靠锚点是外部基准，名称解析只配做 KB 匹配辅助。
- **缺证据≠优势**：缺段重归一（按可得段重新归一权重）会把"缺席 coding 证据"放大成反超"已证实 coding 能力"——固定权重＋缺段按中位 0.5 填充才是保守收缩。
- **量纲混合偏置**：用户导入的 0-100 绝对分与 KB 的 [0,1] rank-fraction 直接混合，会因 LLM 评分的 60-90 集中趋势系统性高估——导出 prompt 必须诱出分布位置判断（50≈中位/70≈前 1/4/90≈前 10%）＋/100 线性映射，并声明残余校准偏差。
- **编辑脚本的 print ≠ 落盘**：python str.replace 静默失配（锚文本与文件现文不一致）时脚本照常打印"已写入"——连续两次让提交信息虚报（V4 ADR 4a、V5c reduced-motion）。改后必须 grep **源文件或构建产物**确认目标文本真实存在，再写提交信息。
- **CSS 类打不过 inline 样式**：禁用态想用 `.cls:disabled{cursor:default}` 改变 inline `cursor:'pointer'` 永远失败（style attribute 特异性最高）——禁用态视觉一律内联展开（Switch 先例）。
- **官方目录显示名与存储 id 分裂是匹配层的隐形输入**：harness `llm-deepseek` 目录 `{id:'deepseek-flash', name:'DeepSeek-V41-Flash'}`——用户看到 V4.1，存储的是裸 `deepseek-flash`，而 KB 全族键带版本中缀→解析 miss→"加入候选不重派"被读成 bug。排查模型解析问题必须**以落盘配置里的原始 id 为准**（本审计第一版误诊即引用了用户列表里不存在的 id 形态，被用户当场驳回）。
- **被排除候选零提示＝用户把设计读成 bug**：A-1"未收录＝三槽最后备选"在有已收录候选时把未收录者排到 0 行——行为正确，但 UI 无徽章、日志无告警，用户视角＝功能坏了。任何"按规则排除"必须有可见性对应物（徽章/汇总/一次性告警至少其一），否则规则越正确越像缺陷。
- **占用链不完整＝多样性承诺漏角**：F3 只保护 B 撞 S，F 撞 B 无人管即出货——"同模型占两族、第三模型 0 行"在用户侧读成"分配坏了"。多样性规则必须按选取顺序对全部前序占用者完备，且每个消费方向逐一断言。
- **故障接管跳层＝中间资源闲置**：Team 行路由冷却直跳兜底，候选清单里不占行的候选全部闲置——用户感知为"兜底与候选清单功能重叠"。任何 N 层资源链上线时，逐层验证失败路径真的逐层下移（且中间层自身的失败要计入冷却——否则中间层会一直服务于死路由）。
- **locale 值编辑必须锚定唯一现值或字典段落**：裸键名＋count=1 的正则，"en 替换"会命中首个（zh）字典行把英文写进中文字典——键 parity 测试测不出语言错位，用户截图才暴露；全字典 CJK 守卫（zh 必含汉字/en 必无，白名单双语示例）是机械防线。
- **服务端报错措辞≠根因——中断定性先查转换管线**：rows API 报 "temporary spike" 让 text 源中断被定性为暂态限流 4 天，/parquet 端点一查才发现 config-parquet 转换任务在上游 FAILED（持续性故障、无客户端旁路）。外部源中断的定性必须查到管线层（转换/存储端点），以报错措辞下结论会错配对策（重试 vs 等上游修复 vs 换源）。
- **多样性门的边界必须从最高频用户配置倒推**：≥3 distinct 门有鸽洞上的优雅性，却把最常见的 2 候选配置排除在覆盖承诺外——G2 噪声带一到位，2 候选×特定排序直接全表单模型（用户实测命中）。契约的边界条件要用用户最高频场景做首测（2 候选×双排序端到端），不是实现方便性。
- **同模型多入口不是重复候选而是部署副本**：负载分摊与故障接管都应把它们当作一组（可互换判据＝canonical＋分数＋fast hint；qualified override 刻意分化的才是主备）。轮转领头权由既有裁定链决定（Z7 结构链＞清单序），新功能不得静默改写旧契约——Z7 测试现场拦截了 list-order 轮转。
- **argmin 语境下"垫底哨兵"语义反转**：unknown 哨兵"排最后"在 argmax 下＝最后备选，在 argmin（选最弱）下＝首选！缺收录的新旗舰会被推去接 test/qa——哨兵语义必须对每个消费方向逐一裁定（三槽一律最后备选）。

## 模板与配置承诺（v0.0.4 模板重构轮沉淀，2026-11-13）

- **行内弹层必须锚定在行首列或走 portal**：锚在末列的非 portal nowrap 弹层必然越过卡片右缘（×删除弹层溢出设置页，用户截图命中）——同构件换锚到首列（RemoveMenu/IndexActionsCell 先例；原 RowNameCell 已被 I2 取代）即消除。
- **常驻功能控件不做态驱动的消失**："恢复默认"按钮按 nameMapDefaults 态显隐，用户恢复保存后按钮消失、误以为功能丢失——常驻入口应两态可见（幂等态点击无害），语义进 title。
- **交付态默认优于向导按钮**："起步配置"单按钮＋确认三选＋容量预检＋未保存提醒，用户实测两连问"为什么要有这一步"——开箱即用的派生默认（derived defaults＋copy-on-write＋恢复默认入口）才是正解；预填式向导只该出现在默认值无法从环境推导时。

- **受控 select 的领头显示 option 必须与选项列表去重**：`<option value="">{currentLabel}</option>` 领头项在当前值 ∈ 列表时与同名条目重复（用户截图命中两个同名模型）；领头项只在 dangling/incomplete 显示位有意义，且 dangling 行 value 须置 '' 才真正显示。
- **删除门禁（如 starterGate）前先枚举它拦截的全部场景在新设计里的归宿**：0014 删 starterGate 时若不重新设计"pinned 下不派生"（R1），派生会凌驾钉定且编辑入口被 byNameLocked 锁死——门禁不是死代码清单，是场景清单。
- **schemastery 字段级 transform 无 sibling 访问**：条件迁移默认（"字段缺失时按另一字段取值"）不能写在字段 schema 上，也不能给字段 `.default()`（host 解析层吃掉"缺失"使迁移永不触发）——放 materializeConfig 后处理。
- **跨 provider 硬编码字面档位 id**：模板写死 `'high'`，qwen 系档位是 Off/Low/Medium/Xhigh（无 high）→ `#resolveEffort` 精确匹配静默降"默认"，默认档可能是 low——"质量优先"模板实际跑最低档，UI 无任何提示（用户实测命中，ADR 0013 决策 1）。跨 provider 的档位引用必须用**语义意图**（top/mid/lowest）按实际档位表解析；且宿主 efforts 顺序是 adapter 展示顺序**不是强度顺序**，"取末位=最高"只能在档位 id 全不在公认梯子时兜底。
- **配置承诺必须随架构迁移审计运行时引用**：ADR 0010 把模型改写从 agent/request 迁到 agent/created 时，`respectExplicit` 的运行时消费被一并删掉，但 UI 开关/locale/config JSDoc/docs 全部存活——对外承诺的行为成了死开关（`src/index.ts` 引用数为 0，二审 P-18 揪出）。删改任一执行路径前，grep 该路径消费的每个配置字段的引用数；UI/locale 承诺与运行时行为发版前必须对账。

## 客户端/宿主边界（v0.0.4 轮沉淀，2026-11-11 桌面启动崩溃 P0）

- **客户端半边禁止值导入 `src/config.js`**：config.js 顶部 `import z from '@deepseek-ai/schemastery'`——桌面 client-modules 加载器的模块表里没有它（构建期宿主外部件），值导入会把 require 拖进 client bundle → **整个 web boot 拒活**（v0.0.4 测试包实测崩溃，弹窗 "require(\"@deepseek-ai/schemastery\") missed the module table"）。**类型导入（`import type`）编译即擦除，安全**。宿主/客户端共享常量必须放 `strategy.js`/`pin.js` 这类零宿主依赖模块（`MAX_NAME_MAP_ENTRIES` 先例）。机械守卫：`tests/client-boundary.spec.ts` 双扫源码值导入＋成品 bundle 字符串。教训链：单测在 node 环境能解析 node_modules 故全绿——**此类边界只有真实桌面/隔离 E2E 能暴露，人工实测门不可省**。

## 宿主升线适配（v0.0.5 适配轮沉淀，2026-12-17）

- **跨线断代先跑官方 upgrade-guide 索引法，再动仓**：0.3.0-rc.1 宿主上设置卡「模型目录加载失败」横幅＋候选全「目录中不存在」，看似运行时故障，实为官方 v0.2.3-alpha.3 断代条目 `models-remote`（`remote.session.modelCatalog` 移除 → `remote.models.catalog`）——凭报错猜会去查网络/凭据，索引法 10 分钟定位正本。区间目录（`docs/upgrade-guide/`）逐条对仓扫描后断代面收敛为 P0×3+P1×1，host 路由引擎零改动。预防：宿主升线是流程事件不是调试事件，先取 `docs/upgrade-guide/` 区间清单落 `docs/upgrade/<日期>-breakage.md` 三列表（条目/命中面/处置）再改代码；npm 线超前 git tag 时用 `npm pack @deepseek-ai/dsh@<目标线>` 解包取正本。
- **devDependencies 宿主线滞留 = 类型面盲飞**：devDeps 钉 0.2.1-rc.3 时 typecheck 全绿——但那是对着运行面永不使用的类型做校验（宿主 React 19.3 运行、react 18 类型；`remote.session.modelCatalog` 类型在旧包里"健在"而运行时已移除）。真实断裂只在新 devDeps 的 typecheck 下暴露（4 处机械迁移面）。预防：宿主升线适配清单里 devDeps 对齐是**先行步**不是收尾步——先对齐再 typecheck，让类型面替你找断代。
- **Remote 子命名空间的三种接法各有前提**：静态 inject `'remote.models'`（官方消费者形态，随宿主同船可硬依赖）/ 惰性 `ctx.get('remote.models')`（宽面双通道插件唯一合法形态——静态注入在命名空间不存在的旧宿主上会让**整个 client 半区等待永不激活**）/ `ctx.remote.models` 属性链（未静态 inject 必抛 `cannot get property … without inject`，禁写）。且惰性探测必须**每次调用内执行**而非 apply() 期快照——命名空间装配顺序（settingsControllerRemote 先挂或后挂）是他包实现细节，快照会把顺序耦合进插件。预防：跨线双通道的 feature-detect 一律落独立模块（catalog-load.ts 形态）＋port 级测试锁「后挂自愈」用例。
- **`$on` 无键校验 ≠ 事件键可随便写**：失效事件注册"仅在新通道检出时"看似防御，实则 `$on` 对未声明键只是挂一个**永不触发的死监听**（0.2.x 宿主上无害），反而丢了旧宿主上 credentials/* 的刷新平价——事件注册面按**语义**无条件注册，类型面靠声明依赖（dsh-credentials 提供事件声明）保编译期合法，而非运行期设防。
- **桌面 `desktop` profile 由 Electron 独占管理，CLI 不可 dump**：`dsh --profile desktop --dump-config` 拒答（`error: profile "desktop" is managed exclusively by the Electron application`），沙箱规程的组合断言在桌面上不可用——桌面组合面验证只能在 Electron 应用内完成（重启后 GUI 实测）；沙箱断言用独立 home 组合 web 模板 profile 替代（`--from-default-profile web`）。且运行中的桌面应用不热重载组合：`plugin add` 换包后**必须重启应用**才装载新版本。
- **本地 pnpm 11 系跑不起来的第一怀疑是 shell Node 版本**：`ERR_UNKNOWN_BUILTIN_MODULE (node:sqlite)` = Node < 22.13（pnpm 11 依赖内建模块）——不是仓的问题也不是 pnpm 的问题；宿主内嵌 node（`/Applications/DeepSeek Harness.app/.../dependencies/node/bin/node`，v24.22.3）PATH 前插即可，勿动仓。

## 平台表面接管与辨识职能（v0.1.0 第二/三轮沉淀，2026-12-17）

- **官方接管一个表面后，先审它覆盖的是"信息"还是"全部职能"再撤自家实现**：徽章按"信息冗余"定级移除（官方 0.3.0 选择器确实显示子代理路由），但用户真机验收暴露它的第二职能——**窗口辨识（wayfinding）**——没有被官方覆盖，撤除后子/主窗口失去视觉区分。信息可以重复，职能不可：撤一个 UI 元素前列出它的全部职能（信息/辨识/交互入口），逐项找官方接手者，找不到的职能要么保留要么迁移到官方扩展点。预防：接管审计的"官方是否已提供同类表面"检查项必须覆盖职能维度而非仅信息维度。
- **宿主留下的扩展点优先于平行 UI**：恢复辨识职能的正路不是把徽章加回来（与官方选择器同栏相邻又成双显示），而是官方自带的 `conversation.input.model.label` 槽（single/session/inline，`renderSlot` 带 fallback）——插件注册即接管标签渲染、禁用即官方默认零改动回归，对称交还天然成立。single 槽无 null 回退（注册者渲染一切会话），非目标形态须在组件内**复刻官方默认**（badge Tag 的 trigger 前置/菜单后置规则；声明包类型面不可得时经结构化 owner 视图 + declaration merge 接入）。

## 官方表面隐藏规则与类型面参数（v0.2.0 第五轮沉淀，2026-12-17）

- **接管官方表面前必核该表面的"隐藏规则"**：子窗口会话面板缺「子智能体」分区看似断代缺陷，实为官方对空活动分区**整节隐藏**（`SessionPanel.tsx:306-307`）×「分区只列当前会话自身后代」两条规则叠加——设计上"root and child conversations alike"的分区在无后代子会话上静默消失。隐藏规则不核清会把官方设计判成 bug（或反之漏判真 bug）。预防：接管/审计官方 UI 表面时，读它的**空态路径**（空数据渲染什么、隐藏什么、谁触发隐藏）与**数据键**（按会话/按工作区/按后代），两条一起定性。
- **`PropsLocale` 的形参是命名空间 id，不是键联合**：`PropsLocale<LocaleKey>`（传键联合）条件类型逐成员判 `extends keyof LocaleNamespaceMap` 全 false，静默落 `object`——`t` 根本不进 props，组件用到 `t` 才在 typecheck 爆 TS2339；正确写法是 `PropsLocale<typeof NS>`。先例（model-label）因组件不用 `t` 而把错误形参"用绿"了，复制先例时被坑。预防：条件类型工具的形参语义靠其定义核对一次（`N extends keyof LocaleNamespaceMap & string` 问的是"你是哪个命名空间"），复制先例代码时凡涉及泛型参数先看定义，别只看它"能编译"。
- **品牌 id（branded type）的测试夹具要过一次显式 brand-lift**：纯逻辑函数形参带 `SessionId` 品牌时，测试字面量 `'root'` 直接传参必红（string ≠ branded）；解法是夹具层一个 `sid = (id: string): SessionId => id as SessionId`（测试本域字符串代入持久 id 的显式断言，非 `as unknown`），且 `Readonly<Record<品牌,…>>` 对新鲜字面量有 excess-property 检查——夹具构建器（`held()`/`summary()`）比内联字面量省一轮全点改。

## 槽位移与表面撤离审计（v0.2.0 第六轮沉淀，2026-12-18）

- **槽位移审计必须核查 additive `fallback:null` 调用点，不止 fallback 替换点**：位移官方 single 槽时,同一槽在官方渲染树里可能有两类位点——替换位点（`fallback: title`,入场者全量替代官方节点）与**additive 位点**（官方节点恒渲染,槽位携带 `fallback:null` 叠加在其后,`ConversationSession.tsx:191-207` 根/侧窗 last crumb 即此类）。位移组件若在 additive 位点返回了内容,主窗口标题即双份。预防:位移组件的 null 守卫要覆盖全部派发位点;写一条"位点矩阵"测试（替换位/additive 位/非目标形态）再动位移注册。
- **替换位点的守卫维度按派发对象取，不按所在窗口取**：用"当前窗口是否子会话"（session 标记）做守卫看似直观,但替换位点可出现在任何窗口的祖先链上（侧会话窗的面包屑链可含 subagent crumb）——窗口级守卫会让该 crumb 标题整个消失。预防:守卫读派发 owner 携带的对象标识（本案=crumb 的 `byId[id].origin`）,与官方派发条件同源同键。
- **接管一个列表前先取证它的"排序器"再写遍历**：官方活动分区的可见顺序≠其数据源顺序（`subagentActivities` 先序 → `ActivitySection` 再分区+双排序,最新在前）——只读数据源函数会得出"创建序"错误结论,交付后用户实测才发现倒序。预防:列表表面的最终顺序由"数据源×展示层排序器"合成,取证必须跟到渲染组件的 sort/partition 代码;镜像比较器时连全序细节（非数值时间、稳定性）一起镜像。
- **锚定/自动滚动与"展开即重挂载"的浮层天然契合,但要三防**：防重复锚（每挂载一次的 ref 守卫）、防每渲染锚（effect 键于锚元素出现而非行数组身份）、防动画期误锚（入场动画只动 opacity/translateX 才可在 useLayoutEffect 直算纵向几何;若官方动画含纵向位移,须等 `animationend`）。锚定算术抽纯函数（jsdom 无布局）。

## 官方座位形态与缝隙狩猎（v0.2.0 第七轮沉淀，2026-12-18）

- **官方 UI 的形态分配是硬编码的,一致性审计要认准「自己的座位」**:官方面板分区标题旁有两种计数形态——16px pill 徽章(活动分区专属,`SessionPanel.tsx:332` kind 门控,位置在标题正后)与 12px 三级色等宽数字(forge 变更请求 `.count`、面板自己的折叠条,注释自证「the type of the counts beside the section titles」)——槽分区只有行末 actions 一席,仿徽章=位置不可达,裸 span=继承大字号。预防:接管官方 UI 形态前先找**同为该座位的第一方先例**(同槽/同分区 kind),不要拿别的座位的形态当一致性目标;新增 CSS 必须同笔加源断言(无断言=可静默回归)。
- **缝隙狩猎方法论:私有态＋单一手势写入者＝无正当缝隙**:插件想驱动官方 UI 状态时,先枚举状态模型(持久键/内存态/写入者清单)再下结论;overlay 私有内存态+toggle 只挂官方注册 inject 闭包=插件无正路。**合成手势(对官方按钮 .click())必须三轴评估后拒绝**:破坏面(本案会翻转共享持久 dock 偏好)、语义绕行(绕过「用户开启/不自现」成文规则)、手势伪造(DOM 合成用户手势属伪造类实现)——拒绝要写 considered-and-rejected 进 ruling,防后续轮次「技术上可行」复燃。

## 插件页详细介绍卡的验证闭环（v0.2.0 第八轮沉淀，2026-12-18）

- **源码树推断 ≠ 渲染验收**：「详情卡已标准化」的历轮验证全是源码树文本推断+tarball grep,无一轮真正渲染过已装详情页——用户看到的「像 README」观感真(卡膨胀超高度预算+克隆句),而档案结论假(观感消解)。预防:介绍卡相关轮次必须渲染面闭环:结构/指纹/高度三查(DevTools `scrollHeight ≤ clientHeight`,zh+en+缩放档),且验收结果记录关闭——发放清单不等于闭环。
- **标准契约测试也会留真空,采纳后要跑「今日红」校验**:SKILL 自带 package-meta 契约(行数/双语对等/白名单)对旧膨胀卡 22/22 全绿——行数合规≠内容合规。扩展守卫必须设计成**对现状先红**(红→绿才证明守卫有牙):指纹互斥、克隆检测(按卡内单行为比对单元,防规范化跨行幻影;URL/标题行为身份行豁免)、渲染行代理。阈值要压到「今日必红」,防下一次轮次加料静默过门。
- **优先统一到标准件,不自造私有规范**:修复「不标准」的第一冲动是发明一套私有预算指标——错。先问标准件库里有什么(模板件/自带契约测试/验收协议),采纳标准为基线,标准真空处才加**标注清楚的扩展**,并把扩展反哺给标准(可提给 SKILL 维护者)。

## 独立审核与审计方法论（R9 沉淀，2026-12-18）

- **审计开药方须亲核缝隙**：审计擅长诊断、开错修复位置的比率不低（R9 实例：H-F1 机制诊断全对，A5 却把修复点开在 materializeConfig——会抹掉「重复路由拒载」契约并破坏钉定测试）。整改清单必须再过独立源码审核，逐项核验「修复缝隙是否真在病灶上」后才可执行。
- **本地 `npm view` 会喂镜像陈旧数据**：核数必须直查 `https://registry.npmjs.org` 的 packument（R9 实例：本地 view 报 0.0.3/latest，实况 0.0.4——审核环节当场踩到，险些按错数据改 F-01/F-02）。
- **同步宿主钩子查不了异步注册表**：同步钩子（inbox/claimed）内不能 await 活检查——要么「先缓存判定再进钩子」（在宿主 await 链保序的 rederive 内算好 verdict 快照），要么钩子跳过该动作交步边界活检查（R9 A1 模式）。
- **InjectFace 仓位映射**：注入工厂的 plain 成员直传为 prop，仅 `hooks:`/`keyedHooks:` 仓映成 `use*`（R9 A2 险错：resolveText 误挂 hooks 会在运行时炸——hooks 仓期望 HostObservable/工厂）。注册声明 `locale: NS` 才能随语言切换重渲。

## 布局与双语验收（R10 沉淀，2026-12-18）

- **布局验收必须双语闭环**：客户端布局/样式变更的验收必须 zh+en 双渲染面各走一遍并记录关闭——历轮 zh-only 验收让 en 头部溢出穿越九轮（en 标签普遍 2-4x zh 字宽，zh 恰好放得下不等于布局正确）。e2e-manual ⑦ 号硬步承载。
- **语言长度类结构问题取结构解**：文字缩减是有限弹药——M/N 轮已把标题/标签/内边距/flash 文案缩尽仍差 ~60px；正解是官方 idiom 的结构修复（行 wrap+按钮 nowrap+行动组整组迁移），"再缩一点文案"是把结构债留给下个语言。

## 需求锚点纪律（R12 沉淀，2026-12-18）

- **用户圈选的元素就是需求锚点**：截图红框圈的是哪一行/哪个控件，修复面就必须落在那里——R11 把「限制边框占位」施于红框之外的下拉框，按钮条原样未动，用户被迫二次反馈（需求锚点转移，不是需求实现）。修复完成判定=用户圈选元素本身的形态变化，非同族元素的连带改善。
- **官方惯例要穷尽合法推论再判不可为**：「按钮内文字永不截断」挡住的是截断，不挡「标签缩短+悬停全文」——惯例边界外还有整条可行路径时，禁以惯例为理由停在半步。
- **悬停只装增量,不复读标签**：语义精准的短标签不需要悬停回放完整短语（R12-2：短语前缀是复读,真不可省的是状态提示——禁用原因/数据出处/格式说明/计数）;短标签自成完整可访问名。

## 发布日安装与镜像滞后（v0.2.0 发布日沉淀，2026-12-19）

- **发布日当天安装刚发的版本，禁走 `latest` 标签**：现象——registry 源 `dsh plugin add dsh-subagent-plus`（无版本号）在发布约 20 分钟后解析出陈旧 latest **0.0.4**；根因——本机 `~/.npmrc` 钉 npmmirror（pnpm 生效值），镜像同步滞后未含新版本；修复——立即 remove+残迹清扫，改**精确版本号** `add dsh-subagent-plus@0.2.0`；预防——发布日安装一律精确版本号，不把「装到哪个版本」交给镜像时滞。
- **安装成败以 integrity 对正源字节级终裁**：不看「装出来没报错」，看档案锁档 integrity 与 `registry.npmjs.org` 的 `dist.integrity` 逐字节一致（sha512 相等）——来源（正源/镜像转发）无关而内容有关，此门同防「装错版本」与「装对版本错内容」。
- **错误版本驻留生产树必须立即清除**：装错版本时生产树上就是错货，即使「马上就纠正」也先 remove+残迹清扫再重装——不为错误版本留任何生效窗口；残迹清扫本身的存在理由就是同版本 no-op 跳过（file: 与 registry 同号互装会静默不换）。
