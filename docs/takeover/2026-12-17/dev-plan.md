# ⑦ 接管开发计划(阶段 7 · 2026-12-17)

输入:`ruling-record.md`(五裁定全落)+ ⑥ 报告缺口清单(G1-G6 + F1/F2 修正吸收)。分支:`fix/host-0.3.0-catalog-adaptation`(基于 main @ e719ac1)。本批全部为**整改**任务(无新能力段——新能力另立 SPEC 门)。

## 任务表(每项 = 描述 / 验收 / 依赖 / 类型 / 裁定引用)

| ID | 描述 | 验收 | 依赖 | 类型 | 裁定 |
| --- | --- | --- | --- | --- | --- |
| B0 | 开分支 `fix/host-0.3.0-catalog-adaptation`;提交审核产出(docs/takeover/ + docs/upgrade/ 为首批提交) | `git status` 净;分支存在;main 未动 | — | 整改 | 白名单 |
| B1 | **目录 RPC 双通道迁移**(G1+K11+F1+F2):`src/client/index.ts` CatalogPort 适配——① `load()` **每次调用内** `ctx.get('remote.models')` feature-detect(A8 实证合法;防装配顺序假阴性)② 检出 → `catalog()` 新信封 `{ok, value:{groups, failures}}`/`{ok:false, error:{code,message}}`;未检出 → 旧 `remote.session.modelCatalog()`(现有 cast 保留)③ **属性链禁令**:插件代码禁写 `ctx.remote.models`(未静态 inject 抛 `cannot get property … without inject`,A8 实证)④ **三失效事件无条件注册**(F2 更正:`$on` 无键校验,0.2.x 上为无害死监听;credentials/* 在 0.2.1-rc.3 allowlist 已存在):`llm/models-updated`、`credentials/record-updated`、`credentials/reference-updated` 走 `ctx.remote.$on` | typecheck 绿;新通道优先/旧通道回落语义可测;`grep -n "ctx.remote.models" src/` 零命中(禁令) | B0 | 整改 | 裁定 2/A8-F1/F2 |
| B2 | **准入双声明同笔**(G2):peer `@deepseek-ai/dsh-llm` 上界 `<0.3.0`→`<0.4.0`;新增 `engines.dsh: ">=0.2.0-rc.1 <0.4.0"`(与 peer 同值);`docs/plugin-page.{zh,en}.md` 兼容句同笔(双 0.x 标记:插件 `v` 前缀、宿主带限定词) | `node -e semver` 双值断言:0.3.0-rc.1 与 stable 0.3.0 均满足新区间;卡文案与 peer 对账 | B0 | 整改 | 裁定 1/2 |
| B3 | **devDeps 对齐**(G3/G4)+ G5 拆名:13 个 `@deepseek-ai/dsh-*` → `0.3.0-rc.1`;react/react-dom `^19.3.1`、`@types/react(-dom) ~19.3`(照官方 react-19 条目);cordis devDep 核对新线 vendored 4.2.0 值;scripts 补 `typecheck:client`(从 typecheck 拆出 client 步,原 typecheck 保持双跑或拆分自洽——与仓内门序一致);`pnpm install` 刷新 lockfile | `pnpm install` 绿;lockfile 更新;`pnpm run typecheck:client` 可调 | B2 | 整改 | 裁定 1/G5(裁定 5) |
| B4 | **typecheck 暴露面机械迁移**:B3 后 `pnpm typecheck` 红项逐条对照 upgrade-guide 改写(预期面:React 19 类型收紧/客户端包类型变动;断代表复核项 #7 之外的新命中如实入 breakage.md) | typecheck 双 tsconfig exit 0 | B3 | 整改 | 裁定 1 |
| B5 | **build 绿**:tsc emit + tsdown client;React 保持 external(现状已对,勿动);client-boundary.spec 双扫 | `pnpm build` 产物全;boundary 双扫绿 | B4 | 整改 | — |
| B6 | **测试补齐**(K11):port 级断言——新通道成功信封/新通道 `{ok:false,error}`→横幅/旧通道回落成功/旧通道失败→横幅/`remote.models` 缺席回落/三事件逐个触发 refreshCatalog/装配顺序无关性(load() 内检测);现有 78 controller 用例经 CatalogPort 隔离预期低改动 | `pnpm test` 全绿;新增用例覆盖上列各态 | B1 | 整改 | 裁定 2 |
| B7 | **门序绿**:`pnpm typecheck && pnpm build && pnpm test` 串行 | 三步全绿,exit 0 | B1-B6 | 整改 | — |
| B8 | **文档四要素+对账**:CHANGELOG 0.0.5 条目(现象:0.3.0-rc.1 目录横幅+候选全不可用+stable 0.3.0 拒装炸弹/根因:models-remote 断代+peer 到期+devDeps 滞留/修复:B1-B3/预防:宿主升线先跑 upgrade-guide 索引法+devDeps 随发版对齐);docs/upgrade.md §3 对齐实况;strategy.md §五如有目录通道相关限制更新;README 双语+卡文案兼容句;**不改 peer 区间文案以外的能力声明**(对账 12/12 已核) | CHANGELOG 顶条 = package.json 0.0.5;文档与实现对账零失真 | B7 | 整改 | 裁定 3 |
| B9 | **整改终态门四步**:① 初筛归零复跑(`legacy-diagnose.mjs --host 0.3.0-rc.1` exit 0 + G1-G6 逐条核销台账:已修/有意偏离〔R1 惰性 inject 有核验记录〕/挂账〔K4/F3/K10〕)② 补装验证空集注记(本批无补装件)③ 门序绿 ④ 工作树干净+lockfile 提交;→ 独立 Agent 审核四步证据+核销台账(红项退回) | 四步证据落 ruling-record「整改终态达成」;独立审核「通过」 | B8 | 整改 | 全裁定 |
| C1-C4 | **沙箱实证**(Gate C):pack → `<dsh> plugin --profile smoke add` 装入成功 → `--dump-config` 断言行在+无 warning → 设置页目录冒烟(红横幅消失/候选 available/下拉可选/保存热生效)→ 开关对称(禁用→官方页恢复 dump 对照)→ 泄漏三查+清理 → 独立审核 | 截图 bug 修复真机前实证;沙箱 home 净 | B9 | 验证 | 裁定 1/4 |
| D1-D3 | **生产重装+真机验收门**(Gate D):生产 profile remove→add 新 tarball → 目录绿+候选 available+委派路由 notice 实测 → 持久化回读 → **交用户真机验收清单;验收通过本批收口;发布另裁** | 用户验收确认(不可跳) | C | 验证 | 裁定 4 |
| E1-E3 | **复盘沉淀**(Gate E):dont-do.md 四要素两条(断代先读 upgrade-guide 索引/本地 node-pnpm 环境错配 K9);交叉终检(独立 Agent:完成度/技术债/遗漏);新线核验事实报技能维护者回填 | dont-do 新条目在档;终检报告出 | D3 | 治理 | — |

## 派工单元

每任务一份 task-brief(①)于开工前落 `docs/takeover/2026-12-17/task-brief-<ID>.md`(目标/前置/验收/裁定引用);一验收一销。

## 禁令(本批)

- 禁推 tag / 禁 npm publish / 禁改 `.github/workflows/`(裁定 4)
- 禁写 `ctx.remote.models` 属性链(A8 实证;B1 验收含 grep)
- 禁动 `cordis.patch.yml` 与 host 半区(白名单外)
- 禁把 F3 provider-managed 守卫顺手改(挂账项,白名单外)
