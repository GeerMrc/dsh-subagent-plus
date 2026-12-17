# ⑤ 风险登记(阶段 4 · 2026-12-17)

| # | 面 | 风险/发现 | 级 | 证据(命令/输出) | 验证方式 / 处置 |
| --- | --- | --- | --- | --- | --- |
| K1 | 测试基线 | 唯一红项 `client-boundary.spec.ts` 读 `lib/client.js`——**结构性接线类**「测试需先 build」;非缺陷(v0.0.4 发布日 CI 同款失败,HEAD e719ac1 已修 CI 门序 build-before-test) | 结构特性 | 克隆态 test 376/377 → build 后 377/377 全绿(2026-12-17 基线) | 记档不整改;B9 门序按 typecheck→build→test 串行 |
| K2 | 历史密钥 | 零命中 | — | `scan-secrets.mjs --root` exit 0(1042 blobs) | 无处置 |
| K3 | 大文件 | 零命中(>5MB 无) | — | `git cat-file --batch-check` awk 过滤空输出 | 无处置 |
| K4 | 空 catch | ×2(index.ts:622/662)——均带降级语义注释(「Degrade silently; the child keeps…」),ADR 0010 d2「选择失败不回滚创建」硬要求的设计内形态 | P3 | 读码 :615-625/:655-665 | 维持现状(注释齐、语义正当);非本批白名单面 |
| K5 | TODO/FIXME | src/ 零命中 | — | 初筛 debt 组零输出 | 无处置 |
| K6 | TS 构建链 | typecheck 基线绿(exit 0,双 tsconfig:根+client)——0.2.1-rc.3 devDeps 下 | — | 克隆仓 `pnpm typecheck` 2026-12-17 | B4 迁移后复跑对照(预期暴露面见 breakage.md 复核项 #7) |
| K7 | 断代-准入 | **stable 0.3.0 发布当日整包拒装定时炸弹**(形态 B 到期);当前 rc.1 宿主可装但目录断裂 | P0 | breakage.md #2 | B2 整改;整改完成前**禁发版** |
| K8 | 断代-增量 | rc.2/rc.3 新断代 5 条均不命中(2026-12-17 npm 面核对) | 已核销 | `npm pack @deepseek-ai/dsh@0.3.0-rc.3` 解包 upgrade-guide diff | 若后续 rc.4+ 发布,收口前重跑增量核对 |
| K9 | 环境 | shell node v20.18.3 < pnpm@11.7.0 要求 ≥22.13(`ERR_UNKNOWN_BUILTIN_MODULE`)——本地跑测试需宿主内嵌 node v24.22.3 PATH 前插;CI 不涉及(workflow 自带 node) | 环境注记 | `node --version` + pnpm 启动报错实测 | 本地执行统一用宿主 node;记 dont-do(E1) |
| K10 | 技术债在档 | CHANGELOG :119 三项挂账(DOM 渲染测试/命名预设集/L1 远程 KB 同步)——如实挂账非失真 | 挂账 | CHANGELOG 读档 | 维持挂账,非本批面 |
| K11 | 目录 RPC 单点 | `modelCatalog` 出现在零个测试文件(审计核)——断言覆盖缺口正是 G1 断代盲区来源 | P1(批内补) | `grep modelCatalog tests/` 空 | B6 port 级断言补齐(双通道各态+事件接线) |
| K12 | 孤儿版本 | npm 历史孤儿版 `0.3.0`(2026-10-28 误发,ADR 0004)与 `0.0.0-stage` 在档不可撤 | 已裁定在案 | npm versions;ADR 0004 | 无处置(版本门撞号核对照常执行) |
