> R9 整改清单独立审核原始件,agent 输出逐字归档(2026-12-18;批次压测 96 次源核验,四处修复设计经此修正后执行;冻结原始件,不再修改)。

All verification complete. Here is the independent review.

---

# R9 Remediation Plan — Independent Review

Baseline verified: plugin worktree at v0.2.0 (`package.json:3`, CHANGELOG top `v0.2.0` 2026-12-17), host sources at 0.3.0-rc.1 as claimed. The merged findings report's two P2 mechanisms both check out against host sources (details per batch).

## Batch verdicts

### A1 (H-F1 by-name failOpen gate) — SOUND, with 4 binding corrections

Mechanism confirmed on the host:
- `agents.create()` is awaited at `packages/subagent/subagent/src/manager.ts:1052/1055`; `this.resident.set(childId, activation)` runs only at `manager.ts:1095`, after creation returns.
- `namesOf` → `rootOf` (`manager.ts:524-536`) throws `UNAUTHORIZED` for a delegated agent not yet resident (`:533-534`) — so at `agent/created` time the plugin's `nameOf` catch (`src/index.ts:394-398`) swallows, `decideByName` misses, and the by-name registration check at `src/index.ts:472` never executes.
- The sync hook is real and effective: `agent/inbox/claimed` is emitted synchronously inside `inbox.claim()` (`packages/core/agent-loop/src/inbox.ts:205`; declared `: void` at `runtime-types.ts:329`), and `preStep` reads `model.current()` immediately after the claim (`packages/core/agent-loop/src/agent.ts:290-291`). The hook checks health only (`src/index.ts:668`) — an unregistered mapped route gets selected, first request fails `NO_ADAPTER` (sticky-route, self-heals only at the next step boundary — a failOpen violation).

Design answers to the three verify points:
- **(a) Yes, registration is answerable at rederive time.** The cache already exists: `registeredRoutes` Set at `src/index.ts:822`, populated only on successful validation (`:836`), cleared on `llm/adapters-updated` (`:800-810`). The llm service (listProviders/listModels) is the same service rederive already injects. Timing is safe: the host *awaits* `agent/created` (`packages/core/agent/src/index.ts:632`, `ctx.serial` inside `announce`), so the plugin's `await rederive()` (`src/index.ts:557`) completes before `agents.create` resolves, hence before residency, hence before any `inbox/claimed`. The verdict cache will be populated before the hook for every normally created child.
- **(b) No regression.** respectExplicit returns early independently (`src/index.ts:659-660`); health is checked at `:668`; the child keeps its creation-time strategy/pinned route; any later failure triggers `selectNextHealthyRoute → resolveIntendedRoute` where the live async registration check and G3 takeover chain already exist (`:472-483`).
- **(c) Locked by** `tests/load.spec.ts:438-522` (describe "dual-source name resolution") — specifically `:469-498` (UNAUTHORIZED window, then inbox/claimed selects) and `:439-467`. **Critical:** these tests provide no `llm` service.

Corrections (binding):
1. **Do not touch `routeRegistered`'s semantics.** The pre-step `unregisteredNow` path (`src/index.ts:726-732`) deliberately retries negative verdicts live — its own comment warns against a plugin-lifetime negative cache. Use a *separate* verdict map, read only by the sync hook.
2. **llm-absent ⇒ no cache ⇒ keep current select behavior** (mirror `routeRegistered`'s `llm === undefined → true` at `:826-827`). Without this, tests at `load.spec.ts:439-498` break and 0.2.x hosts regress.
3. Compute verdicts inside `rederive` for `candidatesOf(config)` only — by-name rows are always candidates (guard at `src/index.ts:418-419`; derived rows ⊆ candidates by construction; validation at `strategy.ts:581` enforces it for stored rows at boot).
4. New test (D1): llm fake excluding the mapped route (fake shape precedent `load.spec.ts:126-127`, `:636-637`); `agent/created` with namesOf throwing → `agent/inbox/claimed` with namesOf working → expect **no** select; then `dispatchFailure` → expect takeover/fallback select.

### A2 (badge official replication) — SOUND, with 2 corrections and 1 refinement

All official facts verified:
- `resolveText: text => ctx.locale.resolveText(text)` at `packages/client/ui-model-selection/src/client/index.ts:191`; locale service `resolveText` (literal verbatim; map via active-language fallback chain seeded at `text.en`) at `packages/client/locale/src/client/index.ts:215-221`.
- Markup order confirmed at `ModelSelect.tsx:478-484` (trigger Tag+space+name; menu name+space+Tag) — plugin already matches (`src/client/model-label.tsx:121-123`).
- Geometry at `ModelSelect.module.css:312-329`: `.badgedName` inline-flex/center/max-width 100%/gap 4px/baseline/nowrap; `.badgedNameText` min-width 0/hidden/ellipsis; `.badge` flex:none. Note the official has *both* gap and literal spaces — whitespace-only text nodes are dropped in flex layout, so the plugin may keep its `{' '}` nodes; the gap does the spacing.
- Per-entry `inject` delivery confirmed: `StoredEntry.inject` at `packages/client/ui-slots/src/client/index.ts:906`; in-repo precedent is the roster's own registration (`src/client/index.ts:93`, face at `roster-section.tsx:50-61`).

Corrections:
1. **`resolveText` arrives as a plain PROP, not `useResolveText`.** `InjectFace` (`ui-slots/src/client/index.ts:617-629`) maps only the reserved `hooks`/`keyedHooks` compartments to `use<Name>`; every other member "passes through verbatim". The roster demonstrates both: `hooks.status → useStatus`, plain `openChild`/`prepare` stay props. Do not put `resolveText` under `hooks:` — that compartment expects HostObservables or hook factories (`:571-581`).
2. Tests: `model-label.spec.ts:35-47` stays valid as the *fallback-path* test (official's own degrade seed is `text.en`); add resolver-path tests plus PAGE_STYLE_CSS source assertions (pattern: `model-label.spec.ts:49-73`; PAGE_STYLE_CSS at `settings-styles.ts:363` with the data-dsmp anchor precedent `:364-388`).

Refinement: declare `locale: NS` on the label registration so the framework t seat's locale-switch re-render refreshes the badge; otherwise the zh text is stale until an unrelated re-render. Dormancy is unaffected either way — the registration callback only runs when the host declares the seat (`src/client/index.ts:71-74`), and `'locale'` is already a static inject (`:38`).

### A3 (done-row time split) — SOUND

Official split confirmed at `SubagentCatalog.tsx:506-514`: running `timing?.active?.since ?? entry.createdAt` (`:508`); **done** `timing?.lastTurnEndedAt ?? summary.updatedAt` (`:511`, plain updatedAt); **inactive** `timing?.lastTurnEndedAt ?? Math.max(summary?.updatedAt ?? 0, entry.createdAt)` (`:513`). Plugin merges done+inactive into the max() form at `src/client/roster-logic.ts:115-117` — implement the three-way branch keyed on `completed` (`:113`). Fixture impact: the existing done fixture carries `lastTurnEndedAt: 800` (`tests/client/roster-logic.spec.ts:166-173`, unaffected); add a done fixture *without* `lastTurnEndedAt` and `updatedAt < createdAt` to pin the split. (Official also gates done on `summary !== undefined` at `:509`; the plugin's `lastTurnCompleted` at `roster-logic.ts:50-51` returns false for undefined — equivalent.)

### A4 (credential codes) — SOUND

All three codes exist on 0.3.0-rc.1: `ACCOUNT_SIGN_IN_REQUIRED` (`packages/llm/llm/src/error.ts:20`), `ACCOUNT_TOKEN_INVALID` (`:21`), `MISSING_CREDENTIAL` (`:52`); none is `retryChoice`-flagged — consistent with the existing sticky members (AUTH `:22`, INVALID_CREDENTIAL `:37`, QUOTA `:59`). Target set at `src/strategy.ts:794`. The unknown-code-ignore contract is pinned by `strategy.spec.ts:267` (`SOME_FUTURE_CODE, 500 → ignore`) — unaffected, since additions are explicit set members, not wildcard logic. New rows go into the `it.each` at `strategy.spec.ts:248-270` (D2). `NO_CREDENTIAL_STORE` (`error.ts:56`) is a defensible exclusion (store-missing is global, not provider-scoped) — keep it out, say so in strategy.md.

### A5 (candidate dedupe) — NEEDS CHANGE: wrong seam

Deduping at `materializeConfig` (`src/config.ts:78-95`) is **unsound**: boot validation runs `validateStrategyConfig(materializeConfig(entry))` and *throws* on structural findings (`src/index.ts:173-176`), so dedupe there would erase the documented refuse-to-load contract for repeated routes (`strategy.ts:526-530`) and break its pinning tests; it would also leak into the client half's dirty comparison (materializeConfig is the shared type source, `config.ts:8-10`). The real exposure is the mid-session hand-edit window: volatile handles re-serve the doc, `warnStructural` only warns (`index.ts:201`), and `candidateRoutes` (`strategy.ts:678-684`) returns both rows → double weight in round-robin/random until restart. **Correct seam: dedupe (first occurrence, by `routeKey`) inside `candidateRoutes()`** — selection-only view; validation, the by-name presence guard (`index.ts:418-419`), and `recordFailure`'s provider scan (`:583`) read `config.priority` directly and stay intact. The UI does block duplicates before writing (validateStrategyConfig shared with the page, `strategy.ts:509` JSDoc; save gating at `settings-controller.ts:465-469`).

### A6 (legacyDiff comment) — SOUND, scope it to one comment

`legacyDiff(a,b)` is right-minus-left (`strategy.ts:199-203`). The S-slot comment at `:217-218` says "legacyDiff(entry, best) > 0 means entry outranks best" while the code at `:219` calls `legacyDiff(best, entry)` — comment signature inverted, code correct. The F-branch comment at `:286-290` matches its code. Reword `:217-218` only.

### B1 (queued-dirty latch) — ENDORSE

Guard confirmed: `settings-controller.ts:440-458` — `if (this.#catalogInFlight) return` (`:441`) silently drops invalidations that arrive mid-load; five remote listeners at `src/client/index.ts:151-156`. The latch (dirty flag on rejected refresh; trailing re-run in `finally`; re-check `#disposed` before re-running) is the standard trailing-edge pattern. Add a race test in `settings-controller.spec.ts` (covers the audit's "并发失效未测" gap).

### B2 (t param form) — SOUND

Call sites `settings-section.tsx:329-331`; `{section}` placeholders exist in both dictionaries (`locales.ts:281-283` zh, `:419-421` en); `t` arrives via the props seat (`:337-341`); the brace-param form is proven in-repo (`locales.ts:288`/`:426`, consumed at `roster-section.tsx:150`). The `$`-sequence hazard is real (String.replace replacement patterns `$& $' $` $$`). Add the "$ 序列未测" coverage case here.

### B3 (roster clock) — ENDORSE with the full official shape

Official constants: `ActivitySection.tsx:536` (`useState(() => Date.now())`), `:552-562` — 1s while any shown running row, else 30s (`RELATIVE_TICK_MS`, `:41`) while any `hasStoppedTime` row (done/failed/canceled, `:76-78`), else no timer; immediate `setNow` on effect start; cleanup. Plugin currently freezes `now={Date.now()}` at render (`roster-section.tsx:225`); rows already consume `now` (`:122-135`) and `relativeTimeText` exists (`roster-logic.ts:149+`). Mirror both branches (1s running / 30s done), not just `hasRunning` — official inactive rows do not tick alone.

### B4 (catalogue timeout + sentinel) — SOUND direction, sentinel correction required

`resolveModelInfo(provider, model, signal?)` confirmed at `packages/llm/llm/src/index.ts:755-761` (signal reaches `adapter.resolveModel`, `:768`). Plugin call site is 2-arg today (`src/index.ts:232`). The hang risk is real and amplified by A1: `deriveInFlight` never settling stalls every subsequent child creation (`:557` returns the in-flight promise) and, post-A1, verdict caching too. **Correction:** the timeout sentinel must NOT live in `tierCache` — that cache deliberately holds only settled efforts (`:236-243`, the Low-effort forensics: an effort-less entry froze rows stripped of the configured medium). Use a separate timeout table (cleared on `llm/adapters-updated`, retry-window-bounded so slow adapters eventually settle), and abort superseded generations via the existing `deriveGeneration`. Interaction with B5 is then benign: a timed-out route has no tierCache entry, so B5 stays dormant for it.

### B5 (by-name memo effort re-materialization) — SOUND direction, mechanism underspecified + a load-bearing gate

Memo structure confirmed (`src/index.ts:409-425`, early return `:412-413`). "Re-materialize from tierCache" is underspecified: tierCache holds the effort *vocabulary*, not the chosen effort. Minimal sound mechanism: on a memo hit with `reasoningEffort === undefined` **and defaults mode** (`effectiveNameMapOf`, `:255-258`), re-match the current derived rows by `memo.name` (`matchByKeyword`) and refresh `memo.route` via `rowRoute(fresh)` — derived rows are re-derived with settled tiers, so their efforts are materialized. **Load-bearing gate:** stored rows' empty effort is a deliberate user choice ("empty keeps the model's own default" — `config.ts:420-421`, `:433`); re-materialization must never apply outside defaults mode, or the fix reintroduces the forensics bug with intent inverted. Test: memo created under an empty tierCache → adapters-updated settles → failure-triggered reselect restores the effort (this also closes the "by-name memo 档位漂移未测" gap).

### C batch — all verified; three items carry execution-time traps

- **F-01**: `tests/manifest.spec.ts:40` lists `'0.0.5'`; comment `:36-39` claims "actually shipped: 0.0.0-stage…0.0.5". **Registry truth (registry.npmjs.org packument, today): versions 0.0.0-stage…0.0.4, dist-tags.latest = 0.0.4; 0.0.5 never shipped.** Keep the conservative list; fix the comment to two states (shipped …0.0.4; 0.0.5 additionally reserved). Also correct `:53` ("The 0.0.x line ran 0.0.2 → 0.0.5" → …0.0.4). **Trap:** local `npm view` served stale mirror data in this review (…0.0.3, latest 0.0.3) — the task brief's own expectation ("should be 0.0.0-stage..0.0.4") is right, but re-verify against `https://registry.npmjs.org` directly at execution (the preflight script's `REGISTRY` already does).
- **F-02**: README.md:89 / README.en.md:88 say "`latest` 仍指 0.0.2" — now 0.0.4. Both mirrors.
- **F-03/F-04**: verified divergences — README.en.md:20 cites "ADR 0006+0007+0008+0012+0013" vs README.md:20 (which adds 0010); README.en.md:66 describes the nameMap row (ADR 0008) where README.md:66 describes nameMapDefaults (ADR 0014) — same config key, divergent content.
- **F-05**: two different D15 rows — `docs/e2e-manual.md:139` (round-6 panel) vs `:144` (G-round 双入口等权, referenced by `decisions/2026-11-benchmark-kb-dimension-scoring.md:82`, so the G-round number is load-bearing). D16/D17 already exist after `:144` → renumber the round-6 row to **D18**; no external references to the panel-D15 found.
- **F-06**: plugin-page.zh.md:19 / plugin-page.en.md:19 "Compatible with DSH ≥ 0.2.2 < 0.4" vs `engines.dsh: ">=0.2.0-rc.1 <0.4.0"` (`package.json:38`) — add the disclosure sentence (engines admits 0.2.0-rc.1 for load compatibility; routing needs 0.2.2+ `agent.model`; client seats need 0.2.3-alpha.x).
- **F-07** precise gaps vs `dsh-plugin-dev/templates/workflows/release.yml`: (1) **locale/*.json tarball assertion** (template :72-78) — the plugin ships `locale/en.json`+`zh.json` via the `files` whitelist but never guards them; (2) **shape-conditional client-entry assertion** `exports['./client'] ⇒ lib/client.js in tarball` (template :79-86; plugin exports `./client`: true); (3) `--tarball` placeholder re-scan (template :97) — plugin's preflight has no `--tarball` mode (`scripts/release-preflight.mjs:58-60` reads argv[2] only) → needs a script extension, defer to watch-item; (4) `typecheck:client`/`build:client` steps (template :41/:49) are *not* real gaps here — the plugin's `typecheck`/`build` scripts already include the client half — optional alignment; (5) `--ci` flag N/A (no remote-tag check in the plugin's preflight).
- **F-08**: AGENTS.md:15-18 lacks the same-commit duty that `decisions/2026-10-29-product-line-is-0.0.x.md:25` mandates ("同一提交内完成阶梯断言与测试名更新") — add one line.
- **F-09**: `docs/dont-do.md:7` quotes peer range `>=0.2.0-rc.1 <0.3.0` — current is `<0.4.0` (`package.json:68`). Refresh or de-quote.
- **F-10**: verified stale stamps — `docs/strategy.md:74` "(v0.1.0 起)" for the label tint (round-3 work folds into unreleased 0.2.0); README.md:20/:96/:98 and README.en.md:20/:66 cite v0.0.4 for behavior sets since changed — sweep against the CHANGELOG v0.2.0 entry.
- **F-11**: `docs/upgrade/2026-12-17-breakage.md` P0 #2 records "engines 无 dsh 键 / peer `<0.3.0`" — since remediated (engines.dsh present, peer `<0.4.0`). Append a dated correction footnote in the ADR-0004 修订记录 style (precedent: the dated bullets in `decisions/2026-10-29-product-line-is-0.0-x.md:25`); do not edit the frozen body.

### D batch — infra reality check

`vitest.config.ts:5-6`: include `tests/**/*.spec.ts` only (no `.tsx` test files), `environment: 'node'`. devDeps have react/react-dom/@types but **no jsdom/happy-dom/@testing-library/*** (the lockfile hits are vitest's uninstalled optional peers). A real render test therefore needs new devDeps. Recommendation: (i) default to source-assertion/pure-logic upgrades — for ModelLabel, extract the badge composition (ordered parts given model/placement/resolveText) into a pure function and test that, no DOM needed; (ii) if the user approves new devDeps, isolate them in a separate vitest config (`environment: 'happy-dom'`) so the node suite is untouched; (iii) D1/D2 need nothing new — llm fakes already exist (`load.spec.ts:126-127`, `:636-637`).

## Ordering — final execution checklist (commit-sized)

1. **A4 + D2** (three codes into `strategy.ts:794`, `strategy.spec.ts:248-270` rows, strategy.md sync) — smallest, zero risk.
2. **A6** (comment swap at `strategy.ts:217-218`) — can ride commit 1.
3. **A3 + fixture** (`roster-logic.ts:115-117` three-way branch + new done fixture).
4. **A5 (corrected seam)** — dedupe in `candidateRoutes()` (`strategy.ts:678-684`) + double-weight test.
5. **A2 + test updates** — inject-face prop + locale: NS declaration + PAGE_STYLE_CSS geometry + model-label.spec additions. Code and its test updates are one commit (the spec's source assertions at `model-label.spec.ts:49-73` will fail otherwise).
6. **B1 + race test; B2 + `$` test; B3 + tick test** — three independent small commits (or one B-commit).
7. **A1 + D1** — the verdict cache, the hook gate, and the `load.spec.ts:438-522` revisit must be one commit (llm-absent cases keep passing via correction 2; add the stale-route host-ordering case).
8. **B5 + memo-drift test** — after A1 (shares the failure-triggered path; gated to defaults mode).
9. **B4** — last of the code batch, after A1/B5: it touches the rederive lifeline both depend on; sentinel-as-separate-table design decided before implementation.
10. **C batch** — F-01/F-02/F-05 before any release (per the merged report); the rest as one docs commit (frozen dirs get append-only additions).
11. **D3/D4** — progressive, non-blocking.

## Missing remediations (gaps in the findings' own coverage list with no named batch)

- warmRoster test, boot refuse-to-load path test, adapters-debounce dispose test, random/priority through the host wiring layer, EMPTY_STATUSES behavior upgrade — all currently fall under D4's "progressive" umbrella but are unnamed; name them in the D4 checklist so they don't silently vanish.
- The three R9 audit originals are not committed (`docs/takeover/2026-12-17-r2/` holds only the merged findings) — archive them or record their location, or the governance chain has a dangling input.

## Governance path

- **Version stays 0.2.0 folding — correct.** 0.2.0 is unpublished (registry latest 0.0.4); an unreleased version absorbs remediation without a bump (ADR 0004 amended ladder, AGENTS.md:15-18). CHANGELOG v0.2.0 gains the remediation bullets.
- **R9 追记 needed**: `ruling-record.md` covers rounds through r2 only. Add a dated R9 section (or a sibling r9 file) recording the R9-0 hold, the three-audit merge, batch approvals, and the A5 seam correction.
- **dont-do/lessons candidates**: (1) "verify audit P2 claims personally before planning fixes" — demonstrated here: H-F1's *mechanism* verified true, but A5's prescribed fix point (materializeConfig) was wrong — audits diagnose well and prescribe fix locations poorly; (2) NEW: "local `npm view` can serve mirror-stale data — quote registry.npmjs.org packuments, not `npm view` output" (this review nearly re-broke F-01/F-02 on it); (3) NEW: "a synchronous host hook cannot consult an async registry — cache the verdict before the hook or skip the action" (the A1 pattern); (4) optional capability-kb note: InjectFace plain members are props; only `hooks:` compartments become `use*` hooks (the A2 near-miss).

## Risks and drops

- **A1**: by-name application becomes conditional on one completed rederive — a small boot/commit race window for stored-map configs where the row stays dormant for that child (failOpen-consistent; document it). Keep the memo semantics unchanged.
- **A2**: without the `locale: NS` declaration, badge language is stale mid-session.
- **B5**: the defaults-mode gate is load-bearing — a wrong gate silently overrides stored-row "empty effort = model default" choices.
- **B4**: timeout too low permanently strips efforts for slow adapters; make the sentinel expire, never persist.
- **Drop/lower**: F-07's `--tarball` placeholder scan → watch-item (needs a script extension, low marginal value behind existing preflight+P7); `typecheck:client`/`build:client` workflow alignment → optional cosmetic. Nothing else drops; **A5's original seam is rejected and replaced**, not dropped.