import { describe, expect, it, vi } from 'vitest'

/** The roster section is this suite's first .tsx RUNTIME import (every other
 *  client spec imports .ts modules or reads .tsx as text), so the official
 *  primitives package needs a stub: its Tag/icons never matter to the face's
 *  behavior, and its real copy would drag host runtime code into a node
 *  environment test. */
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  IconCheckOutlineRegular: () => null,
  StateDot: () => null,
  Tag: () => null,
}))

import { rosterFace } from '../../src/client/roster-section.tsx'
import type { RosterCatalogEntry, RosterSessionId, RosterStatuses } from '../../src/client/roster-logic.js'
import type { SessionListState, SessionProjectionSnapshot } from '@deepseek-ai/dsh-api-session-controller/client'

/** Brand lift for fixture ids (table-local strings standing in for durable session ids). */
const sid = (id: string): RosterSessionId => id as RosterSessionId

/** A live list state: getSnapshot re-reads the object on EVERY call — warmRoster
 *  re-fetches it per loop iteration, so a frozen snapshot would hide skips. */
function liveList(initial: SessionListState): { getSnapshot(): SessionListState; state: SessionListState } {
  const state = initial
  return { getSnapshot: () => state, state }
}

/** One held catalog projection over the given entries. */
function catalog(entries: readonly RosterCatalogEntry[]): SessionProjectionSnapshot {
  return { values: { subagentCatalog: [...entries] }, state: 'ready', error: null }
}

interface FakeSessions {
  refreshProjections: ReturnType<typeof vi.fn>
  list: ReturnType<typeof liveList>
  /** Resolve the n-th pending refresh (test-side gate control). */
  release(nth: number): Promise<void>
}

/** A sessions service recording every refreshProjections call; each call
 *  returns a promise the test resolves (warmRoster awaits each branch). */
function fakeSessions(listState: SessionListState): FakeSessions {
  const list = liveList(listState)
  const gates: Array<[(value?: void) => void, Promise<void>]> = []
  const refreshProjections = vi.fn((id: RosterSessionId): Promise<void> => {
    let release!: (value?: void) => void
    const gate = new Promise<void>(resolve => { release = resolve })
    gates.push([release, gate])
    return gate
  })
  return {
    refreshProjections,
    list,
    /** Resolve the n-th pending refresh (in call order), then let microtasks run. */
    async release(nth: number): Promise<void> {
      const [release_] = gates[nth] ?? []
      if (release_ === undefined) throw new Error(`no pending refresh #${nth}`)
      release_()
      await Promise.resolve()
      await Promise.resolve()
    },
  }
}

/** Build the two list-state domains warmRoster reads (byId, projections); the
 *  other SessionListState members never enter the walk, so the fixture stands
 *  in for the full state the way load.spec's mockAgent doubles the Agent. */
function listState(byId: SessionListState['byId'], projections: SessionListState['projectionsBySession']): SessionListState {
  return { byId, projectionsBySession: projections } as SessionListState
}

describe('rosterFace hooks — the status seat fallback (D4-e, R13)', () => {
  it('falls back to one shared empty map when the status service is absent', () => {
    const face = rosterFace({ get: () => undefined } as never)
    const first = face.hooks.status.getSnapshot() as RosterStatuses
    expect(face.hooks.status.getSnapshot()).toBe(first)
    expect(first).toBeInstanceOf(Map)
    expect(first.size).toBe(0)
    const unsubscribe = face.hooks.status.subscribe(() => {})
    expect(typeof unsubscribe).toBe('function')
    expect(() => unsubscribe()).not.toThrow()
  })

  it('passes a present status service through', () => {
    const snapshot = new Map([['a' as never, { running: true } as never]]) as never
    let subscribed = 0
    const face = rosterFace({
      get: (name: string) => name === 'uiSession.sessionStatus'
        ? { getSnapshot: () => snapshot, subscribe: () => { subscribed += 1; return () => {} } }
        : undefined,
    } as never)
    expect(face.hooks.status.getSnapshot()).toBe(snapshot)
    face.hooks.status.subscribe(() => {})
    expect(subscribed).toBe(1)
  })
})

describe('rosterFace prepare — warmRoster over the official walk (D4-a, R13)', () => {
  const entries = (rows: Array<[id: string, mode?: RosterCatalogEntry['mode']]>): RosterCatalogEntry[] =>
    rows.map(([id, mode]) => ({ id: sid(id), createdAt: 0, mode: mode ?? 'continuable', label: id }))

  it('warms the root then recurses every eligible entry in catalog order, skipping the branches the official mirror skips', async () => {
    const byId = {
      root: { id: sid('root'), formatStatus: undefined },
      external: { id: sid('external'), formatStatus: undefined },
      listMigrated: { id: sid('listMigrated'), formatStatus: 'migration-required' },
      projMigrated: { id: sid('projMigrated'), formatStatus: undefined },
      projError: { id: sid('projError'), formatStatus: undefined },
      first: { id: sid('first'), formatStatus: undefined },
      second: { id: sid('second'), formatStatus: undefined },
    } as never as SessionListState['byId']
    const projections = {
      root: catalog(entries([['external', 'external'], ['listMigrated'], ['projMigrated'], ['projError'], ['first'], ['second']])),
      projMigrated: { values: { subagentCatalog: [] }, state: 'migration-required', error: null },
      projError: { values: { subagentCatalog: [] }, state: 'error', error: null },
      first: { values: { subagentCatalog: [] }, state: 'ready', error: null },
      second: { values: { subagentCatalog: [] }, state: 'ready', error: null },
    } as never as SessionListState['projectionsBySession']
    const sessions = fakeSessions(listState(byId, projections))
    const face = rosterFace({ get: (name: string) => name === 'sessions' ? sessions : undefined } as never)

    face.prepare(sid('root'))
    await sessions.release(0) // root refresh settles; the walk starts and synchronously issues the first eligible entry's refresh
    // external / listMigrated / projMigrated / projError are skipped without a call
    expect(sessions.refreshProjections.mock.calls.map(call => call[0])).toEqual(['root', 'first'])

    await sessions.release(1) // `first` settles; `second` issues
    expect(sessions.refreshProjections.mock.calls.map(call => call[0])).toEqual(['root', 'first', 'second'])
    await sessions.release(2) // `second` settles; the walk is done
    expect(sessions.refreshProjections.mock.calls.map(call => call[0])).toEqual(['root', 'first', 'second'])
  })

  it('stops after the root refresh when the root projection is not ready', async () => {
    const byId = { root: { id: sid('root'), formatStatus: undefined } } as never as SessionListState['byId']
    const projections = { root: { values: { subagentCatalog: [] }, state: 'loading', error: null } } as never as SessionListState['projectionsBySession']
    const sessions = fakeSessions(listState(byId, projections))
    const face = rosterFace({ get: (name: string) => name === 'sessions' ? sessions : undefined } as never)
    face.prepare(sid('root'))
    await sessions.release(0)
    expect(sessions.refreshProjections).toHaveBeenCalledTimes(1)
  })

  it('is a no-op when the sessions service is absent', async () => {
    const face = rosterFace({ get: () => undefined } as never)
    expect(() => face.prepare(sid('root'))).not.toThrow()
    await Promise.resolve()
  })
})
