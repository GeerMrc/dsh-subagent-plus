# ② 项目概况(阶段 1 · 接管审核 2026-12-17)

<!-- 来源命令写在每行末尾;机械项直接抄初筛输出 -->

- 项目名 / 包名 / 版本:`dsh-subagent-plus@0.0.4`(仓目录名 dsh-subagent-model-pin 为历史名,包名/三腿身份均为 dsh-subagent-plus)`<!-- package.json name@version -->`
- dsh CLI 入口:`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`(存在,绝对路径调用)`<!-- takeover-review 第 0 步表取得命令 -->`
- 宿主版本 / 能否安装:**0.3.0-rc.1(CLI 实测)** / **rc 宿主可装**(peer `>=0.2.0-rc.1 <0.3.0` 显式区间,prerelease 参与匹配放行 rc;**stable 0.3.0 发布当日即拒装**——形态 B「显式区间到期型」,host-upgrade §3)`<!-- <dsh> --version;初筛 compat 组 -->`
- 测试基线:**通过 377 / 失败 0 / 耗时 1.8s**(先 build 后);归因:**结构性接线类 ×1**「测试需先 build」——`client-boundary.spec.ts:58` 读 `lib/client.js` 构建产物,克隆态无产物即红,`pnpm build` 后全绿;仓自述(HEAD e719ac1 提交)含「build 先于 test」证据,CI 门序已修,记结构特性非缺陷。环境错配处置:shell node v20.18.3 < pnpm@11.7.0 要求 ≥22.13,以宿主内嵌 node v24.22.3(PATH 前插)跑通`<!-- 全新 clone + pnpm install --frozen-lockfile + pnpm test -->`
- 入口与形态:`main lib/index.js` / `exports["."]`→lib/index.js;**function 形态**(named export apply/Config/inject 走 ctx.inject 惰性)`<!-- main/exports["."];function/object/class -->`
- 能力面:插件页详细介绍 **有**(locale/{zh,en}.json meta.detail → docs/plugin-page.*.md);设置页设置表单 **有**(configForms.get 双 ns + settings.section 槽 order 17);通用 UI 注入 **有**(conversation.input.right 徽标槽)`<!-- locale/、configForms、slots -->`
- 技能基线自检:宿主实测 **0.3.0-rc.1** / 生态 dist-tags 快照 **latest/next=0.3.0-rc.3, alpha=0.3.0-alpha.1**(2026-12-17 实查)/ 走-拦判定 **走**(宿主实测 ≤ 基线上界 0.3.0-rc.1,基线适用,无强制 MAINTENANCE 复核)`<!-- takeover-review 第 0 步表 -->`
- 基线三态:**跨线(适配型接管)**——目标宿主 0.3.0 线 > 仓 devDeps 钉的 0.2.1-rc.3 线;断代条目命中(models-remote 等,见 `docs/upgrade/2026-12-17-breakage.md`);用户裁定走 A 适配新线(takeover-review 阶段 6,ruling-record)`<!-- takeover-review 第 0 步三态分流表 -->`
- 发布自动化:`.github/workflows/{ci.yml, release.yml}`(v0.0.4 轮已修 build-before-test 门序;release.yml = OIDC trusted-publisher 链)`<!-- .github/workflows/ 清单 + 触发器 -->`
- 三仓版本线:本地 **0.0.4** / tag **v0.0.4→e719ac1**(=origin/main=HEAD,已推)/ npm **0.0.4(latest)**——三方一致;另在档:历史孤儿版 `0.3.0`(2026-10-28 误发,ADR 0004 裁定回归 0.0.x 线,npm 侧不可撤)、`0.0.0-stage`(stage 期占位);**0.0.5 未占用**`<!-- git tag -l; npm view <pkg> versions --registry https://registry.npmjs.org -->`
- 初筛 findings 计数:P0 **0** / P1 **0** / P2 **3**(devDeps 钉旧线 / 缺独立 typecheck:client 脚本 / react 18 类型面)/ P3 **1**(空 catch ×2)/ review **6**(locale 文案对账 / 入口无静态 inject 列表 / lockfile specifier 漂移 ×1 / pre-step 污染确认 / 无 engines.dsh)+ **断代面独立节**(models-remote P0 ×1、失效事件族 P1 ×1——人工面核出,初筛 migration 组未覆盖 RPC 面,见 breakage.md)`<!-- legacy-diagnose --host 0.3.0-rc.1 -->`
- 历史密钥:**零命中**(1042 blobs 全史扫描)`<!-- scan-secrets.mjs --root -->`
- 克隆源面:`git remote -v` = origin https://github.com/GeerMrc/dsh-subagent-plus.git(真 GitHub 远端,非本地伪造)`<!-- 克隆规程第 ① 步 -->`
