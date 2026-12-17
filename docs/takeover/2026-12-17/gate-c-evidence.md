# Gate C 沙箱实证证据(host-upgrade §5 · 2026-12-17)

环境:已装宿主 CLI `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`(**0.3.0-rc.1**);被测包 `dist-artifacts/dsh-subagent-plus-0.0.5.tgz`(153,493 bytes;回滚件 0.0.4 tgz 在档)。

| 步 | 断言 | 结果 | 证据 |
| --- | --- | --- | --- |
| C1 装入 | 隔离 DSH_HOME(`mktemp /tmp/dsmp-sandbox-home.NjcUQ5`,单调用 export+空值守卫)下 `plugin --profile smoke add <tarball>` 成功 | ✅ | pnpm 11.28.5 `+ dsh-subagent-plus 0.0.5`,Done in 335ms——engines.dsh/peer 新区间 `>=0.2.0-rc.1 <0.4.0` 在 0.3.0-rc.1 宿主上放行(旧 `<0.3.0` 上界对 stable 0.3.0 的拒装炸弹就此拆除) |
| C2 挂载断言 | `--dump-config` 插件行组存在;boot 无 `dsh: warning`/`skipping profile bundle` | ✅ | `/tmp/dsmp-dump1.txt`:`# == dsh-subagent-plus` + `- id: dsh-subagent-plus` 行组在;warning/skipping 计数 0。**注记**:stderr 有一行 `dsh: [dsh-subagent-plus] patch: entry "ui-settings-subagent" not found`——headless 组合树语境产物(该行为 web client 行,官方 web-app `cordis.patch.yml:576-577` 实存;headless 树无 web 行,patch 的 disabled 目标缺席;**非 `dsh: warning:` 前缀,无功能后果**;takeover-review 树行差注记同款形态) |
| C3 卸装对称 | remove → 行组消失;re-add → 行组恢复且树本体与首次一致 | ✅ | dump2 `dsh-subagent-plus` 命中 **0**(remove 后);dump3 命中恢复;`diff dump1 dump3` 唯一差异 = dump1 的 stderr 诊断行(tee 捕获)vs dump3 的 `2>/dev/null`——**组合树本体 byte-identical** |
| C4 泄漏三查 | ① DSH_HOME 空值守卫 ② 真实家目录快照对表 ③ 沙箱清理 | ✅ | ① 开工 `: "${DSH_HOME:?unset}"` 守卫(后继调用触发,证明生效);② `~/.dsh/profiles/` before/after diff **空**(desktop/headless/web/node_modules 零新增);③ `/tmp/dsmp-sandbox-home.NjcUQ5` 删除确认(`SANDBOX_GONE_CONFIRMED`) |
| GUI 目录冒烟 | 设置页目录加载成功/候选 available | **归 Gate D** | 沙箱 smoke profile 为 headless 组合(无 web client 行,dump1 树证),设置页是 web 表面,headless 下无渲染面——GUI 冒烟须在用户桌面客户端(desktop profile)实测;此形态经 Gate C 独立审核裁定的迁移合法性见审核报告 |

## Gate C 独立审核结论

**通过(带注记)**——2026-12-17 独立 Agent 只读复核:文件类声明逐条复现(dump 命中计数 4→0→3、diff 唯一行差异、字节/版本/行号全对上),无造假无夸大;「headless 语境产物」定性成立(发射源 `vendor/include/src/patch.ts:155` warn 后**继续组合**;`dsh: warning:` 前缀仅 plugin-manager 在缺 dsh.bundle/准入拒装时发出,本 dump 零命中);准入声明与检查器正本(`plugin-compatibility.ts:51-61`)逐字吻合,semver 独立演算:stable 0.3.0 × 新区间 true、× 旧区间 **false**(修复相关性成立)。两项注记:①web 组合面 dump 断言未做(零成本可补)②泄漏三查之①为过程声明无工件(规程固有,接受)。

### 注记①闭合(审核返回后当场补强,2026-12-17)

隔离 home 内 `--profile web-smoke --from-default-profile web` 组合 web 模板 → 基树 `ui-settings-subagent` 2 处命中 → 装入 0.0.5 tarball → dump 三断言全过:

- `- id: ui-settings-subagent`(:724-725)行在,且**被插件 patch 打上 `disabled: true`**(行 id 后两行内)——接管生效;
- **not-found 诊断 0**(web 组合上 patch 目标实存,headless 语境的诊断不出现);
- `# == dsh-subagent-plus` 行组挂载;
- 第二沙箱 home 用毕即删(`WEB_SANDBOX_GONE`),真实家目录保持零新增(`HOME_STILL_CLEAN`)。

**Gate C 收口:通过,注记①已闭合,注记②接受。**剩余 GUI 面(设置页目录冒烟/候选 available/下拉可选/保存热生效/官方页恢复对照)按计划归 Gate D 用户桌面实测。
