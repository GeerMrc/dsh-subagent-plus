/**
 * Amber child-route label on the official model seat: registers the
 * `conversation.input.model.label` slot (single, session-scope, inline —
 * declared by `dsh-client-ui-model-selection`, rendered by `ModelSelect`'s
 * `renderModelLabel` with an official-default fallback) so a delegated
 * session's input bar shows the provider-qualified route in the plugin's
 * amber identity color. Main sessions and the child's dropdown rows
 * replicate the official default (badge before the name on the trigger,
 * after it in menus) — the seat has no null-fallback, a registered single
 * contributor renders for every session it serves.
 *
 * This is the wayfinding the retired input-bar badge carried (0.1.0): on
 * host v0.2.3-alpha.3+ the official selector already shows the child's
 * route, so the amber tint is the only information this adds.
 * @module dsh-subagent-plus/client/model-label
 */
import type { SessionSnapshot } from '@deepseek-ai/dsh-api-session-controller/client'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
// Type-only: merges the session-scope seat props (useSession/useProjection)
// into the client type faces.
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
// Value: Tag is a baseline external (ui-primitives), the same face the
// settings card already imports for tooltips and icons.
import { Tag } from '@deepseek-ai/dsh-client-ui-primitives'
import type { LocaleKey } from './locales.js'

/** Provider-authored model badge as the seat hands it over; `text` is one
 *  literal or translations keyed by lowercase language id (required `en`). */
export interface ModelBadgeView {
  text: string | Record<string, string>
  tone: 'neutral' | 'info' | 'success' | 'warning'
}

/** The label-seat owner shape, reached structurally: the declaring package
 *  has no resolvable 0.3.0-rc.1 npm type face, so this view mirrors
 *  `ModelLabelOwner` (provider identity, catalog model, placement, selected). */
export interface ModelLabelOwnerView {
  provider: { id: string; name: string }
  model: { id: string; name: string; badge?: ModelBadgeView | undefined }
  placement: 'trigger' | 'menu' | 'option'
  selected: boolean
}

// The seat is declared by a package this plugin cannot depend on at this
// host line (its 0.3.0-rc.1 type face is not published), so the plugin
// merges the slot name into the SlotMap face itself; dispatch at runtime
// goes by the official declaration — this only enables the typed
// registration in the client entry.
declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface SlotMap {
    'conversation.input.model.label': {
      kind: 'single'
      scope: 'session'
      inline: true
      owner: ModelLabelOwnerView
    }
  }
}

/** The seat this module registers on. */
export const MODEL_LABEL_SLOT = 'conversation.input.model.label'

/** Standard session-scope seat props plus the locale seat. */
export type ModelLabelProps = PropsRuntime<typeof MODEL_LABEL_SLOT> & PropsLocale<LocaleKey> & ModelLabelOwnerView

/**
 * Whether this label render takes the amber child-route form: delegated
 * sessions on the collapsed trigger only — the dropdown rows keep the
 * official catalog look (provider identity is visible there as group
 * headings) and main sessions keep the official default outright.
 * @param subagent - the session snapshot's `subagent` marker; `null` on a
 *  top-level session.
 * @param placement - where the seat renders this label.
 * @returns whether to tint the label amber with the provider-qualified route.
 */
export function childTintedLabel(subagent: object | null | undefined, placement: ModelLabelOwnerView['placement']): boolean {
  return subagent !== null && subagent !== undefined && placement === 'trigger'
}

/**
 * Resolve a badge's provider-authored text for display: a literal shows
 * itself; a translation map takes its required English entry (the seat does
 * not hand the owner a locale resolver).
 * @param text - the badge's literal or translations.
 * @returns the text to display.
 */
export function resolveBadgeText(text: ModelBadgeView['text']): string {
  return typeof text === 'string' ? text : text.en ?? ''
}

/** Amber inline tint on the child's trigger label; geometry stays the seat's. */
const childRouteStyle = { color: 'var(--dsw-alias-state-warn-primary)' } as const

/** One label render for the model seat: the amber provider-qualified route
 *  on a child's trigger, the official default everywhere else. */
export function ModelLabel({ useSession, provider, model, placement }: ModelLabelProps) {
  const subagent = useSession((snapshot: SessionSnapshot) => snapshot.subagent)
  if (childTintedLabel(subagent, placement)) {
    const label = `${provider.id}/${model.id}`
    return <span data-dsmp-child-route style={childRouteStyle} title={label}>{label}</span>
  }
  // Official default replication (ModelSelect's renderModelLabel fallback):
  // the badge Tag precedes the name on the trigger, follows it in menus.
  const badge = model.badge
  if (badge === undefined) return model.name
  const badgeTag = <Tag tone={badge.tone}>{resolveBadgeText(badge.text)}</Tag>
  return placement === 'trigger'
    ? <>{badgeTag}{' '}{model.name}</>
    : <>{model.name}{' '}{badgeTag}</>
}
