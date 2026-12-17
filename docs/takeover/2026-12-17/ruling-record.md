# 裁定记录(阶段 6 · 2026-12-17)

- 对象仓 / 裁定日:`/Volumes/IPFSJK/Zcode/dsh-subagent-model-pin`(dsh-subagent-plus)/ 2026-12-17
- 审核会话标识:执行 = ZCode sess_868170a5(接管会话);三路探索 = 独立 Explore ×3;交叉验证 = 独立 Agent A8(「可交裁定」,2026-12-17)
- 输入报告:`docs/takeover/2026-12-17/takeover-report.md`(⑥;待裁定项 5 条)
- 版本号:本批定 **0.0.5**——判据:versioning §1b「含机械性产品代码迁移(API 改名跟进、导入路径迁移),用户可感知行为不变」行 → **patch**;判据锚:用户可感知功能面不变(目录通道修复属恢复既有承诺能力,非新增)。数值巧合声明:0.0.5 与目标宿主线 0.3.0 无 major.minor 撞号,不触发 §5 第 9 项。历史占用声明:`git log --all` 与 CHANGELOG 全文查 0.0.5 零命中(npm 亦未发布,2026-12-17 实查),无重号。

| # | 裁定项 | 选项 A | 选项 B | 用户结论 | 依据 / 备注 |
| --- | --- | --- | --- | --- | --- |
| 1 | 目标宿主三态(takeover-review 阶段 6) | A 适配 0.3.0 线(双声明改线+P0 修复+host-upgrade 四步闭环) | B 锁旧线 / C 豁免过渡 | **A** | 宿主已升级 0.3.0-rc.1,截图 bug 实锤;B 与诉求相悖;C 非修复(计划批准时逐项确认,2026-12-17) |
| 2 | 兼容范围 | 宽面双通道(peer+engines `>=0.2.0-rc.1 <0.4.0`;client feature-detect 双 RPC) | 收窄 0.3.0 线 | **A(宽面双通道)** | 保 0.2.x 存量用户;A8 实证 lazy `ctx.get('remote.models')` 可行、静态 inject 判错(0.2.x 上整个 client 半区永不激活) |
| 3 | 本批范围与版本位 | 纯适配修复批 0.0.5(patch) | 适配+增强批 0.1.0(minor) | **A(0.0.5)** | §1b 机械迁移判 patch;新能力另立 SPEC 批 |
| 4 | 批次终点 | 止于真机验收门(发布另裁) | 一路走到 npm 发版 | **A(止于真机验收门)** | 仓 AGENTS.md 最高优先级「人工真机验收门」;tag 推送=发布动作,versioning §3 |
| 5 | G5 治理小项(缺独立 typecheck:client 脚本名) | 顺带补拆名 | 挂账 | **A(顺带补)** | 机械标准化零行为改动,归入已批计划「审核缺口整改」语义 |

## 只读纪律解除白名单(全部必裁项已有结论)

- `src/client/index.ts`、`src/client/settings-controller.ts`(G1/G6/F1/F2:目录 RPC 双通道+失效事件族);**伴生**:`src/client/catalog-load.ts`(新模块——loadCatalog 双通道逻辑提为独立可测单元,因果:B6 port 级断言需要模块面;typecheck 暴露的旧 RPC 类型面非重叠需结构化 thunk 边界,一并落此模块);`tests/client/catalog-load.spec.ts`(B6 新 spec)
- **伴生改动补记**(2026-12-17 B4 执行中发现):devDependencies 新增 `@deepseek-ai/dsh-credentials@0.3.0-rc.1`——因果:`credentials/record-updated`/`credentials/reference-updated` 事件声明在该包(`packages/credentials/credentials/src/types.ts:100`),无它则 cordis `Events` 映射缺声明、`$on` 类型面(TS2345)不可通过;属类型面完整性所需的真实声明依赖,仍在「devDeps 对齐 0.3.0-rc.1 线」(B3/裁定 1)的整改语义内。
- `tests/`(B6:port 级断言补齐;`tests/load.spec.ts` mock 类型面机械迁移 ×3)
- `package.json` + `pnpm-lock.yaml`(G2 peer/engines.dsh + G3/G4 devDeps + G5 scripts + version 0.0.5 bump;install 后刷新提交)
- `CHANGELOG.md`(0.0.5 条目四要素 + 裁定补记行)
- `docs/plugin-page.zh.md` / `docs/plugin-page.en.md`(B2 兼容句联动)
- `README.md` / `README.en.md` / `docs/upgrade.md` / `docs/strategy.md`(对账更新)
- `docs/dont-do.md`(E1 四要素沉淀)
- `docs/takeover/2026-12-17/`、`docs/upgrade/`(审核产出与后续证据落盘)
- **未列入(仍只读)**:`cordis.patch.yml`(三断言全绿,patch 不动)、`src/index.ts`/`strategy.ts`/`pin.ts`/其余 src host 半区(A8 证 seam 全健在)、`locale/*.json`(meta 三键不动)、`.github/workflows/`(release 链与裁定 4 自洽,本批不发版)、`scripts/`(无涉)
- git 面:main 不动;开 `fix/host-0.3.0-catalog-adaptation` 分支承载全部整改提交;**禁推 tag**(裁定 4)

## 豁免 revoke 计划

不适用(无 C 豁免态)。

## 维持现状/挂账项回写

takeover-report.md 对应行:K4 空 catch(P3,ADR 0010 d2 语义正当)——维持现状;K10 三项技术债——维持挂账;**F3 provider-managed 守卫**(A8 清单外,双线同形存量边角,`official-surfaces.ts:26-37` vs 官方 Config `'provider-managed'`)——**挂账**:责任方 = 本插件后续批次;回看节点 = 下次功能批 SPEC 或官方将该值设为默认时;本批不改(非断代面、改动涉合并卡守卫语义,超机械迁移判据)。

## 挂账项处置

F3 如上;K10 既有三项随批注记于 CHANGELOG。

## 整改终态达成

**达成(2026-12-17)**,四步证据:

1. **初筛归零**:`legacy-diagnose.mjs --root --host 0.3.0-rc.1` **exit 0**(ad6748a 后复跑);原 P2×3 全消除(devDeps 钉旧线 / react18 类型面 / 缺 typecheck:client 脚本名)。核销台账——**已修**:G1 双通道迁移(ec5ad26,catalog-load.ts+14 测试)/G2 双声明同笔(ec5ad26:engines.dsh `>=0.2.0-rc.1 <0.4.0`+peer 上界+卡文案 zh/en)/G3 devDeps 13 包→0.3.0-rc.1(ec5ad26)/G4 react 19.3 类型面(ec5ad26)/G5 typecheck:client 拆名(ec5ad26:package.json scripts)/G6 三事件无条件注册(ec5ad26:client/index.ts);R4 specifiers 漂移(ad6748a:schemastery 双声明删除——plugin-contract §4);**有意偏离**:R1 惰性 inject(④ compliance-gaps R1 核验记录在案)、K4 空 catch ×2(P3,ADR 0010 d2 语义正当、注释齐,裁定维持现状);**挂账**:F3 provider-managed 守卫(本记录挂账项)、K10 三项技术债(CHANGELOG :119 在档)。
2. **补装验证**:空集注记——本批无补装件(16 个测试文件/377 基线用例+契约测试全在档,无模板嫁接需求)。
3. **门序绿**:`pnpm typecheck && pnpm build && pnpm test` 串行全绿(2026-12-17:typecheck 双 tsconfig exit 0;build tsc+tsdown 产物全;test **391/391**——基线 377+新增 14)。
4. **工作树干净**:ad6748a 后 `git status --short` 净;pnpm-lock.yaml 随 ec5ad26 提交并同步(specifiers 零漂移,初筛机械证)。

版本状态注记:package.json/CHANGELOG = **0.0.5**(已 bump,判据见上);git tag 尚无 v0.0.5——**属裁定 4 预期内**(tag 推送=发布动作,禁于本批;发布批打 tag 时四方一致自明)。「tag v0.0.4 vs package.json 0.0.5」初筛 review 项据此核销为「待发版批」态而非缺口。 -->
