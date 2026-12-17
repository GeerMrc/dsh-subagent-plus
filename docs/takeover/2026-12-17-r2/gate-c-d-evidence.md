# Gate C′/D′ 证据(第二轮 · 2026-12-17-r2)

## Gate C′ 沙箱实证(隔离 DSH_HOME `/tmp/dsmp-r2-sandbox.yf99LP`,用毕即删)

| 断言 | 结果 | 证据 |
| --- | --- | --- |
| C′1 装入 | ✅ | `plugin --profile web-smoke add …0.1.0.tgz`(pnpm 11.28.5,web 模板组合基线 `ui-settings-subagent` 2 处命中) |
| C′2 挂载+接管 | ✅ | dump:`- id: dsh-subagent-plus` 行组在;`ui-settings-subagent` **被 patch `disabled: true`**;warning/skipping 计数 **0** |
| C′3 徽章面从 bundle 根除 | ✅ | 最终 tarball `lib/client.js` grep `conversation.input.right` **0** 命中(首次扫描 7 处命中全为注释——含 1 处过时镜像注释,已清 `346532a` 并重打包复验);代码级残留为零 |
| C′4 卸装对称 | ✅ | remove → `dsh-subagent-plus` 计 0;re-add 最终包 → 行组恢复(1) |
| C′5 泄漏三查 | ✅ | 沙箱 home 删除确认(`SANDBOX_GONE`);真实家目录 before/after diff 空(`REAL_HOME_CLEAN`);守卫过程执行 |

## Gate D′ 生产换装(desktop profile)

| 断言 | 结果 | 证据 |
| --- | --- | --- |
| D′1 换装 0.0.5 → **0.1.0** | ✅ | remove→add,`package.json` → `file:…0.1.0.tgz`;回滚件 0.0.5/0.0.4 tgz 在档 |
| D′2 持久化无损 | ✅ | profile patch 插件行配置完整(enabled/sz/Qwen3.8-27B-FP8/round-robin/sz+hh 候选 medium/limits 等) |
| D′3 真机验收 | ⏳ **待用户**(批次终点门) | 清单见下;**重启桌面客户端后生效** |

## D′3 真机验收清单(交用户)

> 前置:**重启 DeepSeek Harness 桌面客户端**(运行中进程不热重载)。

1. **徽章消失**:子代理输入栏仅剩官方模型选择器一个模型单元——不再有橙色 `sz/Qwen3.8-27B-FP8` 徽标(截图 1 的双显示应消除)。
2. **effort 修复直验(关键项,注意预期)**:
   - 派一个**非关键词命名**的子代理(如 `worker-1`/`helper`——**避开 test/qa/review/dev 等词**)→ round-robin 下官方选择器应显示 **Medium**(配置档位生效);
   - **设计内**:名字含 `test`/`qa` 的子代理(如 `test-responder`)仍将显示**显式 Low**——这是派生模板的质量分层(快速验证族跑最低档,ADR 0013/0014),**非缺陷**;若不想要此分层:设置卡「Team(角色关键词→路由)」编辑任一行物化为自定义、或关闭「默认映射」,或改子代理命名习惯。
3. **详情卡标准化**:插件页 → dsh-subagent-plus 详情——应见完整结构:定位句(与列表描述措辞不同)/它做什么 4 条(无徽章条)/设置与使用段/关闭与兼容段/尾行仓库链接;**同屏三处逐字重复的观感应消解**。
4. **持久化**:重启后候选/策略/运行限制配置全保持。
5. **开关对称**:插件页关闭 → 官方 subagent 设置页恢复;重开 → 插件页回归。

验收通过 → 回复确认,本批收口(E′ 复盘沉淀 + 发布另裁);任一项不符 → 回报现象,回滚通道:`dsh plugin --profile desktop add …0.0.5.tgz` + 重启即回。
