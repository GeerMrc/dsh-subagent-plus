import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { SessionListState, SessionProjectionSnapshot, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import {
    anchorScrollTop, flattenRosterRows, orderRosterRows, relativeTimeText, rosterTickMs, rootSessionOf,
    type RosterCatalogEntry, type RosterRow, type RosterSessionId, type RosterStatuses,
  } from '../../src/client/roster-logic.js'

/** Brand lift for fixture ids: table-local strings standing in for durable session ids. */
const sid = (id: string): RosterSessionId => id as RosterSessionId

/** Minimal durable list row for the walk and status tests. */
function summary(overrides: { id: string } & {
  parentId?: string
  origin?: 'subagent'
  title?: string
  running?: boolean
  updatedAt?: number
  formatStatus?: 'migration-required'
  projectionValues?: SessionSummary['projectionValues']
}): SessionSummary {
  return {
    id: sid(overrides.id),
    displayTitle: overrides.id,
    running: overrides.running ?? false,
    retainedBy: {},
    blank: false,
    updatedAt: overrides.updatedAt ?? 0,
    origin: overrides.origin,
    title: overrides.title,
    parentId: overrides.parentId === undefined ? undefined : sid(overrides.parentId),
    formatStatus: overrides.formatStatus,
    projectionValues: overrides.projectionValues,
  }
}

/** One held catalog projection over the given entries. */
function catalog(entries: readonly RosterCatalogEntry[]): SessionProjectionSnapshot {
  return { values: { subagentCatalog: [...entries] }, state: 'ready', error: null }
}

/** Held projections keyed by fixture id. */
function held(overrides: { readonly [id: string]: SessionProjectionSnapshot }): SessionListState['projectionsBySession'] {
  const projections: Record<RosterSessionId, SessionProjectionSnapshot> = {}
  for (const [id, snapshot] of Object.entries(overrides)) projections[sid(id)] = snapshot
  return projections
}

/** One catalog row of a continuable child. */
function child(id: string, label: string, overrides: Partial<RosterCatalogEntry> = {}): RosterCatalogEntry {
  return { id: sid(id), createdAt: 1_000, mode: 'continuable', label, ...overrides }
}

const noStatuses: RosterStatuses = new Map()

describe('rootSessionOf (child chain to root)', () => {
  it('returns the parent of a depth-1 child', () => {
    const byId = {
      root: summary({ id: 'root' }),
      child: summary({ id: 'child', parentId: 'root', origin: 'subagent' }),
    }
    expect(rootSessionOf(byId, sid('child'))).toBe('root')
  })

  it('walks two subagent hops to the root', () => {
    const byId = {
      root: summary({ id: 'root' }),
      a: summary({ id: 'a', parentId: 'root', origin: 'subagent' }),
      b: summary({ id: 'b', parentId: 'a', origin: 'subagent' }),
    }
    expect(rootSessionOf(byId, sid('b'))).toBe('root')
  })

  it('passes a root session through unchanged', () => {
    const byId = { root: summary({ id: 'root' }) }
    expect(rootSessionOf(byId, sid('root'))).toBe('root')
  })

  it('stops at the furthest ancestor the list still names', () => {
    const byId = { child: summary({ id: 'child', parentId: 'missing', origin: 'subagent' }) }
    expect(rootSessionOf(byId, sid('child'))).toBe('missing')
  })

  it('stops at a parent loop instead of hanging', () => {
    const byId = {
      a: summary({ id: 'a', parentId: 'b', origin: 'subagent' }),
      b: summary({ id: 'b', parentId: 'a', origin: 'subagent' }),
    }
    expect(rootSessionOf(byId, sid('a'))).toBe('b')
  })
})

describe('flattenRosterRows (official walk semantics)', () => {
  it('lists a direct child with the root as its address parent and marks the current session', () => {
    const byId = { root: summary({ id: 'root' }), w: summary({ id: 'w', parentId: 'root', origin: 'subagent' }) }
    const rows = flattenRosterRows(held({ root: catalog([child('w', '搜索长沙天气')]) }), byId, noStatuses, sid('root'), sid('w'))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ id: 'w', parentSessionId: 'root', label: '搜索长沙天气', isCurrent: true, status: 'inactive' })
    expect(rows[0].address).toEqual({ parentSessionId: 'root', childSessionId: 'w', mode: 'continuable' })
  })

  it('gives a grandchild its DIRECT parent in the address, never the root', () => {
    const byId = {
      root: summary({ id: 'root' }),
      a: summary({ id: 'a', parentId: 'root', origin: 'subagent' }),
      g: summary({ id: 'g', parentId: 'a', origin: 'subagent' }),
    }
    const projections = { root: catalog([child('a', 'A')]), a: catalog([child('g', 'G')]) }
    const rows = flattenRosterRows(projections, byId, noStatuses, sid('root'), sid('root'))
    expect(rows.map(row => row.id)).toEqual(['a', 'g'])
    expect(rows[1].address).toEqual({ parentSessionId: 'a', childSessionId: 'g', mode: 'continuable' })
  })

  it('keeps an external leaf as a row without an address and without recursion', () => {
    const byId = { root: summary({ id: 'root' }) }
    const projections = {
      root: catalog([child('x', '外部任务', { mode: 'external', name: 'ext-1' })]),
      x: catalog([child('never', 'never')]),
    }
    const rows = flattenRosterRows(projections, byId, noStatuses, sid('root'), sid('root'))
    expect(rows).toHaveLength(1)
    expect(rows[0].address).toBeUndefined()
    expect(rows[0].label).toBe('外部任务')
  })

  it('stops the walk at a migration-required branch', () => {
    const byId = {
      root: summary({ id: 'root' }),
      m: summary({ id: 'm', parentId: 'root', origin: 'subagent', formatStatus: 'migration-required' }),
    }
    const projections = { root: catalog([child('m', 'M')]), m: catalog([child('lost', 'lost')]) }
    const rows = flattenRosterRows(projections, byId, noStatuses, sid('root'), sid('root'))
    expect(rows.map(row => row.id)).toEqual(['m'])
  })

  it('stops at a cycle without duplicating rows', () => {
    const byId = { root: summary({ id: 'root' }), a: summary({ id: 'a', parentId: 'root', origin: 'subagent' }) }
    const projections = {
      root: catalog([child('a', 'A')]),
      a: catalog([{ id: sid('root'), createdAt: 1_000, mode: 'one-shot', label: 'back' }]),
    }
    const rows = flattenRosterRows(projections, byId, noStatuses, sid('root'), sid('root'))
    expect(rows.map(row => row.id)).toEqual(['a'])
  })

  it('derives running from live statuses, with the list row as fallback', () => {
    const byId = {
      root: summary({ id: 'root' }),
      live: summary({ id: 'live', parentId: 'root', origin: 'subagent' }),
      listed: summary({ id: 'listed', parentId: 'root', origin: 'subagent', running: true }),
      idle: summary({ id: 'idle', parentId: 'root', origin: 'subagent' }),
    }
    const statuses: RosterStatuses = new Map([[sid('live'), { running: true }]])
    const rows = flattenRosterRows(
      held({ root: catalog([child('live', 'L'), child('listed', 'S'), child('idle', 'I')]) }),
      byId, statuses, sid('root'), sid('root'),
    )
    expect(rows.map(row => row.status)).toEqual(['running', 'running', 'inactive'])
  })

  it('derives done from the completed-turn projection and times rows by activity facts', () => {
    const byId = {
      root: summary({ id: 'root' }),
      done: summary({
        id: 'done', parentId: 'root', origin: 'subagent', updatedAt: 900,
        projectionValues: { subagentTiming: { settledMs: 5, lastTurnCompleted: true, lastTurnEndedAt: 800 } },
      }),
      open: summary({
        id: 'open', parentId: 'root', origin: 'subagent', running: true,
        projectionValues: { subagentTiming: { settledMs: 0, active: { since: 700, through: 750 } } },
      }),
      bare: summary({ id: 'bare', parentId: 'root', origin: 'subagent', updatedAt: 400 }),
    }
    const rows = flattenRosterRows(
      held({ root: catalog([child('done', 'D'), child('open', 'O'), child('bare', 'B')]) }),
      byId, noStatuses, sid('root'), sid('root'),
    )
    expect(rows.map(row => row.status)).toEqual(['done', 'running', 'inactive'])
    expect(rows.map(row => row.time)).toEqual([800, 700, 1_000])
  })

  it('splits done time from inactive time: plain updatedAt for done, the createdAt floor only for inactive', () => {
    const byId = {
      root: summary({ id: 'root' }),
      // A done row without a durable turn end: official semantics keep the
      // plain update stamp — never raised to the creation time.
      doneBare: summary({
        id: 'doneBare', parentId: 'root', origin: 'subagent', updatedAt: 200,
        projectionValues: { subagentTiming: { settledMs: 5, lastTurnCompleted: true } },
      }),
      // The same stamps, but inactive: the createdAt floor still applies.
      idle: summary({ id: 'idle', parentId: 'root', origin: 'subagent', updatedAt: 200 }),
    }
    const rows = flattenRosterRows(
      held({ root: catalog([child('doneBare', 'D'), child('idle', 'I')]) }),
      byId, noStatuses, sid('root'), sid('root'),
    )
    expect(rows.map(row => row.status)).toEqual(['done', 'inactive'])
    expect(rows.map(row => row.time)).toEqual([200, 1_000])
  })

  it('prefers the catalog label, falls back to the durable title, then the name', () => {
    const byId = {
      root: summary({ id: 'root' }),
      titled: summary({ id: 'titled', parentId: 'root', origin: 'subagent', title: '标题' }),
      bare: summary({ id: 'bare', parentId: 'root', origin: 'subagent' }),
    }
    const rows = flattenRosterRows(held({
      root: catalog([
        child('titled', ''),
        { id: sid('bare'), createdAt: 1_000, mode: 'continuable', label: '具名', name: 'agent-1' },
      ]),
    }), byId, noStatuses, sid('root'), sid('root'))
    expect(rows.map(row => row.label)).toEqual(['标题', '具名'])
    expect(rows[1].secondaryLabel).toBe('agent-1')
  })
})

describe('relativeTimeText (row trailing age)', () => {
  const t = (key: 'roster.time.justNow' | 'roster.time.minutes' | 'roster.time.hours' | 'roster.time.days', params?: Record<string, unknown>): string =>
    key === 'roster.time.justNow' ? '刚刚' : `${key}:${JSON.stringify(params ?? {})}`
  const now = 10 * 60_000 * 60 * 24

  it('says just now under a minute', () => {
    expect(relativeTimeText(now - 30_000, now, t)).toBe('刚刚')
  })

  it('counts whole minutes and hours', () => {
    expect(relativeTimeText(now - 5 * 60_000, now, t)).toContain('minutes')
    expect(relativeTimeText(now - 3 * 3_600_000, now, t)).toContain('hours')
  })

  it('rolls over to whole days', () => {
    expect(relativeTimeText(now - 2 * 86_400_000, now, t)).toBe('roster.time.days:{"n":2}')
  })

  it('clamps a future timestamp to just now', () => {
    expect(relativeTimeText(now + 60_000, now, t)).toBe('刚刚')
  })
})

describe('orderRosterRows (official activity order: running first, latest first)', () => {
  const row = (id: string, overrides: Partial<RosterRow> = {}): RosterRow => ({
    id: sid(id),
    parentSessionId: sid('root'),
    mode: 'continuable',
    label: id,
    secondaryLabel: undefined,
    isCurrent: false,
    status: 'done',
    time: 0,
    address: { parentSessionId: sid('root'), childSessionId: sid(id), mode: 'continuable' },
    ...overrides,
  })

  it('puts running rows ahead of settled rows', () => {
    const ordered = orderRosterRows([
      row('a', { status: 'done', time: 900 }),
      row('b', { status: 'running', time: 100 }),
      row('c', { status: 'inactive', time: 800 }),
    ])
    expect(ordered.map(r => r.id)).toEqual(['b', 'a', 'c'])
  })

  it('sorts settled rows latest first', () => {
    const ordered = orderRosterRows([
      row('old', { time: 100 }),
      row('new', { time: 900 }),
      row('mid', { time: 500 }),
    ])
    expect(ordered.map(r => r.id)).toEqual(['new', 'mid', 'old'])
  })

  it('keeps walk order on equal times (stable pre-order tiebreak)', () => {
    const ordered = orderRosterRows([row('first', { time: 500 }), row('second', { time: 500 }), row('third', { time: 500 })])
    expect(ordered.map(r => r.id)).toEqual(['first', 'second', 'third'])
  })

  it('orders non-finite times as the oldest, mirroring the official comparator', () => {
    const ordered = orderRosterRows([row('broken', { time: Number.NaN }), row('old', { time: 1 })])
    expect(ordered.map(r => r.id)).toEqual(['old', 'broken'])
  })

  it('preserves the current row and its marker through the sort', () => {
    const ordered = orderRosterRows([row('a', { time: 100 }), row('me', { time: 500, isCurrent: true })])
    expect(ordered.find(r => r.isCurrent)?.id).toBe('me')
  })
})

describe('anchorScrollTop (current row at one third of the viewport)', () => {
  it('targets the row top minus one third of the container height', () => {
    expect(anchorScrollTop(900, 600)).toBe(700)
    expect(anchorScrollTop(0, 300)).toBe(-100)
  })

  it('anchors deep rows by their content-box offset whatever the list length', () => {
    expect(anchorScrollTop(100 * 28, 84)).toBe(2800 - 28)
  })
})

describe('rosterTickMs (the roster clock, official three-state — R9 C-4)', () => {
  it('clocks any running row every second', () => {
    expect(rosterTickMs([{ status: 'running' }])).toBe(1_000)
    expect(rosterTickMs([{ status: 'done' }, { status: 'running' }, { status: 'inactive' }])).toBe(1_000)
  })

  it('clocks an all-settled roster at the official 30s relative tick', () => {
    expect(rosterTickMs([{ status: 'done' }])).toBe(30_000)
    expect(rosterTickMs([{ status: 'done' }, { status: 'inactive' }])).toBe(30_000)
    expect(rosterTickMs([{ status: 'inactive' }])).toBe(30_000)
  })

  it('clocks an empty roster off', () => {
    expect(rosterTickMs([])).toBe(0)
  })

  it('wires the tick into the section and stops freezing now at render', () => {
    const section = readFileSync(join(process.cwd(), 'src', 'client', 'roster-section.tsx'), 'utf8')
    expect(section, 'ages were frozen at render before the clock').not.toContain('now={Date.now()}')
    expect(section).toContain('const [now, setNow] = useState((): number => Date.now())')
    expect(section).toContain('const tickMs = rosterTickMs(rows)')
    expect(section).toContain('setInterval(() => { setNow(Date.now()) }, tickMs)')
    expect(section).toContain('return () => { clearInterval(timer) }')
    expect(section).toContain('now={now}')
  })
})

describe('roster and lineage seat wiring (source assertions)', () => {
  const entry = readFileSync(join(process.cwd(), 'src', 'client', 'index.ts'), 'utf8')
  const section = readFileSync(join(process.cwd(), 'src', 'client', 'roster-section.tsx'), 'utf8')
  const lineage = readFileSync(join(process.cwd(), 'src', 'client', 'lineage-title.tsx'), 'utf8')
  const styles = readFileSync(join(process.cwd(), 'src', 'client', 'settings-styles.ts'), 'utf8')

  it('registers the roster section and its count badge from the client entry behind inject dormancy', () => {
    expect(entry).toContain('ctx.slots.inject(ROSTER_SECTION_SLOT')
    expect(entry).toContain('id: ROSTER_SECTION_ID')
    expect(entry).toContain('order: 205')
    expect(entry).toContain('ctx.slots.inject(ROSTER_SECTION_ACTIONS_SLOT')
    expect(entry).toContain("key: ROSTER_SECTION_ID")
  })

  it('reaches navigation, statuses, and warming lazily and marks rows by the panel contract', () => {
    expect(section).toContain("ctx.get('uiWorkspace')")
    expect(section).toContain("ctx.get('sessions')")
    expect(section).toContain("ctx.get('uiSession.sessionStatus')")
    expect(section).toContain("data-session-panel-row")
    expect(section).toContain('data-row-part="body"')
    expect(section).toContain('data-row-part="trailing"')
  })

  it('orders rows like the official section and anchors the current row once per mount', () => {
    expect(section).toContain('orderRosterRows(flattenRosterRows(')
    expect(section).toContain('anchorScrollTop(')
    expect(section).toContain('useLayoutEffect')
    expect(section).toContain('anchoredRef')
    expect(section).toContain("closest<HTMLElement>('[data-session-panel]')")
    expect(section).not.toContain('renderFactorySlot')
    expect(section).not.toContain('foldWindow')
  })

  it('displaces the official lineage switcher one priority below it', () => {
    expect(entry).toContain('ctx.slots.inject(LINEAGE_TITLE_SLOT')
    expect(entry).toContain('priority: -1')
    expect(lineage).toContain('LINEAGE_TITLE_SLOT')
  })

  it('renders subagent crumbs in the official fallback forms and nothing for other crumbs', () => {
    expect(lineage).toContain("origin === 'subagent'")
    expect(lineage).toContain('if (!isSubagentCrumb) return null')
    expect(lineage).toContain('data-dsmp-crumb="ancestor"')
    expect(lineage).toContain('data-dsmp-crumb="current"')
    expect(lineage).toContain('onClick={openTitle}')
  })

  it('tints the roster current row amber, styles the title count by the official slot idiom, and restates the displaced crumb styles', () => {
    expect(styles).toContain("[data-dsmp-roster-row][aria-current='true'] { color: var(--dsw-alias-state-warn-primary); }")
    // The forge change-requests count and the panel's own fold control carry
    // this exact triple; the 16px activity pill is activity-kind-only.
    expect(styles).toContain("[data-dsmp-roster-count] { color: var(--dsw-alias-label-tertiary); font: var(--dsw-font-xxs-12); font-variant-numeric: tabular-nums; }")
    expect(styles).toContain("[data-slot='conversation.session.header.lineage']")
    expect(styles).toContain("data-dsmp-crumb='current'")
    // The switcher tree never mounts while this plugin is enabled (its only
    // renderer was the displaced switcher), so no tree rule may remain.
    expect(styles).not.toContain("[role='tree']")
  })

  it('keeps every dsh-subagent and session-controller import type-only', () => {
    for (const line of [...section.split('\n'), ...lineage.split('\n')]) {
      if (line.includes("from '@deepseek-ai/dsh-subagent") || line.includes("from '@deepseek-ai/dsh-api-session-controller")) {
        expect(line).toContain('import type')
      }
    }
  })
})
