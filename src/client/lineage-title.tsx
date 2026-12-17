/**
 * The child-window lineage title: displaces the official
 * `conversation.session.header.lineage` switcher (single seat — this entry
 * registers one priority below the official one, so the crumb never opens
 * the catalog popup again) and renders the official crumb fallback forms
 * instead: an ancestor crumb is the plain navigating button, the last crumb
 * is the plain current-title span. The wayfinding the switcher popup carried
 * (which child of the root this window is) lives on the Session panel's
 * roster section now — its current row tints amber and anchors on open.
 *
 * The seat dispatches for every subagent-origin crumb (replacement) and
 * additively for a root or side-conversation window's last crumb
 * (`fallback: null` there, next to the always-rendered official title), so
 * the crumb's own list-row origin decides: subagent crumbs render their
 * title, every other crumb renders nothing — a window-root guard would
 * wrongly drop ancestor titles inside side conversations whose chain
 * crosses a subagent. Disabling the plugin removes the entry and the
 * official switcher returns untouched.
 * @module dsh-subagent-plus/client/lineage-title
 */
import type { ReactNode } from 'react'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
// Type-only: the seat declaration (SlotMap merge), the session-scope standard
// kit, and the renderer's slot faces.
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'

/** The official breadcrumb seat whose switcher this entry displaces. */
export const LINEAGE_TITLE_SLOT = 'conversation.session.header.lineage'

/** Full props of the lineage title component. */
export type LineageTitleProps = PropsRuntime<typeof LINEAGE_TITLE_SLOT>

/**
 * Render one session breadcrumb crumb's title without the official switcher:
 * a subagent-origin crumb shows the official fallback form — the navigating
 * button for an ancestor, the current-title span for the window's own last
 * crumb — and every other crumb renders nothing, keeping root and
 * side-conversation windows on the official title alone.
 * @param props - the crumb's lineage owner values and the session kit.
 * @returns the crumb title, or null for non-subagent crumbs.
 */
export function LineageTitle({ lineageSessionId, displayTitle, openTitle, useSessions }: LineageTitleProps): ReactNode {
  const isSubagentCrumb = useSessions((state: SessionListState) => state.byId[lineageSessionId]?.origin === 'subagent')
  if (!isSubagentCrumb) return null
  if (openTitle !== undefined) {
    return (
      <button type="button" data-dsmp-crumb="ancestor" onClick={openTitle}>
        {displayTitle}
      </button>
    )
  }
  return <span data-dsmp-crumb="current">{displayTitle}</span>
}
