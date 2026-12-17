# ⑥ 接管审核报告(阶段 5 · 2026-12-17)

- 对象仓:`/Volumes/IPFSJK/Zcode/dsh-subagent-model-pin`(包 `dsh-subagent-plus@0.0.4`,分支 main @ e719ac1,树净)
- 审核会话标识:执行 = ZCode sess_868170a5(dsh-subagent-plus 接管会话);三路探索 = 独立 Explore agents(插件仓审计 / 上游断代索引 0.2.1-rc.3→0.3.0-rc.1 / 官方 0.3.0-rc.1 契约对照面);交叉验证 = 独立 Agent(A8,见末节)
- 输入档案:`docs/takeover/2026-12-17/{project-profile.md ②, feature-status.md ③, compliance-gaps.md ④, risk-register.md ⑤}` + `docs/upgrade/2026-12-17-breakage.md`(断代面独立节)

## 一、审核结论(一句话)

插件仓治理健康(三腿一致、测试 377 绿、密钥零、文档对账 12/12),但**从未适配 0.3.0 宿主线**:截图 bug(`模型目录加载失败`/候选全不可用)根因为官方 `models-remote` 断代(v0.2.3-alpha.3 移除 `remote.session.modelCatalog`),叠加 peer 上界 `<0.3.0` 到期炸弹与 devDeps/react18 类型面滞留——**接管架构无需重构,收敛为 P0×3 + P1×1 的窄面迁移**(全部落在客户端目录通道 + 准入声明 + 类型面;host 路由引擎逐符号核验零断裂)。

## 二、差距汇总(全部清单)

### 整改面(详情见 ④/⑤/breakage.md)

| ID | 缺口 | 级 | 处置(B 批) |
| --- | --- | --- | --- |
| G1 | models-remote RPC 断裂(截图 bug 直接根因;`src/client/index.ts:86-94`) | P0 | B1 双通道迁移 + B6 port 级断言补齐(K11) |
| G2 | peer 上界 `<0.3.0` 到期(stable 当日拒装)+ 无 engines.dsh | P0 | B2 双声明同笔 `>=0.2.0-rc.1 <0.4.0` + 卡文案联动 |
| G3 | devDeps 全系钉 0.2.1-rc.3(13 包)< 目标线 | P0(批内)/P2(初筛) | B3 对齐 0.3.0-rc.1 |
| G4 | react18 类型面 < 宿主 React 19.3 运行面 | P0(批内)/P2(初筛) | B3 同笔(react ^19.3.1 + @types ~19.3) |
| G5 | 缺独立 `typecheck:client` 脚本名(client 步已含未拆名) | P2 | B 批补拆名(标准化,--if-present 调用面) |
| G6 | 目录失效事件族缺 3(llm/models-updated、credentials/record-updated、credentials/reference-updated) | P1 | B1 同笔(仅新通道检出时注册) |

### 已核实记录(非缺口,review 项)

R1 无静态 inject(惰性合法+设计选择)/ R2 pre-step 无污染(notice 独立消息)/ R3 locale 对账过 / R4 lockfile specifier 漂移 resolved 一致(B3 刷新核销)/ K4 空 catch ×2(注释齐、ADR 0010 d2 语义正当)/ K9 本地 node-pnpm 环境错配(宿主 node 绕过,记 dont-do)。

### 复核项(断代表不命中)

官方 allowlist live-setting 化(默认关,不干扰接管)/ pi-ai 目录 id 增删(候选自配,降级呈现即设计)/ 7 组链式断代逐条扫描无命中(host seam 逐符号健在)/ rc.2+rc.3 增量 5 条均不命中 / K10 三项技术债如实挂账 / K12 孤儿版 0.3.0 在案(ADR 0004)。

## 三、待用户裁定项(阶段 6 输入)

> 用户已于 2026-12-17 计划批准时逐项裁定(AskUserQuestion 三答 + 计划获批),A9 落 ruling-record 追认。

| # | 裁定项 | 选项 | 用户结论 | 依据 |
| --- | --- | --- | --- | --- |
| 1 | 目标宿主三态 | A 适配新线 / B 锁旧线 / C 豁免过渡 | **A 适配 0.3.0 线** | 截图 bug 实锤 + 宿主已升级(0.3.0-rc.1);B 弃新线与用户诉求相悖;C 非修复(host-upgrade §5) |
| 2 | 兼容范围 | 宽面双通道(0.2.x+0.3.x 全线)/ 收窄 0.3.0 线 | **宽面双通道**(peer+engines `>=0.2.0-rc.1 <0.4.0`,feature-detect 双 RPC) | 保 0.2.x 存量用户;代价 = 1 兜底分支+双套信封断言 |
| 3 | 本批范围与版本位 | 纯适配修复批 0.0.5(patch)/ 适配+增强批 0.1.0(minor) | **纯适配修复批 0.0.5** | versioning §1b 判据:机械迁移不升 minor;新能力另立 SPEC 批 |
| 4 | 批次终点 | 止于真机验收门(发布另裁)/ 一路走到 npm 发版 | **止于真机验收门** | 仓 AGENTS.md 最高优先级「人工真机验收门」;tag 推送=发布动作 |
| 5 | G5 治理小项 | 顺带补拆名 / 挂账 | **顺带补**(归入已批计划「审核缺口整改」语义) | 机械标准化,零行为改动,CI --if-present 调用面 |

## 四、整改开发计划摘要(阶段 7 全文另落 dev-plan.md)

分支 `fix/host-0.3.0-catalog-adaptation`(main 不动):B1 目录 RPC 双通道+事件族 → B2 准入双声明同笔 → B3 devDeps/React19 对齐 → B4 typecheck 暴露面机械迁移 → B5-B7 build/测试/门序 → B8 CHANGELOG 四要素+文档对账 → B9 终态门四步 → Gate C 沙箱四步实证 → Gate D 生产重装+真机验收 → Gate E 复盘沉淀。

## 五、交叉验证结论(A8 独立 Agent · 2026-12-17 完成)

- **「可交裁定」**——阶段 1-4 清单作为下界成立:无遗漏断代面(P0×3+P1×1 收敛正确;rc.2/rc.3 增量 5 条解包核实不命中;host 半区 8 seam 抽检健在,「host 半区零改动」结论成立)、无曲解根因、无擅自升降级。
- **下界核对 1-7 全通过**:① models-remote 断代与信封主张逐行核验(含 0.3.0-rc.1 上游 `grep modelCatalog packages/api` 零命中)② 准入 semver 双值实测(旧区间收 rc.1 拒 stable;新区间全线覆盖)③ React external 核实——运行面不受影响,纯类型面,双轨评级诚实 ④ 事件族缺口确认(credentials/* 在 0.2.1-rc.3 allowlist 已存在)⑤ host seam 8/8 ⑥ 三腿四腿一致+分发面 ⑦ 定级公允(G5 边界可辩,不构成违规)。
- **设计裁定点(vendored cordis 4.2.0 可执行实证)**:`ctx.remote.models` 属性链在未静态 inject 的纤维里抛 `cannot get property … without inject`;`ctx.get('remote.models')` 无需 inject 即得并可直调。官方消费者静态 inject 因随宿主同船可硬依赖;本插件 peer 下界 0.2.0-rc.1(彼时命名空间不存在)→ **静态 inject 判错**(会把 0.2.x 上「目录降级」劣化为「整个 client 半区永不激活」,与宽面双通道裁定相悖),**lazy ctx.get 判对**。
- **非阻断修正 ×2(随 B1 同笔吸收)**:**F1** — `ctx.get('remote.models')` 检测时机下沉到 `CatalogPort.load()` 每次调用内(防 dsh-api-remotes 装配顺序变化致假阴性;今日顺序成立但属他包实现非契约);dev-plan 写明 `ctx.remote.models` 属性链禁令。**F2** — G6 三事件改**无条件注册**:`$on` 无运行时键校验(0.2.x 上 `llm/models-updated` 为无害死监听不抛错),且 credentials/* 两键 0.2.1-rc.3 allowlist 已存在——原「仅新通道检出时注册」反而丢 0.2.x 凭据变更刷新平价;处置理由中的事实错误已在 dev-plan 更正。
- **清单外注记**:F3(provider-managed 守卫存量边角,双线同形,挂账非本批)/ F6(CatalogGroup wire 缺 `model.badge` 纯展示字段,忽略无碍;dsh.client.inject 无需为 remote.models 增项)/ F4(树净=无已跟踪改动;0.0.5 四方一致前置成立)/ F5(release 链与裁定 4 自洽)。
- 审核会话标识:ZCode 独立 Agent(A8),全只读,未触两仓源码。
