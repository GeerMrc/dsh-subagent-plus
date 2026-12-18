# AGENTS.md — 开发治理约定

本文件约束 dsh-subagent-plus 的日常开发、分支、版本与发布流程。

## 分支模型

- `main` = **可安装发布态**：任何时刻 checkout main 都应能 `pnpm run pack:artifact` 产出可安装 tarball。
- 日常开发在 `feat/<批次或主题>` 分支推进；修 bug 用 `fix/<主题>`。
- **合并需独立审核**：feature 分支完成后由独立上下文（独立 Agent 或人工）审核通过才合入 main，用真合并（`--no-ff`）保留分支历史。
- 提交信息 `<type>(<scope>): <summary>`（feat/fix/docs/polish/refactor/test/chore）；一个任务一个提交（红→绿→commit）。

## 版本策略

- 独立 semver 线，不跟随 DSH 宿主版本。
- **版本阶梯（ADR 0004，2026-12-17 二次修订）**：0.0.x 为历史基线；此后每轮**用户可感知批次**开下一条 minor 线（versioning §1b），线内 patch 号承载缺陷修复、UI 打磨与文档——第二轮（徽章退役）开 0.1.x，第五轮（子窗口面板分区）开 0.2.x。重大行为面扩展仍在 `docs/decisions/` 记录一条决策说明（轻量 ADR：背景/决策/影响）。
- **非功能性变更不 bump**：纯文档、注释、重构（测试全绿且行为不变）不动版本号。
- **版本推进经用户批准**（2026-10-29 指令，2026-12-17 修订）：bump 载于**经用户批准的轮次计划**（先例：第二轮 0.1.0 再编号裁定、第五轮 0.2.0 计划批复）；tag 推送与 npm 发布仍是独立门——人工实测门通过并明确同意后才进行，细节打磨轮不动版本号。
- **阶梯连续递增**（0.0.2 → … → 0.0.5 → 0.1.0 → 0.2.0 → …）；npm 上的 0.3.0 为误发孤儿包（ADR 0004），不属于本线，禁止在其上续号（0.3.x 形式禁止发布）。归档开发史的 0.1.0–0.2.5 从未上 npm（published-list 守卫锁定）。
- **阶梯守卫改动同笔**（2026-10-29 product-line 决策同款义务）：修改 `tests/manifest.spec.ts` 的阶梯/已发布断言或其内联说明时，断言、测试名与说明必须在**同一提交**内更新完毕，不留跨提交的红窗。
- 同版本号重打包陷阱：`file:`/tarball 循环开发中同版本换包会被 pnpm 跳过——重装删 `node_modules/<pkg>` 后 `pnpm install --force`（并 `pnpm store prune` 清缓存副本），并用 grep 安装产物内容确认。

## 发版流程

> **人工实测门（2026-10-29 用户指令，最高优先级）**：任何推送远端（main/tag/分支）或发布新版本之前，必须先由**用户本人完成本地实测验证**（web 端/桌面端实际跑过新功能与回归路径）并**明确同意**。技术四门与独立复查通过≠可发布；未经同意一律停在本地。

> **npm 发布通道（2026-11-02 定型，2026-11-06 起 OIDC 为主、终端为兜底，详见 [docs/dont-do.md](docs/dont-do.md) "npm 认证与删除"节）**：npmjs 写操作 = npm ≥ 11.7 ＋ 通行密钥浏览器审批，由**用户交互终端**执行（agent 无 TTY 环境必 EOTP 失败）；不建 bypass-2FA granular token；恢复码不能当 `--otp`；一切 npmjs 操作显式 `--registry https://registry.npmjs.org`；token 短时效——publish 报 E404 假象＝先 `npm whoami`、失效重新 `npm login`。失败重试须节制（连续敏感操作触发账号临时冻结）。CI 发布走 **trusted publishing（OIDC）**（v0.0.4 起，取代已删除的 NPM_TOKEN secret——bypass-2FA token 2027-01 失去发布资格）：workflow 需 `id-token: write`＋npm ≥ 11.5.1＋`repository.url` 与仓库精确一致；**npmjs.com 的 trusted publisher 绑定必须发布日当天建**（绑定后 2 天内未发生首次成功发布即过期），字段 owner=GeerMrc / repo=dsh-subagent-plus / workflow=release.yml / 开启 Allow npm publish。

1. 发版门：`pnpm run typecheck` + `pnpm test` + `pnpm run build` + `pnpm run pack:artifact` 全绿（CI 同款）。
2. **人工实测门**：把 tarball 交给用户装进本地实测环境（临时 profile 或桌面端），用户确认功能与回归通过并明示"同意发布"。
3. CHANGELOG 顶部加版本条目（日期标题、诚实标注含未达项）。
4. bump `package.json` version → 提交 → 打**附注 tag** `v<x.y.z>`（message 含定档说明：本轮内容与版本线理由）。
5. 推送 main → **单独推送 tag**（首批 workflow 落库与 tag 不同批，避免 GitHub 不触发）。
6. **发布日当天先建 OIDC 绑定**：npmjs.com → 包 Settings → Trusted publishing → 选 GitHub Actions，字段 owner=GeerMrc / repo=dsh-subagent-plus / workflow=release.yml / 开启 **Allow npm publish**（绑定后 2 天内未首发即过期，勿提前建）。
7. tag 推送 = 发布确认点：release workflow 自动跑同款四门 → GitHub Release（附 tgz）→ **npm publish（OIDC 信任发布，无 token）**。
8. **registry 三验**：`npm view dsh-subagent-plus versions` 含新版本且 `latest` 指向它；`dist.shasum` 与本地 tarball 逐字节一致；新旧 tarball 200。OIDC 发布失败时**人工兜底**＝用户终端 `npm publish ./dist-artifacts/dsh-subagent-plus-<ver>.tgz --registry https://registry.npmjs.org --access public`（npm ≥ 11.7＋Touch ID；发布物必须为 tag 树重打包产物——docs 随包发布，文档提交后必须重跑 `pnpm run pack:artifact`）。
9. 发布链失败恢复见 [docs/upgrade.md](docs/upgrade.md) §6。

## 本地开发纪律

- Node ≥22.19：agent shell 一律 nvm 绝对路径前缀（`~/.nvm/versions/node/v22.x/bin`）。
- 隔离 E2E：专用 profile + 专用端口 + 临时工作区，测后全清理（流程见 [docs/e2e-manual.md](docs/e2e-manual.md)）；生产 `~/.dsh/profiles/desktop` 改动必须先备份。
- 生产 profile 依赖优先走 npm 版本号；临时验证本地构建时才指向 `dist-artifacts/` 的 tarball（file:），仓库移动/清理后断供——重跑 pack 并重装。
- npm 首发前 `npm view <name>` 实测裸名可用性；被拒时走双名模式（见 dont-do）。

## 收尾六件套（每个交付批次）

1. 交付物（代码+测试+文档）；2. CHANGELOG；3. 负向教训沉淀（docs/dont-do.md 准入：踩坑→RCA→系统性确认）；4. 版本/分支动作合规；5. 独立审核结论留痕；6. 接力说明（未完成项/技术债/下一步）。
