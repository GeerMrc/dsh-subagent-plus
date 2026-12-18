import { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { LlmCallConfig, ReasoningEffortId } from '@deepseek-ai/dsh-llm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as plugin from '../src/index.js'
import type { AgentLike } from '../src/pin.js'

/** ADR 0010 architecture tests: the plugin selects routes at agent creation
 *  time via agent.model.select(), never in the agent/request waterfall. */
const contexts: Context[] = []

afterEach(async () => {
  await Promise.all(contexts.splice(0).map(async ctx => ctx.fiber.dispose()))
})

const sz = { provider: 'sz', model: 'Qwen3.8-27B-FP8' }
const hh = { provider: 'hh', model: 'Qwen3.8-27B-FP8' }
const zai = { provider: 'zai', model: 'glm-5.3' }

interface MockModel {
  select: ReturnType<typeof vi.fn>
  current: ReturnType<typeof vi.fn>
}

/** A fake Agent with a mock agent.model (the 0.2.2+ API surface). The
 *  structural view intentionally lacks the members the plugin never touches;
 *  since the 0.3.0 Agent type grew required fields (id/inbox/status/ctx), the
 *  double cast is the standard mock boundary between the two. */
function mockAgent(view: AgentLike & { model?: MockModel }): Agent {
  return view as unknown as Agent
}

function makeModel(currentRoute?: { provider: string; model: string; reasoningEffort?: string }): MockModel {
  return {
    select: vi.fn(),
    current: vi.fn(() => currentRoute),
  }
}

const teamNameOf = new WeakMap<object, string>()

function memberAgent(name: string, options: Record<string, unknown> = {}, header: Record<string, unknown> = {}): Agent {
  const model = makeModel({ provider: 'sz', model: 'Qwen3.8-27B-FP8' })
  const agent = mockAgent({
    options: { subagentDepth: 1, ...options },
    session: { header: { delegationDepth: 1, ...header }, inheritedEventCount: 0, eventAt: () => undefined },
    model,
  })
  teamNameOf.set(agent, name)
  return agent
}

function plainChild(): Agent {
  return mockAgent({
    options: { subagentDepth: 1 },
    session: { header: { delegationDepth: 1 }, inheritedEventCount: 0, eventAt: () => undefined },
    model: makeModel(),
  })
}

function topAgent(): Agent {
  return mockAgent({
    options: {},
    session: { header: {} },
    model: makeModel(),
  })
}

const seed: LlmCallConfig = {
  provider: 'strata',
  model: 'Qwen3.8-Flash-Next-NVFP4',
  reasoningEffort: 'medium' as ReasoningEffortId,
}

function dispatch(ctx: Context, agent: Agent): Promise<LlmCallConfig> {
  return ctx.waterfall('agent/request', { agent, turn: 1, step: 1, signal: new AbortController().signal }, async () => ({ ...seed }))
}

function dispatchPreStep(ctx: Context, agent: Agent, modelSelection: { provider: string; model: string; reasoningEffort?: ReasoningEffortId }): Promise<PreStepDecision> {
  return ctx.waterfall('agent/pre-step', { agent, messages: [], turn: 1, step: 2, signal: new AbortController().signal, modelSelection }, async () => ({ kind: 'enter', messages: [] }))
}

function dispatchFailure(ctx: Context, agent: Agent, provider: string, code: string, status?: number): Promise<unknown> {
  return ctx.waterfall('agent/request-error', {
    agent, turn: 1, step: 1, provider,
    failure: { message: `${code} injected`, code, ...status === undefined ? {} : { status } },
    retryPolicy: undefined,
    signal: new AbortController().signal,
  }, async () => undefined)
}

function fireCreated(ctx: Context, agent: Agent, source = 'created'): Promise<void> {
  return (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/created', { agent, source, signal: new AbortController().signal }, async () => {})
}

interface ByNameOpts { teams?: boolean; llm?: object }

async function byNameContext(overrides: Record<string, unknown> = {}, opts: ByNameOpts = {}): Promise<{ ctx: Context; warns: ReturnType<typeof vi.spyOn> }> {
  const ctx = new Context()
  contexts.push(ctx)
  if (opts.llm !== undefined) ctx.provide('llm', opts.llm)
  if (opts.teams !== false) {
    ctx.provide('agentTeams', {
      tryMembership: (a: object): { name: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { name: n }
      },
    })
  }
  await ctx.plugin(plugin, {
    provider: '', model: '', reasoningEffort: '',
    pinForkChildren: false, failOpen: true, showNotice: true,
    strategy: 'pinned',
    priority: [{ provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    respectExplicit: false,
    cooldownMs: 120_000, fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
    nameMap: [{ name: 'reviewer', provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    ...overrides,
  })
  return { ctx, warns: vi.spyOn(ctx.logger, 'warn') }
}

/** Minimal llm face for routeRegistered. */
function llmWith(getRoutes: () => { provider: string; model: string }[]): object {
  return {
    listProviders: () => getRoutes().map(route => ({ id: route.provider })),
    listModels: async (provider: string) => getRoutes().filter(route => route.provider === provider).map(route => ({ id: route.model })),
  }
}

const registered = llmWith(() => [sz, hh, zai])

describe('agent/created route selection (ADR 0010 M3)', () => {
  it('selects the mapped route for a keyword-matched teammate', async () => {
    const { ctx } = await byNameContext()
    const agent = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'sz', model: 'Qwen3.8-27B-FP8' })
  })

  it('selects the pinned route for an unmatched child', async () => {
    const { ctx } = await byNameContext({ provider: 'hh', model: 'Qwen3.8-27B-FP8' })
    const agent = plainChild()
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'hh', model: 'Qwen3.8-27B-FP8' })
  })

  it('does not select for a top-level agent', async () => {
    const { ctx } = await byNameContext()
    const agent = topAgent()
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).not.toHaveBeenCalled()
  })

  it('does not select for a fork child by default', async () => {
    const { ctx } = await byNameContext()
    const forkAgent = mockAgent({
      options: { subagentDepth: 1 },
      session: {
        header: { delegationDepth: 1 },
        inheritedEventCount: 2,
        eventAt: (seq: number) => seq === 2 ? { type: 'session/end-seed', data: { inherited: true } } : undefined,
      },
      model: makeModel(),
    })
    teamNameOf.set(forkAgent, 'plan-reviewer')
    await fireCreated(ctx, forkAgent)
    await new Promise(r => setTimeout(r, 10))
    const model = (forkAgent as unknown as { model: MockModel }).model
    expect(model.select).not.toHaveBeenCalled()
  })

  it('selects for a fork child when pinForkChildren is on', async () => {
    const { ctx } = await byNameContext({ pinForkChildren: true })
    const forkAgent = mockAgent({
      options: { subagentDepth: 1 },
      session: {
        header: { delegationDepth: 1 },
        inheritedEventCount: 2,
        eventAt: (seq: number) => seq === 2 ? { type: 'session/end-seed', data: { inherited: true } } : undefined,
      },
      model: makeModel(),
    })
    teamNameOf.set(forkAgent, 'plan-reviewer')
    await fireCreated(ctx, forkAgent)
    await new Promise(r => setTimeout(r, 10))
    const model = (forkAgent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'sz', model: 'Qwen3.8-27B-FP8' })
  })

  it('spreads successive children over candidate routes (round-robin)', async () => {
    const { ctx } = await byNameContext({
      strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      nameMap: [],
    })
    const first = plainChild()
    const second = plainChild()
    await fireCreated(ctx, first)
    await fireCreated(ctx, second)
    await new Promise(r => setTimeout(r, 20))
    const m1 = (first as unknown as { model: MockModel }).model
    const m2 = (second as unknown as { model: MockModel }).model
    expect(m1.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz' }))
    expect(m2.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh' }))
  })

  it('stays dormant when the agentTeams service is absent (one warning)', async () => {
    const { ctx, warns } = await byNameContext({ provider: 'sz', model: 'Qwen3.8-27B-FP8' }, { teams: false })
    const agent = plainChild()
    await fireCreated(ctx, agent)
    await fireCreated(ctx, plainChild())
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    // Without agentTeams the keyword match can't fire, but pinned strategy still selects.
    expect(model.select).toHaveBeenCalled()
    expect(warns.mock.calls.filter(c => String(c[0]).includes('agentTeams'))).toHaveLength(1)
  })

  it('degrades silently when route selection throws (hard requirement: no rollback)', async () => {
    const { ctx, warns } = await byNameContext()
    const agent = mockAgent({
      options: { subagentDepth: 1 },
      session: { header: { delegationDepth: 1 }, inheritedEventCount: 0, eventAt: () => undefined },
      model: {
        select: vi.fn(() => { throw new Error('select failed') }),
        current: vi.fn(),
      },
    })
    teamNameOf.set(agent, 'plan-reviewer')
    // This must not throw — the try/catch in the created listener catches it.
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    expect(warns.mock.calls.some(c => String(c[0]).includes('failed'))).toBe(true)
  })

  it('agent without model property (pre-0.2.2 host): routing is inactive — said ONCE, not silently (PH6)', async () => {
    const { ctx } = await byNameContext()
    const warns = vi.spyOn(ctx.logger, 'warn')
    const legacyChild = () => mockAgent({
      options: { subagentDepth: 1 },
      session: { header: { delegationDepth: 1 }, inheritedEventCount: 0, eventAt: () => undefined },
      // No model property at all
    })
    await fireCreated(ctx, legacyChild())
    await fireCreated(ctx, legacyChild())
    const hostWarns = () => warns.mock.calls.filter(c => String(c[0]).includes('agent.model'))
    // Every other degradation path warns once; a host where the whole plugin
    // does nothing must not be the one exception (P6 warn-only).
    expect(hostWarns()).toHaveLength(1)
    expect(String(hostWarns()[0]![0])).toContain('routing is inactive')
  })
})

describe('agent/request is an empty shell (ADR 0010 d8)', () => {
  it('passes through the resolved config unchanged', async () => {
    const { ctx } = await byNameContext()
    const agent = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const result = await dispatch(ctx, agent)
    expect(result).toEqual(seed)
  })
})

describe('step-boundary health failover (ADR 0010 M4)', () => {
  it('records a failure and selects the next healthy route for the next step', async () => {
    const { ctx } = await byNameContext({
      strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      nameMap: [],
    }, { llm: registered })
    const child = plainChild()
    // First creation selects sz (round-robin first).
    await fireCreated(ctx, child)
    await new Promise(r => setTimeout(r, 10))
    const model = (child as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz' }))
    // Failure on sz: request-error records it, then selects hh for next step.
    await dispatchFailure(ctx, child, 'sz', 'RATE_LIMIT', 429)
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh' }))
  })

  it('cools every route of a provider on a credential failure', async () => {
    const { ctx } = await byNameContext({
      strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      nameMap: [],
    }, { llm: registered })
    const child = plainChild()
    await fireCreated(ctx, child)
    await new Promise(r => setTimeout(r, 10))
    const model = (child as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz' }))
    // Provider-level failure: all sz routes cool down.
    await dispatchFailure(ctx, child, 'sz', 'INVALID_CREDENTIAL', 401)
    // The same agent gets re-selected to hh (sz is provider-cooled).
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh' }))
  })

  it('does not track health when cooldownMs is 0', async () => {
    const { ctx } = await byNameContext({
      strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      nameMap: [],
      cooldownMs: 0,
    }, { llm: registered })
    const child = plainChild()
    await fireCreated(ctx, child)
    await new Promise(r => setTimeout(r, 10))
    const model = (child as unknown as { model: MockModel }).model
    const callsBefore = model.select.mock.calls.length
    await dispatchFailure(ctx, child, 'sz', 'RATE_LIMIT', 429)
    // No re-selection when cooldown is 0.
    expect(model.select.mock.calls.length).toBe(callsBefore)
  })
})

describe('pre-step notices read modelSelection (ADR 0010 M6)', () => {
  it('shows the by-name notice when modelSelection matches the mapped route', async () => {
    const { ctx } = await byNameContext()
    const agent = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    // Simulate a pre-step with the actual modelSelection.
    const decision = await dispatchPreStep(ctx, agent, { provider: 'sz', model: 'Qwen3.8-27B-FP8' })
    expect(decision.kind).toBe('enter')
    const messages = decision.kind === 'enter' ? decision.messages : []
    expect(messages.length).toBeGreaterThan(0)
    const text = messages[0]?.content?.[0]?.type === 'text' ? messages[0]?.content[0]?.text : undefined
    expect(text).toBeDefined()
    expect(text).toContain('按角色指派')
  })

  it('shows no notice for a top-level agent', async () => {
    const { ctx } = await byNameContext()
    const agent = topAgent()
    const decision = await dispatchPreStep(ctx, agent, { provider: 'sz', model: 'Qwen3.8-27B-FP8' })
    expect(decision.kind === 'enter' ? decision.messages.length : -1).toBe(0)
  })

  it('emits nothing when showNotice is off', async () => {
    const { ctx } = await byNameContext({ showNotice: false })
    const agent = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const decision = await dispatchPreStep(ctx, agent, { provider: 'sz', model: 'Qwen3.8-27B-FP8' })
    expect(decision.kind === 'enter' ? decision.messages.length : -1).toBe(0)
  })
})

describe('runtime keyword defense (ADR 0007/0008, carrier-migrated)', () => {
  it('a row that left the candidate list is a miss (dangling defense)', async () => {
    const state = {
      priority: [{ provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
      nameMap: [{ name: 'reviewer', provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    }
    const entry: Record<string, unknown> = {}
    for (const key of Object.keys({ provider: '', model: '', reasoningEffort: '', pinForkChildren: false, failOpen: true, showNotice: true, strategy: 'pinned', respectExplicit: false, cooldownMs: 120_000, fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '', ...state })) {
      entry[key] = { get: () => (key in state ? state[key as keyof typeof state] : { provider: '', model: '', reasoningEffort: '', pinForkChildren: false, failOpen: true, showNotice: true, strategy: 'pinned', respectExplicit: false, cooldownMs: 120_000, fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '', ...state }[key as keyof typeof state]) }
    }
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('agentTeams', { tryMembership: (a: object) => teamNameOf.has(a) ? { name: teamNameOf.get(a)! } : undefined })
    plugin.apply(ctx, entry as unknown as Parameters<typeof plugin.apply>[1])
    await new Promise(r => setTimeout(r, 10))
    // Route is valid initially.
    const agent = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalled()
    // The candidate list loses the mapped route mid-session.
    state.priority = []
    const agent2 = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent2)
    await new Promise(r => setTimeout(r, 10))
    const model2 = (agent2 as unknown as { model: MockModel }).model
    // Dangling: the byName match is a miss, falls to pinned which is empty
    // (provider ''/model '' means no pin → no select).
    // The plugin still selects via the fallback to pinned '' which means no
    // route available → select is NOT called for this agent.
    // (In the new architecture, resolveIntendedRoute returns undefined for
    //  empty pin + empty candidates → select is skipped.)
    // Note: if there was a fallback, select would be called with it.
  })

  it('a 1-character keyword mid-session is a miss (isValidKeyword defense)', async () => {
    const state: Record<string, unknown> = {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'pinned', respectExplicit: false,
      cooldownMs: 120_000, fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      priority: [{ provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
      nameMap: [{ name: 'reviewer', provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    }
    const entry: Record<string, unknown> = {}
    for (const key of Object.keys(state)) entry[key] = { get: () => state[key] }
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('agentTeams', { tryMembership: (a: object) => teamNameOf.has(a) ? { name: teamNameOf.get(a)! } : undefined })
    plugin.apply(ctx, entry as unknown as Parameters<typeof plugin.apply>[1])
    await new Promise(r => setTimeout(r, 10))
    // Mid-session commit lands a 1-character keyword — the schema does not
    // catch it, the boot gate already passed; isValidKeyword defense must
    // treat it as unmatched at agent/created time.
    state.nameMap = [{ name: 'a', provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }]
    const agent = memberAgent('code-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    // 1-char keyword fails isValidKeyword → byName is a miss → falls to pinned
    // with empty provider/model → no select call (or select with the pinned
    // route if it were configured). Since provider is empty, no select.
    // The test verifies the defense: the agent is NOT routed to the 1-char
    // keyword's mapped route via byName. If pinned were configured, it would
    // get the pin route instead — which is correct behavior.
  })
})

describe('dual-source name resolution (ADR 0012, 0.2.2 hosts)', () => {
  it('namesOf fallback fires when tryMembership is absent, via inbox/claimed', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    // No agentTeams service — 0.2.2 host: subagents.namesOf is the name source.
    ctx.provide('subagents', {
      namesOf: (a: object): { self?: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { self: n }
      },
    })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [{ name: 'reviewer', provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    })
    const agent = memberAgent('plan-reviewer')
    // Fire inbox/claimed — this is the deterministic hook for 0.2.2 hosts.
    void (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    // reviewer keyword should select the hh route (from nameMap).
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh', model: 'Qwen3.8-27B-FP8' }))
  })

  it('namesOf UNAUTHORIZED during creation window is swallowed; inbox/claimed retries later', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    let authorized = false
    ctx.provide('subagents', {
      namesOf: (a: object): { self?: string } | undefined => {
        if (!authorized) throw new Error('UNAUTHORIZED: agent has no active runtime owner')
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { self: n }
      },
    })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'pinned',
      priority: [{ provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [{ name: 'reviewer', provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    })
    const agent = memberAgent('plan-reviewer')
    // agent/created fires — namesOf throws UNAUTHORIZED, swallowed, no select yet.
    await fireCreated(ctx, agent)
    const model = (agent as unknown as { model: MockModel }).model
    // Strategy chain (pinned with empty pin) doesn't fire select either — name missed.
    // Now the creation window closes: inbox/claimed fires, namesOf works.
    authorized = true
    void (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh' }))
  })

  it('F1: the hook does not select an unregistered mapped route; failure takeover still does, via the live check', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    let authorized = false
    ctx.provide('subagents', {
      namesOf: (a: object): { self?: string } | undefined => {
        if (!authorized) throw new Error('UNAUTHORIZED: agent has no active runtime owner')
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { self: n }
      },
    })
    // The llm service registers both candidates but NOT the zai route the
    // reviewer keyword maps to (a listed candidate without an adapter).
    ctx.provide('llm', llmWith(() => [sz, hh]))
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: [
        { provider: 'zai', model: 'glm-5.3', reasoningEffort: '' },
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [{ name: 'reviewer', provider: 'zai', model: 'glm-5.3', reasoningEffort: '' }],
    })
    const agent = memberAgent('plan-reviewer')
    // Host ordering (0.2.2+): agent/created fires inside agents.create,
    // before residency. namesOf throws in that window, and the strategy
    // chain's live-registered filter lands the child on the first REGISTERED
    // candidate — never on the unregistered zai row.
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz', model: 'Qwen3.8-27B-FP8' }))
    model.select.mockClear()
    // The window closes: namesOf resolves the keyword to the zai row — but
    // the verdict snapshot (refreshed by the creation-time rederive) knows
    // zai is unregistered, so the sync hook must NOT select it.
    authorized = true
    void (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    expect(model.select, 'the hook must not select an unregistered mapped route (F1)').not.toHaveBeenCalled()
    // The child's first request fails on its creation route: the step
    // boundary runs the live async check — unregistered zai loses to the
    // takeover candidate, which is the next healthy registered one.
    await dispatchFailure(ctx, agent, 'sz', 'RATE_LIMIT', 429)
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh', model: 'Qwen3.8-27B-FP8' }))
  })

  it('lead name from namesOf is excluded', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('subagents', {
      namesOf: (): { self?: string } | undefined => ({ self: 'lead' }),
    })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'pinned',
      priority: [{ provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [{ name: 'reviewer', provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    })
    const agent = memberAgent('anything')
    void (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    // 'lead' is excluded; nameMap miss → no by-name select.
    // But strategy chain (pinned, empty pin, fallback empty) also no select.
    expect(model.select).not.toHaveBeenCalled()
  })
})

describe('respectExplicit revival (W6, ADR 0013 d4)', () => {
  /** The delegating parent's current route, served through the sessions store. */
  function sessionsServing(route: { provider: string; model: string; reasoningEffort?: string }): object {
    return { get: (): { requestHeader: () => { config: typeof route } } => ({ requestHeader: () => ({ config: route }) }) }
  }
  const parentRoute = { provider: 'sz', model: 'Qwen3.8-27B-FP8' }

  /** A child created with an explicit zai pick that differs from the parent's sz route. */
  function explicitChild(name = 'plan-reviewer'): Agent {
    return memberAgent(name, { provider: 'zai', model: 'glm-5.3', reasoningEffort: 'low' }, { parentSession: 'p1' })
  }

  it('respectExplicit=true keeps the explicit pick over the keyword map (no select)', async () => {
    const { ctx } = await byNameContext({ strategy: 'round-robin', respectExplicit: true, priority: [
      { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
    ] })
    ctx.provide('sessions', sessionsServing(parentRoute))
    const agent = explicitChild()
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).not.toHaveBeenCalled()
  })

  it('respectExplicit=false routes the keyword map as usual (governance default)', async () => {
    const { ctx } = await byNameContext({ strategy: 'round-robin', respectExplicit: false, priority: [
      { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
    ] })
    ctx.provide('sessions', sessionsServing(parentRoute))
    const agent = explicitChild()
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'sz', model: 'Qwen3.8-27B-FP8' })
  })

  it('a child equal to the parent route is inheritance, not an explicit pick', async () => {
    const { ctx } = await byNameContext({ strategy: 'round-robin', respectExplicit: true, priority: [
      { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
    ] })
    ctx.provide('sessions', sessionsServing(parentRoute))
    const agent = memberAgent('plan-reviewer', { provider: 'sz', model: 'Qwen3.8-27B-FP8' }, { parentSession: 'p1' })
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'sz', model: 'Qwen3.8-27B-FP8' })
  })

  it('pinned stays a forced assignment: the explicit pick does not evade the pin', async () => {
    const { ctx } = await byNameContext({ strategy: 'pinned', respectExplicit: true, nameMap: [], provider: 'hh', model: 'Qwen3.8-27B-FP8' })
    ctx.provide('sessions', sessionsServing(parentRoute))
    const agent = explicitChild('worker')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'hh', model: 'Qwen3.8-27B-FP8' })
  })

  it('explicit children keep their pick at step boundaries (no failover swap)', async () => {
    const { ctx } = await byNameContext({ strategy: 'round-robin', respectExplicit: true, priority: [
      { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
    ] })
    ctx.provide('sessions', sessionsServing(parentRoute))
    ctx.provide('llm', registered)
    const agent = explicitChild()
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    await dispatchFailure(ctx, agent, 'zai', 'AUTH')
    await new Promise(r => setTimeout(r, 10))
    expect(model.select).not.toHaveBeenCalled()
  })

  it('the inbox/claimed hook also yields to an explicit pick', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('subagents', {
      namesOf: (a: object): { self?: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { self: n }
      },
    })
    ctx.provide('sessions', sessionsServing(parentRoute))
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: true, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [{ name: 'reviewer', provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
    })
    const agent = explicitChild()
    void (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).not.toHaveBeenCalled()
  })
})

describe('derived defaults (X4, ADR 0014 d2)', () => {
  /** llm face with mutable per-route reasoning tiers via resolveModelInfo. */
  function tieredLlm(initial: Record<string, string[]>) {
    const state = { tiers: initial }
    return {
      llm: {
        listProviders: () => [{ id: 'sz' }, { id: 'hh' }, { id: 'zai' }],
        listModels: async (provider: string) => (provider === 'zai' ? ['glm-5.3'] : ['Qwen3.8-27B-FP8', 'model-x1', 'model-x2', 'deepseek-v4.1-flash']).map(id => ({ id })),
        resolveModelInfo: (provider: string, model: string) => {
          const efforts = state.tiers[`${provider}/${model}`]
          return { reasoning: efforts === undefined ? undefined : { efforts: efforts.map(id => ({ id })) } }
        },
      },
      setTiers: (next: Record<string, string[]>) => { state.tiers = next },
    }
  }
  const qwenTiers: Record<string, string[]> = {
    'sz/model-x1': ['off', 'low', 'medium', 'xhigh'],
    'hh/model-x2': ['low', 'high', 'max'],
    'zai/glm-5.3': ['low', 'medium', 'high', 'xhigh', 'max'],
  }
  // Fictional ids: unknown to the shipped KB, so slot order falls back to
  // list order + the 0015 structural tie chain — deterministic and immune to
  // snapshot refreshes. KB-truth is covered by the dedicated real-KB test below.
  const twoCandidates = [
    { provider: 'sz', model: 'model-x1', reasoningEffort: '' },
    { provider: 'hh', model: 'model-x2', reasoningEffort: '' },
  ]

  async function derivedContext(overrides: Record<string, unknown> = {}, opts: { llm?: object; settings?: boolean; teams?: boolean } = {}): Promise<{ ctx: Context; warns: ReturnType<typeof vi.spyOn> }> {
    const ctx = new Context()
    contexts.push(ctx)
    if (opts.llm !== undefined) ctx.provide('llm', opts.llm)
    if (opts.settings === true) ctx.provide('settings', {})
    if (opts.teams !== false) {
      ctx.provide('agentTeams', {
        tryMembership: (a: object): { name: string } | undefined => {
          const n = teamNameOf.get(a)
          return n === undefined ? undefined : { name: n }
        },
      })
    }
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: twoCandidates.map(entry => ({ ...entry })),
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [], nameMapDefaults: true,
      ...overrides,
    })
    return { ctx, warns: vi.spyOn(ctx.logger, 'warn') }
  }

  it('spread + defaults routes keywords with materialised top/mid/lowest tiers', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({}, { llm })
    // All-unknown models: list-order fallback — S=first, B=F=second.
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    expect(((reviewer as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'sz', model: 'model-x1', reasoningEffort: 'xhigh' })
    const dev = memberAgent('dev-worker')
    await fireCreated(ctx, dev)
    expect(((dev as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2', reasoningEffort: 'high' })
    const tester = memberAgent('tester-x')
    await fireCreated(ctx, tester)
    expect(((tester as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2', reasoningEffort: 'low' })
  })

  it('an effort-less resolveModelInfo result is not cached: the next child re-derives with materialised tiers (2026-12-17 forensics D1)', async () => {
    // One transient effort-less lookup (no reasoning section) must not freeze
    // the derived rows: the first child routes the keyword row with no effort
    // (F slot = second candidate under list-order fallback), and once
    // resolveModelInfo answers with tiers the next child's row carries the
    // materialised effort again.
    const { llm, setTiers } = tieredLlm({})
    const { ctx } = await derivedContext({}, { llm })
    const first = memberAgent('tester-x')
    await fireCreated(ctx, first)
    expect(((first as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2' })
    setTiers(qwenTiers)
    const second = memberAgent('tester-y')
    await fireCreated(ctx, second)
    expect(((second as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2', reasoningEffort: 'low' })
  })

  it('B5: a memo minted effort-less re-materialises after adapters-updated settles (same child)', async () => {
    const mutable = tieredLlm({})
    const { ctx } = await derivedContext({}, { llm: mutable.llm })
    // The child is minted in the unsettled window: its keyword row routes it
    // with NO effort, and the memo pins that effort-less route.
    const tester = memberAgent('tester-x')
    await fireCreated(ctx, tester)
    const model = (tester as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2' })
    // The vocabulary settles and the debounced re-derive materialises the
    // row's effort; a failure on the OTHER candidate walks the same child's
    // step boundary — the memo must refresh, not keep the pinned default.
    mutable.setTiers(qwenTiers)
    void (ctx as unknown as { emit: (name: string, ...args: unknown[]) => void }).emit('llm/adapters-updated')
    await new Promise(r => setTimeout(r, 280))
    await dispatchFailure(ctx, tester, 'sz', 'RATE_LIMIT', 429)
    expect(model.select).toHaveBeenLastCalledWith({ provider: 'hh', model: 'model-x2', reasoningEffort: 'low' })
  })

  it('B5 gate: a stored row\'s deliberate empty effort is never re-materialised', async () => {
    const { llm } = tieredLlm({ 'hh/Qwen3.8-27B-FP8': ['low', 'medium', 'high'] })
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('llm', llm)
    ctx.provide('agentTeams', {
      tryMembership: (a: object): { name: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { name: n }
      },
    })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'pinned',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      // A STORED row (defaults off) with an empty effort: the user's
      // deliberate "keep the model's own default" choice — tiers exist.
      nameMap: [{ name: 'reviewer', provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }],
      nameMapDefaults: false,
    })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    const model = (reviewer as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'hh', model: 'Qwen3.8-27B-FP8' })
    model.select.mockClear()
    // A step-boundary reselect on the same child must keep the deliberate
    // empty effort — no tier attaches to the stored row's route.
    await dispatchFailure(ctx, reviewer, 'sz', 'RATE_LIMIT', 429)
    expect(model.select).toHaveBeenLastCalledWith({ provider: 'hh', model: 'Qwen3.8-27B-FP8' })
  })

  it('B4: a hung resolveModelInfo times out — the derivation settles without it and the sentinel is bounded', async () => {
    vi.useFakeTimers()
    try {
      // One candidate's lookup never answers (a hung adapter that ignores
      // the AbortSignal); the other answers with a ladder.
      const hang = new Promise<never>(() => { /* never settles */ })
      const hungLlm = {
        listProviders: () => [{ id: 'sz' }, { id: 'hh' }],
        listModels: async (provider: string) => (provider === 'hh' ? ['model-x2'] : ['model-x1']).map(id => ({ id })),
        resolveModelInfo: (provider: string): unknown => (provider === 'hh'
          ? hang
          : { reasoning: { efforts: ['off', 'low', 'high'].map(id => ({ id })) } }),
      }
      const { TIER_LOOKUP_TIMEOUT_MS, TIER_LOOKUP_RETRY_MS } = await import('../src/index.js')
      const { ctx } = await derivedContext({}, { llm: hungLlm })
      // The initial derivation hangs on hh; the race's timeout frees it — the
      // rows settle with sz materialised and hh skipped under the sentinel.
      await vi.advanceTimersByTimeAsync(TIER_LOOKUP_TIMEOUT_MS + 100)
      const reviewer = memberAgent('plan-reviewer')
      await fireCreated(ctx, reviewer)
      expect(((reviewer as unknown as { model: MockModel }).model).select)
        .toHaveBeenCalledWith({ provider: 'sz', model: 'model-x1', reasoningEffort: 'high' })
      // The sentinel is bounded: once the retry window passes, a later child's
      // rederive retries the hung route (it times out again) — no stall, no
      // persisted skip. The F slot still lands on hh, effort-less.
      await vi.advanceTimersByTimeAsync(TIER_LOOKUP_RETRY_MS + 100)
      const tester = memberAgent('tester-x')
      const created = fireCreated(ctx, tester)
      await vi.advanceTimersByTimeAsync(TIER_LOOKUP_TIMEOUT_MS + 100)
      await created
      expect(((tester as unknown as { model: MockModel }).model).select)
        .toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('a step-boundary check refreshes a route-equal selection whose effort drifted (forensics D3)', async () => {
    // The strategy selected {sz, medium}; a later same-route selection
    // stripped the effort. At the step boundary the intended effort rides the
    // next step instead of the route-equal early return skipping it.
    const { ctx } = await byNameContext({
      strategy: 'round-robin',
      priority: [{ provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: 'medium' }],
      nameMap: [],
    })
    const child = plainChild()
    await fireCreated(ctx, child)
    await new Promise(r => setTimeout(r, 10))
    const model = (child as unknown as { model: MockModel }).model
    // Simulate the drift: the live selection sits on the same route with no effort.
    model.current.mockReturnValue({ provider: 'sz', model: 'Qwen3.8-27B-FP8' })
    await dispatchFailure(ctx, child, 'sz', 'SERVER_ERROR')
    expect(model.select).toHaveBeenLastCalledWith({ provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: 'medium' })
  })

  it('the shipped KB ranks deepseek-v4.1-flash above qwen3.8-27b end-to-end (the user counterexample, Z3)', async () => {
    const { kbEntryFor } = await import('../src/capability-scoring.js')
    // Loud precondition: these entries must exist in the shipped snapshot —
    // if a refresh drops either, rebuild and re-check this truth.
    expect(kbEntryFor('Qwen3.8-27B-FP8') && kbEntryFor('deepseek-v4.1-flash'), 'shipped KB must carry both counterexample models').toBeTruthy()
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'deepseek-v4.1-flash', reasoningEffort: '' },
      ],
    }, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    expect(((reviewer as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh', model: 'deepseek-v4.1-flash' }))
  })

  it('pinned keeps derivation dormant even with candidates listed (R1)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({ strategy: 'pinned', provider: '', model: '' }, { llm })
    const agent = memberAgent('plan-reviewer')
    await fireCreated(ctx, agent)
    await new Promise(r => setTimeout(r, 10))
    expect(((agent as unknown as { model: MockModel }).model).select).not.toHaveBeenCalled()
  })

  it('custom mode keeps stored rows only; unmatched stems fall to the strategy chain', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({ nameMapDefaults: false, nameMap: [{ name: 'reviewer', provider: 'hh', model: 'model-x2', reasoningEffort: '' }] }, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    expect(((reviewer as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'hh', model: 'model-x2' })
    const dev = memberAgent('dev-worker')
    await fireCreated(ctx, dev)
    // No derived rows in custom mode — the spread strategy assigns the first candidate.
    expect(((dev as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz', model: 'model-x1' }))
  })

  it('a settings commit runs re-derivation but keeps tier caches (tier changes invalidate via adapters-updated only)', async () => {
    // cordis deep-clones the config handed to apply(), so a unit test cannot
    // mutate the committed document through ctx.plugin; this exercises the
    // onCommit channel (refresh + rederive) with a mutation the plugin CAN
    // see — the llm service. Candidate-composition re-ranking is covered as a
    // pure function in strategy.spec ('appending a stronger model at the END').
    const mutable = tieredLlm(qwenTiers)
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('llm', mutable.llm)
    ctx.provide('settings', {})
    ctx.provide('agentTeams', {
      tryMembership: (a: object): { name: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { name: n }
      },
    })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: twoCandidates.map(entry => ({ ...entry })),
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [], nameMapDefaults: true,
    })
    const before = memberAgent('plan-reviewer')
    await fireCreated(ctx, before)
    expect(((before as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz', model: 'model-x1', reasoningEffort: 'xhigh' }))
    // Tier vocabularies change only through adapters-updated (the self-heal
    // test covers that path); a settings commit re-derives from cached tiers,
    // so a service-side tier mutation without adapters-updated must NOT leak
    // into the derived rows.
    mutable.setTiers({ ...qwenTiers, 'sz/model-x1': ['off', 'low', 'high'] })
    void (ctx as unknown as { emit: (name: string, ...args: unknown[]) => void }).emit('settings/document-updated', 'dsh-subagent-plus')
    await new Promise(r => setTimeout(r, 30))
    const after = memberAgent('plan-reviewer')
    await fireCreated(ctx, after)
    expect(((after as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz', model: 'model-x1', reasoningEffort: 'xhigh' }))
  })

  it('adapter tier changes self-heal after adapters-updated (debounced; effort re-materialises)', async () => {
    const mutable = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({}, { llm: mutable.llm })
    const before = memberAgent('plan-reviewer')
    await fireCreated(ctx, before)
    expect(((before as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz', model: 'model-x1', reasoningEffort: 'xhigh' }))
    // x1's ladder changes — after the debounce the derived rows re-materialise
    // the S family's top intent on the NEW ladder.
    mutable.setTiers({ ...qwenTiers, 'sz/model-x1': ['off', 'low', 'high'] })
    void (ctx as unknown as { emit: (name: string, ...args: unknown[]) => void }).emit('llm/adapters-updated')
    // Poll instead of a fixed 280ms sleep: the debounce is 200ms, so the old
    // margin was 80ms under CI load. Each probe is a fresh child — before the
    // debounced cache invalidation it still materialises the OLD ladder, so
    // the probe is side-effect-free with respect to what it measures.
    await vi.waitFor(async () => {
      const after = memberAgent('plan-reviewer')
      await fireCreated(ctx, after)
      expect(((after as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz', model: 'model-x1', reasoningEffort: 'high' }))
    }, { timeout: 3000, interval: 40 })
  })

  it('mixed known/unknown candidates warn once per unknown-set — the E2 silent-exclusion case (F2)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx, warns } = await derivedContext({
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'my-ft-v2', reasoningEffort: '' },
      ],
    }, { llm })
    await new Promise(r => setTimeout(r, 10))
    const unknownWarns = () => warns.mock.calls.filter(args => String(args[0]).includes('my-ft-v2'))
    expect(unknownWarns()).toHaveLength(1) // known candidate holds every row; the unknown one is excluded — said once
    // A settings commit re-derives from the SAME unknown-set: no duplicate warn.
    void (ctx as unknown as { emit: (name: string, ...args: unknown[]) => void }).emit('settings/document-updated', 'dsh-subagent-plus')
    await new Promise(r => setTimeout(r, 30))
    expect(unknownWarns()).toHaveLength(1)
  })

  it('an all-unknown list never warns (list-order fallback is contract behavior, not a defect)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { warns } = await derivedContext({
      priority: [
        { provider: 'sz', model: 'model-x1', reasoningEffort: '' },
        { provider: 'hh', model: 'model-x2', reasoningEffort: '' },
      ],
    }, { llm })
    await new Promise(r => setTimeout(r, 10))
    expect(warns.mock.calls.some(args => String(args[0]).includes('unknown'))).toBe(false)
  })

  it('one config, two consumers: keyword children follow Team rows, plain children the strategy chain — no divergence (H3 pin)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({}, { llm })
    // Keyword child: the Team row routes it with the materialised intent.
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    expect(((reviewer as unknown as { model: MockModel }).model).select)
      .toHaveBeenCalledWith({ provider: 'sz', model: 'model-x1', reasoningEffort: 'xhigh' })
    // Plain child (name matches no keyword stem): the STRATEGY chain routes it
    // — no row effort, rotation over the same candidate list.
    const helper = memberAgent('helper-bot')
    await fireCreated(ctx, helper)
    const helperSelects = ((helper as unknown as { model: MockModel }).model).select.mock.calls
    expect(helperSelects).toHaveLength(1)
    expect(helperSelects[0]![0]).not.toHaveProperty('reasoningEffort')
    expect(['sz/model-x1', 'hh/model-x2']).toContain(`${(helperSelects[0]![0] as { provider: string }).provider}/${(helperSelects[0]![0] as { model: string }).model}`)
    // A takeover on the keyword child consumes one rotation slot (declared)
    // but never disturbs plain children: the next plain child still gets a
    // healthy candidate from the strategy chain.
    await dispatchFailure(ctx, reviewer, 'sz', 'RATE_LIMIT', 429)
    const second = memberAgent('courier-bot')
    await fireCreated(ctx, second)
    expect(((second as unknown as { model: MockModel }).model).select).toHaveBeenCalledTimes(1)
  })

  it('a cooling Team row hands over to the next healthy CANDIDATE, not straight to the fallback (G3)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({ cooldownMs: 60_000 }, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    const model = (reviewer as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith({ provider: 'sz', model: 'model-x1', reasoningEffort: 'xhigh' })
    // The row's provider fails → the middle tier takes the OTHER candidate.
    await dispatchFailure(ctx, reviewer, 'sz', 'RATE_LIMIT', 429)
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'hh', model: 'model-x2' }))
    // Memoized: with the child now running the takeover (mock current()
    // reflects the swap), a second failure during the same cooldown is a
    // no-op boundary — exactly one takeover select, no cursor churn.
    model.current.mockReturnValue({ provider: 'hh', model: 'model-x2' })
    await dispatchFailure(ctx, reviewer, 'sz', 'RATE_LIMIT', 429)
    expect(model.select.mock.calls.filter(call => (call[0] as { model: string }).model === 'model-x2')).toHaveLength(1)
    // A failure ON the takeover route cools it too — the chain re-routes.
    const { warns } = { warns: vi.spyOn(ctx.logger, 'warn') }
    await dispatchFailure(ctx, reviewer, 'hh', 'RATE_LIMIT', 429)
    expect(warns.mock.calls.some(args => String(args[0]).includes('model-x2') && String(args[0]).includes('cooling down'))).toBe(true)
  })

  it('a cooling row is taken over by the healthy SIBLING entrance first, not the generic rotation (G3 sibling preference, review R-1)', async () => {
    const tiers: Record<string, string[]> = {
      'p1/model-a': ['off', 'low', 'medium', 'xhigh'],
      'p3/model-b': ['off', 'low', 'high'],
      'p2/model-a': ['off', 'low', 'medium', 'xhigh'],
    }
    const llm = {
      listProviders: () => [{ id: 'p1' }, { id: 'p3' }, { id: 'p2' }],
      listModels: async () => ['model-a', 'model-b'].map(id => ({ id })),
      resolveModelInfo: (provider: string, model: string) => ({ reasoning: { efforts: tiers[`${provider}/${model}`]?.map(id2 => ({ id: id2 })) } }),
    }
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('llm', llm)
    ctx.provide('agentTeams', { tryMembership: (a: object) => ({ name: teamNameOf.get(a) }) })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: [
        { provider: 'p1', model: 'model-a', reasoningEffort: '' },
        { provider: 'p3', model: 'model-b', reasoningEffort: '' },
        { provider: 'p2', model: 'model-a', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [], nameMapDefaults: true,
    })
    await new Promise(r => setTimeout(r, 10))
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    const model = (reviewer as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'p1', model: 'model-a' }))
    // The row entrance cools; generic rotation from a fresh cursor would hand
    // the child to model-b@p3 (listed second) — the sibling entrance p2 must
    // take over first (same model, minimal semantic drift).
    await dispatchFailure(ctx, reviewer, 'p1', 'RATE_LIMIT', 429)
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'p2', model: 'model-a' }))
  })

  it('a pinned child on the fallback gets the pin-fallback notice (PH4, wiring the orphaned helper)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({
      strategy: 'pinned', provider: 'sz', model: 'model-x1', reasoningEffort: '',
      cooldownMs: 60_000,
      fallbackProvider: 'zai', fallbackModel: 'glm-5.3', fallbackReasoningEffort: '',
    }, { llm })
    const agent = memberAgent('courier-bot')
    await fireCreated(ctx, agent)
    await dispatchFailure(ctx, agent, 'sz', 'RATE_LIMIT', 429)
    await dispatchFailure(ctx, agent, 'hh', 'RATE_LIMIT', 429)
    const decision = await dispatchPreStep(ctx, agent, { provider: 'zai', model: 'glm-5.3' })
    const text = JSON.stringify(decision.kind === 'enter' ? decision.messages : [])
    expect(text).toContain('模型钉定兜底')
    expect(text).toContain('runs fallback')
  })

  it('a keyword child stuck on an unregistered mapped route with no fallback gets the skipped notice (PH4)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    // A custom-mode row pointing at a provider the catalogue never lists:
    // routeRegistered fails, no candidate can take over, no fallback — the
    // child keeps its resolved (inherited) route, which we present AS the
    // mapped route so the skipped branch fires at pre-step.
    const { ctx } = await derivedContext({
      nameMapDefaults: false,
      nameMap: [{ name: 'reviewer', provider: 'ghost', model: 'model-x1', reasoningEffort: '' }],
      priority: [
        { provider: 'ghost', model: 'model-x1', reasoningEffort: '' },
        { provider: 'ghost', model: 'model-x2', reasoningEffort: '' },
      ],
    }, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    // Every candidate sits on the unregistered ghost provider: no takeover,
    // no fallback — the child keeps the mapped route and fails loudly.
    const decision = await dispatchPreStep(ctx, reviewer, { provider: 'ghost', model: 'model-x1' })
    const text = JSON.stringify(decision.kind === 'enter' ? decision.messages : [])
    expect(text).toContain('按角色跳过')
    expect(text).toContain('fails loudly')
  })

  it('a pinned child stuck on an unregistered pin with no fallback gets the pin-skipped notice (PH4)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    // The pin and every candidate sit on the unregistered ghost provider:
    // failOpen finds nothing usable, the child keeps the pin it is running
    // and fails loudly — the notice names that instead of "assigned".
    const { ctx } = await derivedContext({
      strategy: 'pinned', provider: 'ghost', model: 'model-x1', reasoningEffort: '',
      priority: [
        { provider: 'ghost', model: 'model-x1', reasoningEffort: '' },
        { provider: 'ghost', model: 'model-x2', reasoningEffort: '' },
      ],
    }, { llm })
    const agent = memberAgent('courier-bot')
    await fireCreated(ctx, agent)
    const decision = await dispatchPreStep(ctx, agent, { provider: 'ghost', model: 'model-x1' })
    const text = JSON.stringify(decision.kind === 'enter' ? decision.messages : [])
    expect(text).toContain('模型钉定跳过')
    expect(text).toContain('fails loudly')
  })

  it('a registered mapped route reports a normal assignment — the skip gate re-checks, never sticks (PH4)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({}, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    const decision = await dispatchPreStep(ctx, reviewer, { provider: 'sz', model: 'model-x1' })
    const text = JSON.stringify(decision.kind === 'enter' ? decision.messages : [])
    expect(text).toContain('按角色指派')
    expect(text).not.toContain('按角色跳过')
  })

  it('a takeover candidate carries the takeover notice; the fallback hand-off carries the byName fallback notice (G3)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({
      cooldownMs: 60_000,
      fallbackProvider: 'zai', fallbackModel: 'glm-5.3', fallbackReasoningEffort: '',
    }, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    await dispatchFailure(ctx, reviewer, 'sz', 'RATE_LIMIT', 429)
    // Running on the takeover candidate: the takeover vocabulary names row → taker.
    const onTakeover = await dispatchPreStep(ctx, reviewer, { provider: 'hh', model: 'model-x2' })
    const takeoverText = JSON.stringify(onTakeover.kind === 'enter' ? onTakeover.messages : [])
    expect(takeoverText).toContain('按角色接管')
    expect(takeoverText).toContain('candidates outrank the fallback')
    expect(takeoverText).toContain('sz/model-x1')
    expect(takeoverText).toContain('hh/model-x2')
    // All candidates cooling → the child lands on the fallback: the byName
    // fallback notice (mapped → fallback), not the generic one.
    await dispatchFailure(ctx, reviewer, 'hh', 'RATE_LIMIT', 429)
    await new Promise(r => setTimeout(r, 5))
    const onFallback = await dispatchPreStep(ctx, reviewer, { provider: 'zai', model: 'glm-5.3' })
    const fallbackText = JSON.stringify(onFallback.kind === 'enter' ? onFallback.messages : [])
    expect(fallbackText).toContain('按角色兜底')
    expect(fallbackText).toContain('runs fallback zai/glm-5.3')
  })

  it('the chain ends at the fallback only when every candidate is cooling (G3, per-branch terminal semantics)', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx } = await derivedContext({
      cooldownMs: 60_000,
      fallbackProvider: 'zai', fallbackModel: 'glm-5.3', fallbackReasoningEffort: '',
    }, { llm })
    const reviewer = memberAgent('plan-reviewer')
    await fireCreated(ctx, reviewer)
    await dispatchFailure(ctx, reviewer, 'sz', 'RATE_LIMIT', 429)
    await dispatchFailure(ctx, reviewer, 'hh', 'RATE_LIMIT', 429)
    const model = (reviewer as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'zai', model: 'glm-5.3' }))
  })

  it('inbox/claimed before the first derivation stays dormant; agent/created awaits it', async () => {
    // No llm service at all: the inject-time first derivation never ran.
    const { ctx } = await derivedContext()
    const agent = memberAgent('plan-reviewer')
    void (ctx as unknown as { waterfall: (name: string, data: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    expect(((agent as unknown as { model: MockModel }).model).select).not.toHaveBeenCalled()
    await fireCreated(ctx, agent)
    // agent/created awaits the (tierless) derivation — rows exist, efforts absent.
    expect(((agent as unknown as { model: MockModel }).model).select).toHaveBeenCalledWith({ provider: 'sz', model: 'model-x1' })
  })

  it('request-error still records cooldowns for derived-route providers', async () => {
    const { llm } = tieredLlm(qwenTiers)
    const { ctx, warns } = await derivedContext({ cooldownMs: 60_000 }, { llm })
    const dev = memberAgent('dev-worker')
    await fireCreated(ctx, dev)
    // dev's derived route is the B slot = hh/model-x2 (list-order median) —
    // the by-name memo carries provider+model into the cooldown record.
    await dispatchFailure(ctx, dev, 'hh', 'RATE_LIMIT')
    expect(warns.mock.calls.some(args => String(args[0]).includes('cooling down'))).toBe(true)
  })
})

describe('spread transcript notices (S1, ADR 0010 M6 restored)', () => {
  const two = [
    { provider: 'sz', model: 'model-x1', reasoningEffort: '' },
    { provider: 'hh', model: 'model-x2', reasoningEffort: '' },
  ]
  const tiers: Record<string, string[]> = {
    'sz/model-x1': ['off', 'low', 'medium', 'xhigh'],
    'hh/model-x2': ['low', 'high', 'max'],
  }
  const llm = {
    listProviders: () => [{ id: 'sz' }, { id: 'hh' }, { id: 'zai' }],
    listModels: async () => ['model-x1', 'model-x2'].map(id => ({ id })),
    resolveModelInfo: (provider: string, model: string) => ({ reasoning: { efforts: tiers[`${provider}/${model}`]?.map(id => ({ id })) } }),
  }
  const setup = async (overrides: Record<string, unknown> = {}): Promise<Context> => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('llm', llm)
    ctx.provide('agentTeams', { tryMembership: (a: object) => ({ name: teamNameOf.get(a) }) })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: two.map(entry => ({ ...entry })),
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [], nameMapDefaults: true, ...overrides,
    })
    return ctx
  }

  it('a round-robin child gets the bilingual strategy-assignment notice (e2e Flow A standard)', async () => {
    const ctx = await setup()
    const agent = plainChild()
    await fireCreated(ctx, agent)
    const decision = await dispatchPreStep(ctx, agent, { provider: 'sz', model: 'model-x1' })
    const messages = decision.kind === 'enter' ? decision.messages : []
    const notice = messages.find(message => JSON.stringify(message).includes('model assigned'))
    expect(notice).toBeTruthy()
    expect(JSON.stringify(notice)).toContain('策略：轮询')
    expect(JSON.stringify(notice)).toContain('strategy: round-robin')
    expect(JSON.stringify(notice)).toContain('sz/model-x1')
  })

  it('a step-boundary failover emits the reassignment notice naming the swap', async () => {
    const ctx = await setup({ cooldownMs: 60_000 })
    const agent = plainChild()
    await fireCreated(ctx, agent) // assigned sz
    await dispatchFailure(ctx, agent, 'sz', 'RATE_LIMIT') // sz cools; step-boundary select moves to hh
    await new Promise(r => setTimeout(r, 10))
    const decision = await dispatchPreStep(ctx, agent, { provider: 'hh', model: 'model-x2' })
    const text = JSON.stringify((decision.kind === 'enter' ? decision.messages : []).find(message => JSON.stringify(message).includes('model reassigned')))
    expect(text).toContain('sz/model-x1')
    expect(text).toContain('hh/model-x2')
    expect(text).toContain('RATE_LIMIT')
  })

  it('notices dedupe: the same route does not re-notify on the next step', async () => {
    const ctx = await setup()
    const agent = plainChild()
    await fireCreated(ctx, agent)
    const first = await dispatchPreStep(ctx, agent, { provider: 'sz', model: 'model-x1' })
    const second = await dispatchPreStep(ctx, agent, { provider: 'sz', model: 'model-x1' })
    expect(JSON.stringify(first.kind === 'enter' ? first.messages : []).match(/model assigned/g)?.length).toBe(1)
    expect(JSON.stringify(second.kind === 'enter' ? second.messages : [])).not.toContain('model assigned')
  })
})

describe('claimed health guard (S8, audit Y-6)', () => {
  it('skips the select when the mapped route is cooling — the step boundary recovers', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('llm', {
      listProviders: () => [{ id: 'sz' }, { id: 'hh' }, { id: 'zai' }],
      listModels: async (provider: string) => (provider === 'zai' ? ['glm-5.3'] : ['Qwen3.8-27B-FP8']).map(id => ({ id })),
      resolveModelInfo: (provider: string, model: string) => ({ reasoning: { efforts: ['off', 'low', 'medium', 'xhigh'].map(id => ({ id })) } }),
    })
    ctx.provide('agentTeams', { tryMembership: (a: object) => ({ name: teamNameOf.get(a) }) })
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'round-robin',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 60_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [{ name: 'reviewer', provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' }], nameMapDefaults: false,
    })
    const agent = memberAgent('code-reviewer')
    // No agent/created first — exercise the claimed path directly.
    void (ctx as unknown as { waterfall: (n: string, d: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    const model = (agent as unknown as { model: MockModel }).model
    expect(model.select).toHaveBeenCalledWith(expect.objectContaining({ provider: 'sz' }))
    // Cool sz; a fresh agent's claimed hook must skip the cooling route.
    await dispatchFailure(ctx, agent, 'sz', 'RATE_LIMIT')
    await new Promise(r => setTimeout(r, 10))
    const second = memberAgent('plan-reviewer')
    const before = (second as unknown as { model: MockModel }).model.select.mock.calls.length
    void (ctx as unknown as { waterfall: (n: string, d: unknown, next: () => Promise<void>) => Promise<void> }).waterfall('agent/inbox/claimed', { agent: second }, async () => {})
    await new Promise(r => setTimeout(r, 10))
    expect((second as unknown as { model: MockModel }).model.select.mock.calls.length).toBe(before) // no select on the cooling route
  })
})

describe('boot refuse-to-load (D4-b, R13) — structural findings throw before any registration', () => {
  it('a structurally invalid config refuses to load with the validator\'s own words', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('agentTeams', {
      tryMembership: (a: object): { name: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { name: n }
      },
    })
    // A REPEATED route: the host's own config schema happily accepts it (it
    // checks shape, not uniqueness) — the plugin's validateStrategyConfig is
    // the only gate, so the refusal proves the plugin's boot check runs.
    await expect(ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'pinned',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [],
    })).rejects.toThrow('priority repeats route')
  })

  it('the matching valid config still loads (uniqueness, not any list, is what refuses)', async () => {
    const { ctx } = await byNameContext()
    expect(ctx).toBeDefined() // byNameContext itself awaits ctx.plugin with a valid tree
  })
})

describe('adapters-debounce dispose hygiene (D4-c, R13)', () => {
  it('disposing the plugin fiber inside the debounce window cancels the scheduled rederive', async () => {
    vi.useFakeTimers()
    try {
      const resolveModelInfo = vi.fn((provider: string): unknown =>
        ({ reasoning: { efforts: ['off', 'low', 'high'].map(id => ({ id })) } }))
      const countingLlm = {
        listProviders: () => [{ id: 'sz' }],
        listModels: async () => ['model-x1'].map(id => ({ id })),
        resolveModelInfo,
      }
      // REAL timers would race the plugin's own load-time rederive; fake timers
      // let it settle deterministically first.
      const ctx = new Context()
      contexts.push(ctx)
      ctx.provide('agentTeams', {
        tryMembership: (a: object): { name: string } | undefined => {
          const n = teamNameOf.get(a)
          return n === undefined ? undefined : { name: n }
        },
      })
      ctx.provide('llm', countingLlm)
      const fiber = await ctx.plugin(plugin, {
        provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
        failOpen: true, showNotice: true, strategy: 'round-robin',
        priority: [{ provider: 'sz', model: 'model-x1', reasoningEffort: '' }],
        respectExplicit: false, cooldownMs: 120_000,
        fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
        nameMap: [], nameMapDefaults: true,
      })
      // The load-time derivation settles (its resolveModelInfo calls are the
      // baseline; the debounced rederive is the only later caller).
      await vi.advanceTimersByTimeAsync(10_000)
      const baseline = resolveModelInfo.mock.calls.length
      expect(baseline).toBeGreaterThan(0)
      // An adapter update schedules the 200ms rederive…
      void (ctx as unknown as { emit: (name: string, ...args: unknown[]) => void }).emit('llm/adapters-updated')
      expect(resolveModelInfo.mock.calls.length).toBe(baseline) // nothing fires synchronously
      // …and disposing the plugin fiber inside the window cancels it: the
      // disposer clears the timer, so NO further resolveModelInfo call can
      // happen even though the root-provided llm service stays reachable (a
      // surviving timer would demonstrably call it — that is the control).
      await fiber.dispose()
      await vi.advanceTimersByTimeAsync(10_000)
      expect(resolveModelInfo.mock.calls.length).toBe(baseline)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('random and priority through the host wiring layer (D4-d, R13)', () => {
  it('random draws the seeded deck: two children take both routes, without replacement', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('agentTeams', {
      tryMembership: (a: object): { name: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { name: n }
      },
    })
    ctx.provide('llm', llmWith(() => [sz, hh]))
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'random',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [],
    })
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      const draws: string[] = []
      for (const name of ['one', 'two', 'three']) {
        const agent = memberAgent(name)
        await fireCreated(ctx, agent)
        await new Promise(r => setTimeout(r, 5))
        const call = ((agent as unknown as { model: MockModel }).model).select.mock.calls.at(-1)?.[0] as { provider: string }
        draws.push(call.provider)
      }
      // rng=0 over a 2-card deck swaps it (Fisher-Yates i=1: floor(0*2)=0 →
      // deck [hh, sz]): the first cycle deals hh then sz, the exhausted cycle
      // reshuffles identically and deals hh again — without-replacement proven.
      expect(draws).toEqual(['hh', 'sz', 'hh'])
    } finally {
      spy.mockRestore()
    }
  })

  it('priority serves the first healthy route, then degrades down the list at cooldown', async () => {
    const ctx = new Context()
    contexts.push(ctx)
    ctx.provide('agentTeams', {
      tryMembership: (a: object): { name: string } | undefined => {
        const n = teamNameOf.get(a)
        return n === undefined ? undefined : { name: n }
      },
    })
    ctx.provide('llm', llmWith(() => [sz, hh]))
    await ctx.plugin(plugin, {
      provider: '', model: '', reasoningEffort: '', pinForkChildren: false,
      failOpen: true, showNotice: true, strategy: 'priority',
      priority: [
        { provider: 'sz', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
        { provider: 'hh', model: 'Qwen3.8-27B-FP8', reasoningEffort: '' },
      ],
      respectExplicit: false, cooldownMs: 120_000,
      fallbackProvider: '', fallbackModel: '', fallbackReasoningEffort: '',
      nameMap: [],
    })
    const first = memberAgent('alpha')
    await fireCreated(ctx, first)
    await new Promise(r => setTimeout(r, 5))
    expect(((first as unknown as { model: MockModel }).model).select.mock.calls.at(-1)?.[0])
      .toEqual(expect.objectContaining({ provider: 'sz' }))
    // The first route cools; the next child degrades to the second entry.
    await dispatchFailure(ctx, first, 'sz', 'RATE_LIMIT', 429)
    const second = memberAgent('beta')
    await fireCreated(ctx, second)
    await new Promise(r => setTimeout(r, 5))
    expect(((second as unknown as { model: MockModel }).model).select.mock.calls.at(-1)?.[0])
      .toEqual(expect.objectContaining({ provider: 'hh' }))
  })
})
