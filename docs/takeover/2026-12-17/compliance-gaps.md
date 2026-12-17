# ④ 规范符合性缺口(阶段 3 · 2026-12-17)

机械初筛 `legacy-diagnose.mjs --root <仓> --host 0.3.0-rc.1`(exit 1)+ 人工半边补核。分级:P0/P1/P2/P3/review(初筛组 id 对应)。

## 整改面(进 dev-plan)

| # | 面 | 缺口 | 级 | 判定证据 | 处置 |
| --- | --- | --- | --- | --- | --- |
| G1 | migration(断代) | **models-remote RPC 断裂**:`remote.session.modelCatalog()` 在 0.3.0-rc.1 不存在 → 设置页目录横幅+候选全不可用(截图 bug) | **P0** | `src/client/index.ts:86-94`;官方 guide v0.2.3-alpha.3;breakage.md #1 | B1 双通道迁移 |
| G2 | migration(准入) | peer 上界 `<0.3.0` 到期(stable 0.3.0 当日拒装)+ 无 engines.dsh(0.3.0 线推荐形态缺失,准入回退 peers 判定) | **P0** | `package.json:64-67/:36-38`;host-upgrade §3 形态 B;breakage.md #2 | B2 双声明同笔 |
| G3 | compat | devDependencies 全系钉 0.2.1-rc.3 < 目标宿主 0.3.0-rc.1(13 个 @deepseek-ai/dsh-* 包)——typecheck 对着旧宿主校验 | **P2**(初筛)/**P0**(跨线批内,类型面断代:react-19-client-runtime 同笔) | 初筛 compat 组;breakage.md #3 | B3 devDeps 对齐 |
| G4 | migration(React 类型面) | react/react-dom `^18.3.x`、@types/react `^18.3.31` < 宿主 client runtime React 19.3 | **P2**(初筛)/**P0**(批内类型面) | `package.json:82-86`;react-19-client-runtime 条目 | B3 同笔 |
| G5 | engineering | 缺独立 `typecheck:client` 脚本名(client 步已含在 typecheck/build 内,未拆名)——补装 CI 的 `--if-present` 按名调用面 | P2 | 初筛 engineering 组;`package.json scripts`(typecheck 含 `tsc -p tsconfig.client.json` 但无独立名) | B 批补拆名 |
| G6 | migration(事件族) | 目录失效事件族不齐:缺 `llm/models-updated`、`credentials/record-updated`、`credentials/reference-updated` | P1 | `src/client/index.ts:110-112` vs 官方 5 事件面;breakage.md #4 | B1 同笔 |

## 已核实记录(review 项人工判定,非缺口)

| # | 初筛 review | 人工判定 |
| --- | --- | --- |
| R1 | entry 无静态 inject 列表(src/index.ts) | **合法形态且为设计选择**:host 半区零直接属性访问(全走 `ctx.get()` ×6 + `ctx.inject()` ×2,grep 核);Cordis 4 激活期强制仅管 `ctx.<service>` 属性访问;惰性注入=服务出现时回调,正是宽面兼容(0.2.x~0.3.0)所需语义。改静态列表会把「服务缺席降级」变「整体不激活」——语义劣化,不整改 |
| R2 | pre-step 处理器污染确认(index.ts:684) | **不污染**:`strategy.ts:907-1015` 通知构造器走 `createUserMessage` 独立追加消息(source.kind='dsh-subagent-plus/model-selection' 命名空间化、form:'notice'),不修改用户 content;五道门控(:684-697)全 false 返回原 decision |
| R3 | locale 文案对账 | **对上**:description 句与判定物 #1/2/3/4/8 逐条对应(feature-status);zh/en 编译期键位锁定(`Record<LocaleKey, string>` 双语字典 + key parity 测试在档) |
| R4 | lockfile specifier 漂移 ×1(schemastery "3.18.4" vs ">=3.18.4 <4") | **resolved 一致**(frozen-lockfile install 绿证实);B3 `pnpm install` 刷新 lockfile 时自然核销 |
| R5 | engines.dsh 缺失(同线信息行) | 跨线批升级为 **G2 整改项**(非信息行) |

## 契约核对表(人工半边全绿)

- **patch 双契约三断言**:① insert 信封存在 ✓(`- insert:` + `[{id, name}]`,name 逐字=包名)② disabled 仅 `ui-settings-subagent` ✓(唯一 disabled 行,纯编辑面;runtime 行 subagent/subagent-model-selection-settings/tool-subagent 均未禁,`takeover-patch.spec` 锁定)③ 三腿一致 ✓(insert name = package.json name = plugin name export = tsdown banner id,`manifest.spec` R-02 锁定)④ 钉序:单 insert 单 disabled,不适用。
- **注入三类违规**:① 非 `runtime-context` kind ✓ ② kind 命名空间化 `<plugin-id>/model-selection`,非冒充 ✓ ③ notice 独立消息,无气泡污染 ✓(R2)。
- **peer 双声明**:dsh-llm peer + devDep 副本双在档 ✓(range 上界问题归 G2);schemastery 独立依赖放 dependencies ✓(无双声明反模式)。
- **分发面**:files 逐文件白名单(P7 修复 3b61aa8 在档)+ exports 暴露 `./locale/*.json` ✓ + locale UTF-8 无 BOM、meta.detail 指向包内实文件 ✓(`package-meta` 断言)。
- **工程面**:client 四腿三有(exports["./client"] ✓ / dsh.client ✓ / build 含 client ✓ / typecheck 含 client ✓),缺独立脚本名(G5);CI 断言面匹配(有 client ✓)。
- **行为面四项**(人工静态半边;真机面在 Gate C/D):对称交还设计 ✓(patch 层禁用即交还+contract test);注入呈现 ✓(R2);控制器 apply() 层创建 ✓(SettingsSectionController 于 `client/index.ts:95`,非组件内——无 StrictMode 置灰陷阱);feature-detect ✓(agentModelOf 守卫+一次性 warn,PH6 测试)。
