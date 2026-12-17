# Gate D 生产重装证据(host-upgrade §6 · 2026-12-17)

生产环境:`desktop` profile(用户日常桌面客户端);宿主 0.3.0-rc.1;桌面应用运行中(PID 45360)。

| 步 | 断言 | 结果 | 证据 |
| --- | --- | --- | --- |
| D1 生产换装 | remove 0.0.4 → add 0.0.5 成功 | ✅ | `+ dsh-subagent-plus 0.0.5`(pnpm 11.28.5);`~/.dsh/profiles/desktop/package.json` → `file:…dsh-subagent-plus-0.0.5.tgz`;回滚件 0.0.4 tgz 在档(dist-artifacts) |
| D2 持久化回读 | 用户配置在换装后无损 | ✅ | `~/.dsh/profiles/desktop/cordis.patch.yml` 插件行配置完整:`enabled: true`/`provider: sz`/`model: Qwen3.8-27B-FP8`/`strategy: round-robin`/候选 `priority` 列表(sz/hh 两行)/`failOpen` 等——包层换装不触 profile 层,设计内无损 |
| D1' 组合断言 | CLI dump 断言 | **不适用(Electron 独占)** | `dsh --profile desktop --dump-config` 拒答:`error: profile "desktop" is managed exclusively by the Electron application`——桌面组合面在 Electron 应用内组装,CLI 不可 dump;沙箱侧已用 web 模板 profile(`--from-default-profile web`)闭合等价断言(gate-c-evidence.md 注记①:行在+patch disabled 生效+零 not-found)。桌面组合装载 0.0.5 须**重启桌面应用**(运行中进程不热重载) |
| D3 用户真机验收 | 设置页目录冒烟等 GUI 四件 | ⏳ **待人工**(本批终点门) | 验收清单见下 |

## D3 真机验收清单(交用户;重启桌面客户端后逐项核对)

> 前置:重启 DeepSeek Harness 桌面应用(装载 0.0.5;运行中进程不热重载)。

1. **设置卡目录恢复**:打开「设置 → 子 Agent 增强」——「模型目录加载失败,模型下拉暂不可用」红横幅**消失**;「候选模型清单」两条候选(`sz · Qwen3.8-27B-FP8`、`hh · Qwen3.8-27B-FP8`)不再显示「当前不可用(目录中不存在)」(若个别适配器真下线属正常降级,与横幅同现才是 bug)。
2. **模型下拉可选**:候选行/新增行的模型下拉能列出宿主目录模型;选择并保存热生效(无需重启)。
3. **路由功能冒烟**:委派一个子代理(如让 lead 派发任务),验证策略路由生效——round-robin 下连续子代理在 sz/hh 间轮转,transcript 出现中文单行策略通知(折叠行形态)。
4. **开关对称**:插件页关闭 dsh-subagent-plus → 官方 subagent 设置页恢复可见;重新开启 → 插件页回归。
5. **持久化**:重启后上述配置(sz/hh 候选、round-robin、运行限制 1/2)全部保持。

验收通过 → 本批收口(发布批另裁:版本门→发布门→tag);任一项不符 → 回滚通道:`plugin add …0.0.4.tgz` 重启即回 0.0.4(回滚件在档),并回报现象供根因排查。
