/**
 * The plugin's child-window roster on the official Session panel: a
 * `conversation.session.panel.section` entry (list kind — several entries
 * stack, Environment first) plus the section title's count on
 * `conversation.session.panel.section.actions`. The official subagents
 * activity lists each session's own descendants, so a child without children
 * shows no subagent section at all; this entry lists the ROOT session's
 * descendants in child windows only — roots keep the official section. Rows
 * order the way the official section does (running first, latest first), the
 * current session's row anchors at one third of the panel viewport when the
 * panel opens, and the roster never folds — the anchor row must stay visible,
 * and the official fold of an all-settled list would show zero rows. Both
 * registrations ride `slots.inject` dormancy: hosts that never declare the
 * seats (before v0.2.3-alpha.1) never run the callbacks, and disabling the
 * plugin removes the entries and restores the official panel untouched.
 * @module dsh-subagent-plus/client/roster-section
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { SessionListState, SessionSnapshot } from '@deepseek-ai/dsh-api-session-controller/client'
// Type-only: 'sessions' (list + refreshProjections) on the client context.
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type { SubagentAddress } from '@deepseek-ai/dsh-subagent/client'
// Type-only: the official section-seat declarations (SlotMap merges, owner
// props) plus 'uiSession.sessionStatus' and 'uiWorkspace'.
import type {} from '@deepseek-ai/dsh-client-ui-session-panel/client'
import type {} from '@deepseek-ai/dsh-client-ui-session-status/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import { IconCheckOutlineRegular, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime, Translate } from '@deepseek-ai/dsh-client-ui-slots/client'
import { NS, type LocaleKey } from './locales.js'
import {
  anchorScrollTop, flattenRosterRows, orderRosterRows, relativeTimeText, rosterTickMs, rootSessionOf,
  type RosterRow, type RosterSessionId, type RosterStatuses,
} from './roster-logic.js'

/** The section's registration id, which also keys its title count. */
export const ROSTER_SECTION_ID = 'subagent-plus.roster'
/** The official multi-contributor section seat the roster registers on. */
export const ROSTER_SECTION_SLOT = 'conversation.session.panel.section'
/** The official keyed seat for a section title's trailing content. */
export const ROSTER_SECTION_ACTIONS_SLOT = 'conversation.session.panel.section.actions'

/** Status view with nothing running, for hosts without the status service. */
const EMPTY_STATUSES: RosterStatuses = new Map()

/** Business face of the roster section: live status, navigation, catalog warming. */
export interface RosterInjected {
  /** Live session statuses; bound to the component as `useStatus`. */
  readonly hooks: { readonly status: HostObservable<RosterStatuses> }
  /** Open the child session's window in the main view. */
  readonly openChild: (address: SubagentAddress) => void
  /**
   * Read the root's catalog projection and its held children's, so the roster
   * can list descendants whose projections the client has not read yet.
   * @param rootId - root session whose descendants the section lists.
   */
  readonly prepare: (rootId: RosterSessionId) => void
}

/** Full props of the roster section component. */
export type RosterSectionProps =
  PropsRuntime<typeof ROSTER_SECTION_SLOT>
  & InjectFace<RosterInjected>
  & PropsLocale<typeof NS>

/** Full props of the section title's count. */
export type RosterSectionCountProps =
  PropsRuntime<typeof ROSTER_SECTION_ACTIONS_SLOT>
  & PropsLocale<typeof NS>

/**
 * Read the root's catalog projection and its held children's — the official
 * `prepareCatalog` fidelity: the root alone would leave grandchild catalogs
 * cold, so every non-external entry is read too, skipping branches the list
 * marks migration-required or error. Missing services make the pass a no-op:
 * the section then lists whatever projections are already held.
 * @param ctx - client root context.
 * @param rootId - root session whose descendants the section lists.
 */
async function warmRoster(ctx: ClientContext, rootId: RosterSessionId): Promise<void> {
  const sessions = ctx.get('sessions')
  if (sessions === undefined) return
  await sessions.refreshProjections(rootId)
  const parent = sessions.list.getSnapshot().projectionsBySession[rootId]
  if (parent?.state !== 'ready') return
  for (const entry of parent.values.subagentCatalog ?? []) {
    if (entry.mode === 'external') continue
    const state = sessions.list.getSnapshot()
    if (state.byId[entry.id]?.formatStatus === 'migration-required'
      || state.projectionsBySession[entry.id]?.state === 'migration-required'
      || state.projectionsBySession[entry.id]?.state === 'error') continue
    await sessions.refreshProjections(entry.id)
  }
}

/**
 * Build the roster's registration face. Every service is reached through
 * `ctx.get` per call, never a static inject: a once-at-load `ctx.get` reads
 * `undefined` while the providing fiber is not yet active, and hosts of the
 * 0.2.x line (the engines range admits them) must keep loading this client
 * half. `ctx.get` of a missing service returns `undefined` and does not throw.
 * @param ctx - client root context.
 * @returns the face the registrations hand their components.
 */
export function rosterFace(ctx: ClientContext): RosterInjected {
  return {
    hooks: {
      status: {
        getSnapshot: () => ctx.get('uiSession.sessionStatus')?.getSnapshot() ?? EMPTY_STATUSES,
        subscribe: (listener: () => void) => ctx.get('uiSession.sessionStatus')?.subscribe(listener) ?? (() => {}),
      },
    },
    openChild: address => { ctx.get('uiWorkspace')?.openSession(address) },
    prepare: rootId => { void warmRoster(ctx, rootId) },
  }
}

/** One roster row, in the panel's shared row markup: the body is the action. */
function RosterItemRow({ row, now, rowRef, openChild, dismissOverlay, t }: {
  readonly row: RosterRow
  readonly now: number
  /** Ref onto the current session's row, for the open-time anchor. */
  readonly rowRef: ((element: HTMLDivElement | null) => void) | undefined
  readonly openChild: RosterInjected['openChild']
  readonly dismissOverlay: () => void
  readonly t: Translate<LocaleKey>
}): ReactNode {
  const statusLabel = t(row.status === 'running'
    ? 'roster.status.running'
    : row.status === 'done' ? 'roster.status.done' : 'roster.status.inactive')
  const dotState = row.status === 'running' ? 'ongoing' : row.status === 'done' ? 'done' : 'idle'
  const time = relativeTimeText(row.time, now, t)
  const address = row.address
  const content = (
    <>
      <span data-row-part="icon" aria-hidden="true"><StateDot state={dotState} /></span>
      <span data-row-part="content">{row.label}</span>
    </>
  )
  // An external leaf has no address, so its row reads as plain text without an action.
  const body = address === undefined
    ? <span data-row-part="body">{content}</span>
    : (
      <button
        type="button"
        data-row-part="body"
        aria-label={t('roster.rowAria', { label: row.label, status: statusLabel })}
        onClick={() => {
          openChild(address)
          dismissOverlay()
        }}
      >
        {content}
      </button>
    )
  return (
    <div ref={row.isCurrent ? rowRef : undefined} data-session-panel-row="" data-dsmp-roster-row="" aria-current={row.isCurrent ? 'true' : undefined}>
      {body}
      <span data-row-part="trailing">
        {row.isCurrent && <IconCheckOutlineRegular size={16} aria-hidden="true" />}
        {time}
      </span>
    </div>
  )
}

/**
 * Render the root session's subagent descendants for a child window's panel:
 * the current session's root is found by parent links, its catalog flattened
 * (external leaves, migration-required branches, and cycles stop), the rows
 * ordered the way the official section orders them, and each row opens its
 * child window through the official address and closes the overlay. When the
 * panel opens, the current session's row anchors at one third of the panel
 * viewport — the panel aside remounts on every overlay open, so the anchor
 * runs once per open and never again; later user scrolling is untouched.
 * Root sessions render nothing — the official subagents section already
 * lists their descendants — and a child of a root with no subagents renders
 * nothing too, which the panel hides together with the section title.
 * @param props - the section seat's runtime props, the roster face, and copy.
 * @returns the roster rows, or null outside child windows.
 */
export function RosterSection({ useSession, useSessions, sessionId, dismissOverlay, useStatus, openChild, prepare, t }: RosterSectionProps): ReactNode {
  const subagent = useSession((snapshot: SessionSnapshot) => snapshot.subagent)
  const sessions = useSessions((state: SessionListState) => state)
  const statuses = useStatus((snapshot: RosterStatuses) => snapshot)
  const isChild = subagent !== null
  const rootId = isChild ? rootSessionOf(sessions.byId, sessionId) : null
  const rows = useMemo(
    () => rootId === null ? [] : orderRosterRows(flattenRosterRows(sessions.projectionsBySession, sessions.byId, statuses, rootId, sessionId)),
    [rootId, sessions, statuses, sessionId],
  )
  useEffect(() => {
    if (rootId !== null) prepare(rootId)
  }, [prepare, rootId])
  // One anchor per mount, when the current row's element first appears: the
  // overlay re-mounts the panel on every open, so this re-anchors each open;
  // status flips change the rows but never re-anchor, and a user scroll after
  // the anchor is never overridden. A current session pruned from the walk
  // (migration-required branch) never anchors — nothing to anchor to.
  const anchoredRef = useRef(false)
  const currentRowRef = useRef<HTMLDivElement | null>(null)
  const setCurrentRow = (element: HTMLDivElement | null): void => { currentRowRef.current = element }
  const hasCurrentRow = rows.some(row => row.isCurrent)
  useLayoutEffect(() => {
    if (anchoredRef.current || !hasCurrentRow) return
    const row = currentRowRef.current
    if (row === null) return
    const container = row.closest<HTMLElement>('[data-session-panel]')
    if (container === null) return
    const rowTopInContainer = row.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
    const target = anchorScrollTop(rowTopInContainer, container.clientHeight)
    if (Number.isFinite(target)) container.scrollTop = target
    anchoredRef.current = true
  }, [hasCurrentRow])
  // The roster's clock, mirroring the official activity section (which clocks
  // running rows every second, settled rows every 30s, nothing at 0): the
  // ages were frozen at each render's Date.now(), so a docked panel's rows
  // aged only on unrelated re-renders. The state starts at mount and the
  // effect re-arms on tick changes, sets `now` immediately (an idle tab's
  // stale render turns honest the moment the effect runs), and cleans its
  // interval up.
  const [now, setNow] = useState((): number => Date.now())
  const tickMs = rosterTickMs(rows)
  useEffect(() => {
    if (tickMs === 0) return
    setNow(Date.now())
    const timer = setInterval(() => { setNow(Date.now()) }, tickMs)
    return () => { clearInterval(timer) }
  }, [tickMs])
  if (rootId === null || rows.length === 0) return null
  return (
    <div data-dsmp-roster-section="">
      {rows.map(row => (
        <RosterItemRow
          key={row.id}
          row={row}
          now={now}
          rowRef={row.isCurrent ? setCurrentRow : undefined}
          openChild={openChild}
          dismissOverlay={dismissOverlay}
          t={t}
        />
      ))}
    </div>
  )
}

/**
 * Render the section title's descendant count, mirroring the official
 * activity count: absent on root sessions (the official section owns them)
 * and when the root has no subagents. Statuses do not change the count, so
 * the component needs only the list state.
 * @param props - the keyed seat's runtime props.
 * @returns the count, or null outside child windows or without subagents.
 */
export function RosterSectionCount({ useSession, useSessions, sessionId }: RosterSectionCountProps): ReactNode {
  const subagent = useSession((snapshot: SessionSnapshot) => snapshot.subagent)
  const sessions = useSessions((state: SessionListState) => state)
  if (subagent === null) return null
  const rootId = rootSessionOf(sessions.byId, sessionId)
  const rows = flattenRosterRows(sessions.projectionsBySession, sessions.byId, EMPTY_STATUSES, rootId, sessionId)
  if (rows.length === 0) return null
  return <span data-dsmp-roster-count="">{rows.length}</span>
}
