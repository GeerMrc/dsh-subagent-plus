/**
 * Pure roster logic for the child-window Session panel section: find the
 * current session's root, flatten the root's reachable subagent descendants,
 * derive each row's status, time, and direct-parent navigation address, order
 * the rows the way the official activity section does (running first, then
 * latest activity first), and compute the open-time anchor position of the
 * current session's row. The walk mirrors the official activity projection's
 * rules (pre-order, external leaves, migration-required branch stops, cycle
 * guard) so the section's semantics match the official subagents section.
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
      // Mirrors the official time split (SubagentCatalog.tsx): a done row keeps
      // the durable turn end when present, else the plain update stamp —
      // only inactive rows fall back to max(updatedAt, createdAt).
      const time = running
        ? timing?.active?.since ?? entry.createdAt
        : completed
          ? timing?.lastTurnEndedAt ?? summary?.updatedAt ?? entry.createdAt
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

/**
 * Order the roster rows the way the official activity section orders its
 * items: running rows first, every settled row (done or inactive) by latest
 * activity time first, ties keeping the pre-order walk. Non-finite times
 * order as the oldest, mirroring the official comparator's total order.
 * @param rows - the flattened roster rows in walk order.
 * @returns the same rows in display order.
 */
export function orderRosterRows(rows: readonly RosterRow[]): RosterRow[] {
  const timeOf = (row: RosterRow): number => Number.isFinite(row.time) ? row.time : Number.NEGATIVE_INFINITY
  return [...rows].sort((left, right) => {
    const leftRunning = left.status === 'running'
    const rightRunning = right.status === 'running'
    if (leftRunning !== rightRunning) return leftRunning ? -1 : 1
    return timeOf(right) - timeOf(left)
  })
}

/**
 * The scrollTop that puts one row at one third of the panel viewport's
 * height from its top, the anchor position of the current session's row.
 * @param rowTopInContainer - the row's top relative to the container's content box, in pixels (rowRect.top − containerRect.top + container.scrollTop).
 * @param containerHeight - the scroll container's client height.
 * @returns the container scrollTop that anchors the row at one third from the top.
 */
export function anchorScrollTop(rowTopInContainer: number, containerHeight: number): number {
  return rowTopInContainer - containerHeight / 3
}

/**
 * The roster's clock period, mirroring the official activity section: a
 * running row's age moves visibly every second; with every row settled the
 * coarse relative ages only need the 30-second tick; an empty roster clocks
 * off. 0 means no timer — the official's else-branch for nothing shown.
 * @param rows - the rows the section shows.
 * @returns the tick period in milliseconds (1s running / 30s settled / 0 none).
 */
export function rosterTickMs(rows: readonly Pick<RosterRow, 'status'>[]): number {
  if (rows.some(row => row.status === 'running')) return 1_000
  return rows.length > 0 ? 30_000 : 0
}
