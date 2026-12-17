/**
 * Pure roster logic for the child-window Session panel section: find the
 * current session's root, flatten the root's reachable subagent descendants,
 * and derive each row's status, time, and direct-parent navigation address.
 * Mirrors the official activity projection's walk rules (pre-order, external
 * leaves, migration-required branch stops, cycle guard) so the section's
 * semantics match the official subagents section.
 * @module dsh-subagent-plus/client/roster-logic
 */
import type { SessionListState, SessionProjectionMap, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { SubagentAddress } from '@deepseek-ai/dsh-subagent/client'

/** Session id as the session list rows carry it. */
export type RosterSessionId = SessionSummary['id']

/** One catalog entry as the session projections hold it. */
export type RosterCatalogEntry = SessionProjectionMap['subagentCatalog'][number]

/** Running flag per session id — the only status field the roster reads. */
export type RosterStatuses = ReadonlyMap<RosterSessionId, { readonly running: boolean }>

/** Lifecycle status of one roster row, the official activity item statuses. */
export type RosterRowStatus = 'running' | 'done' | 'inactive'

/** One flattened roster row. */
export interface RosterRow {
  /** Child session the row names. */
  readonly id: RosterSessionId
  /** The row's direct parent — the address's `parentSessionId`, never the root for grandchildren. */
  readonly parentSessionId: RosterSessionId
  /** Catalog mode of the child, as the address needs it. */
  readonly mode: RosterCatalogEntry['mode']
  /** Primary label: the catalog label, else the durable title, else the name. */
  readonly label: string
  /** The catalog name when a label or title showed first; else absent. */
  readonly secondaryLabel: string | undefined
  /** Whether the row names the session the panel is mounted for. */
  readonly isCurrent: boolean
  /** Row lifecycle by live status and durable turn facts. */
  readonly status: RosterRowStatus
  /** Activity time the row's trailing age text derives from. */
  readonly time: number
  /** Direct-parent navigation address; absent for external leaves. */
  readonly address: SubagentAddress | undefined
}

/** Whether one session's last turn closed and completed normally. */
function lastTurnCompleted(summary: SessionSummary | undefined): boolean {
  return summary?.projectionValues?.subagentTiming?.lastTurnCompleted === true
}

/** One catalog entry's name: continuable and external children carry one. */
function entryName(entry: RosterCatalogEntry): string {
  return entry.mode === 'continuable' || entry.mode === 'external' ? entry.name ?? entry.id : entry.id
}

/**
 * Find the root session of a child chain: walk parent links while the current
 * session is of subagent origin. A row missing from the list ends the walk at
 * the furthest ancestor the list still names, and a parent loop (corrupted
 * durable log) stops at the first revisit instead of hanging the panel.
 * @param byId - session list rows by id.
 * @param sessionId - session the panel is mounted for.
 * @returns the root session id of that chain.
 */
export function rootSessionOf(byId: SessionListState['byId'], sessionId: RosterSessionId): RosterSessionId {
  const seen = new Set<RosterSessionId>([sessionId])
  let current = sessionId
  for (;;) {
    const summary = byId[current]
    if (summary === undefined || summary.origin !== 'subagent') return current
    const parent = summary.parentId
    if (parent === undefined || seen.has(parent)) return current
    seen.add(parent)
    current = parent
  }
}

/**
 * List every reachable subagent descendant of the root as flat rows, by the
 * rules the official activity projection uses: pre-order walk of held
 * catalogs, stopping at `external` leaves, `migration-required` branches,
 * and cycles; each row keeps its direct parent for navigation and carries
 * `running` by live status or list row, `done` by the completed-turn
 * projection, else `inactive`.
 * @param projections - projection snapshots by session.
 * @param byId - session list rows by id.
 * @param statuses - live session statuses; the row's `running` falls back to the list row.
 * @param rootId - root session whose descendants are listed.
 * @param currentSessionId - session the panel is mounted for; its row is marked current.
 * @returns one flat row per reachable descendant, in pre-order catalog traversal.
 */
export function flattenRosterRows(
  projections: SessionListState['projectionsBySession'],
  byId: SessionListState['byId'],
  statuses: RosterStatuses,
  rootId: RosterSessionId,
  currentSessionId: RosterSessionId,
): RosterRow[] {
  const rows: RosterRow[] = []
  const visited = new Set<RosterSessionId>([rootId])
  const visit = (parentSessionId: RosterSessionId): void => {
    const entries = projections[parentSessionId]?.values.subagentCatalog ?? []
    for (const entry of entries) {
      if (visited.has(entry.id)) continue
      visited.add(entry.id)
      const external = entry.mode === 'external'
      const summary = byId[entry.id]
      const running = !external && (statuses.get(entry.id)?.running ?? summary?.running === true)
      const timing = external ? undefined : summary?.projectionValues?.subagentTiming
      const completed = !external && lastTurnCompleted(summary)
      const status: RosterRowStatus = running ? 'running' : completed ? 'done' : 'inactive'
      const time = running
        ? timing?.active?.since ?? entry.createdAt
        : timing?.lastTurnEndedAt ?? Math.max(summary?.updatedAt ?? 0, entry.createdAt)
      const description = entry.label || summary?.title
      const name = entryName(entry)
      rows.push({
        id: entry.id,
        parentSessionId,
        mode: entry.mode,
        label: description || name,
        secondaryLabel: description !== undefined && description !== '' ? name : undefined,
        isCurrent: entry.id === currentSessionId,
        status,
        time,
        address: external ? undefined : { parentSessionId, childSessionId: entry.id, mode: entry.mode },
      })
      const requiresMigration = summary?.formatStatus === 'migration-required'
        || projections[entry.id]?.state === 'migration-required'
      if (!external && !requiresMigration) visit(entry.id)
    }
  }
  visit(rootId)
  return rows
}

/** The translate shape the roster's pure text helpers take. */
export type RosterTranslate = (key: 'roster.time.justNow' | 'roster.time.minutes' | 'roster.time.hours' | 'roster.time.days', params?: Record<string, unknown>) => string

/**
 * The row's trailing age text: coarse relative age of `time` against `now`.
 * @param time - the row's activity time.
 * @param now - the render's clock value.
 * @param t - translates the roster's time keys.
 * @returns the age text, from `刚刚` up to whole days.
 */
export function relativeTimeText(time: number, now: number, t: RosterTranslate): string {
  const minutes = Math.floor(Math.max(0, now - time) / 60_000)
  if (minutes < 1) return t('roster.time.justNow')
  if (minutes < 60) return t('roster.time.minutes', { n: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('roster.time.hours', { n: hours })
  return t('roster.time.days', { n: Math.floor(hours / 24) })
}

/** The fold window of a section list: which rows show and how many stay hidden. */
export interface RosterFoldWindow<T> {
  /** Rows the section renders. */
  readonly shown: readonly T[]
  /** Rows held back by the fold; zero when the list does not fold. */
  readonly hidden: number
}

/**
 * The panel's fold contract over one list: show the first five rows and fold
 * the rest, but only while folding holds back two rows or more, since the
 * control takes a row itself.
 * @param rows - the section's rows in display order.
 * @returns the rows to show and the count held back.
 */
export function foldWindow<T>(rows: readonly T[]): RosterFoldWindow<T> {
  const limit = 5
  const hidden = rows.length - limit
  if (hidden < 2) return { shown: rows, hidden: 0 }
  return { shown: rows.slice(0, limit), hidden }
}
