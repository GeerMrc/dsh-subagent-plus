/**
 * Provider-qualified labels on the official model seat: registers the
 * `conversation.input.model.label` slot (single, session-scope, inline —
 * declared by `dsh-client-ui-model-selection`, rendered by `ModelSelect`'s
 * `renderModelLabel` with an official-default fallback). The collapsed
 * trigger and the root-menu current-value rows (every session) carry a small
 * provider prefix (`sz/Qwen3.8-27B-FP8`); a delegated session's trigger is
 * the amber child-identity form of the same route (the wayfinding the
 * retired input-bar badge carried — the official collapsed state never
 * names the provider). Dropdown option rows keep the official catalog look
 * (provider identity is visible there as group headings) — the seat has no
 * null-fallback, a registered single contributor renders for every session
 * it serves.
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

/** Well-formed badge text: a literal, or translations that carry the required
 *  English entry — the shape the official locale resolver accepts. */
export type LocalizedBadgeText = string | { readonly en: string; readonly [locale: string]: string }

/** Resolves localized badge text through the active language: the official
 *  locale service's `resolveText`, handed in by the label registration's
 *  inject factory as a plain prop (InjectFace maps only `hooks:` members to
 *  `use*` hooks). Malformed maps never reach it. */
export type BadgeTextResolver = (text: LocalizedBadgeText) => string

/** Standard session-scope seat props plus the locale seat and the
 *  registration's badge-text resolver. */
export type ModelLabelProps = PropsRuntime<typeof MODEL_LABEL_SLOT> & PropsLocale<LocaleKey> & ModelLabelOwnerView & { resolveText?: BadgeTextResolver }

/**
 * Which label treatment one render takes, by session kind and seat placement:
 * a delegated session's collapsed trigger is the amber child-identity form;
 * the trigger and the root-menu current-value rows (every session) carry the
 * provider prefix; the dropdown option rows keep the official catalog look
 * (provider identity is visible there as group headings).
 * @param subagent - the session snapshot's `subagent` marker; `null` on a
 *  top-level session.
 * @param placement - where the seat renders this label.
 * @returns the treatment for this render.
 */
export function labelPlan(subagent: object | null | undefined, placement: ModelLabelOwnerView['placement']): { tinted: boolean; prefixed: boolean } {
  const isChild = subagent !== null && subagent !== undefined
  return {
    tinted: isChild && placement === 'trigger',
    prefixed: placement === 'trigger' || placement === 'menu',
  }
}

/** Back-compat thin alias over {@link labelPlan} for the amber decision. */
export function childTintedLabel(subagent: object | null | undefined, placement: ModelLabelOwnerView['placement']): boolean {
  return labelPlan(subagent, placement).tinted
}

/**
 * Resolve a badge's provider-authored text for display. With a resolver the
 * text runs the official active-language fallback chain (the same
 * `resolveText: text => ctx.locale.resolveText(text)` the official model
 * seat injects); without one — the seat predates the injection, or a unit
 * context — the required English entry is the official fallback's own
 * degrade seed.
 * @param text - the badge's literal or translations.
 * @param resolveText - the registration's locale resolver, when handed in.
 * @returns the text to display.
 */
export function resolveBadgeText(text: ModelBadgeView['text'], resolveText?: BadgeTextResolver): string {
  if (typeof text === 'string') return resolveText !== undefined ? resolveText(text) : text
  // A translation map without the required English entry is malformed
  // provider data: degrade before any resolver runs.
  const en = text.en
  if (en === undefined) return ''
  return resolveText !== undefined ? resolveText({ ...text, en }) : en
}

/** Amber inline tint on the child's trigger label; geometry stays the seat's. */
const childRouteStyle = { color: 'var(--dsw-alias-state-warn-primary)' } as const

/**
 * Which of the badged name's parts leads, mirroring the official fallback's
 * order: the badge Tag precedes the name on the trigger, follows it in menus
 * and option rows.
 * @param placement - where the seat renders this label.
 * @returns `'badge-first'` for the collapsed trigger, `'name-first'` otherwise.
 */
export function badgedNameOrder(placement: ModelLabelOwnerView['placement']): 'badge-first' | 'name-first' {
  return placement === 'trigger' ? 'badge-first' : 'name-first'
}

/** One label render for the model seat: the amber provider-qualified route
 *  on a child's trigger; the official default with a small provider prefix
 *  on the trigger and root-menu current-value rows (every session); the
 *  plain official default on the dropdown option rows. */
export function ModelLabel({ useSession, provider, model, placement, resolveText }: ModelLabelProps) {
  const subagent = useSession((snapshot: SessionSnapshot) => snapshot.subagent)
  const plan = labelPlan(subagent, placement)
  if (plan.tinted) {
    const label = `${provider.id}/${model.id}`
    return <span data-dsmp-child-route style={childRouteStyle} title={label}>{label}</span>
  }
  // Official default replication (ModelSelect's renderModelLabel fallback):
  // the badge Tag precedes the name on the trigger, follows it in menus. The
  // seat wraps slot content in a plain span only, so the official
  // `.badgedName` geometry (flex row, ellipsized name, never-shrinking badge
  // — ModelSelect.module.css) is restated in PAGE_STYLE_CSS over these
  // data-dsmp anchors; the badge's wrapper span carries the anchor because
  // Tag forwards no arbitrary props.
  const badge = model.badge
  const name = (
    <span data-dsmp-badged-name-text>
      {plan.prefixed ? <span data-dsmp-provider title={provider.name}>{`${provider.id}/`}</span> : null}
      {model.name}
    </span>
  )
  if (badge === undefined) return name
  const badgeTag = <span data-dsmp-badge><Tag tone={badge.tone}>{resolveBadgeText(badge.text, resolveText)}</Tag></span>
  return (
    <span data-dsmp-badged-name>
      {badgedNameOrder(placement) === 'badge-first' ? <>{badgeTag}{' '}{name}</> : <>{name}{' '}{badgeTag}</>}
    </span>
  )
}
