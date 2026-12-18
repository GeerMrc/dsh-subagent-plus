/**
 * dsh-subagent-plus client half entry: registers the locale dictionaries and
 * the plugin's settings section. The bundle body is wrapped by the tsdown
 * banner into the `window.__ModuleLoader__.load({ id, factory })` contract.
 *
 * `inject` names the client services this entry binds: `slots` + `locale`
 * seat the section, `remote`/`remote.session` carry the model
 * catalogue (`remote.models` is reached lazily per call — a static inject
 * would stall this whole half on 0.2.x hosts where the namespace does not
 * exist), and `configForms` (provided by the settings shell) carries the
 * revision-fenced reads and writes of this plugin's namespace. A composition
 * without them cannot start this entry and the web boot fails loud — the
 * client half therefore requires a web-app-class composition.
 *
 * @module dsh-subagent-plus/client
 */
import type { Context } from '@deepseek-ai/cordis'
// Type-only: carries the `ctx.slots` and `ctx.locale` service faces.
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
// Type-only: the `settings.section` seat contract and the `ctx.configForms` face.
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// Type-only: the `ctx.remote` / `ctx.remote.session` faces (model catalogue).
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type { PinConfig } from '../config.js'
import { loadCatalog, type ModelCatalogResult, type ModelsCatalogResult } from './catalog-load.js'
import { en, NS, zh } from './locales.js'
import { ModelLabel, MODEL_LABEL_SLOT, type BadgeTextResolver } from './model-label.tsx'
import { LINEAGE_TITLE_SLOT, LineageTitle } from './lineage-title.tsx'
import { ROSTER_SECTION_ACTIONS_SLOT, ROSTER_SECTION_ID, ROSTER_SECTION_SLOT, RosterSection, RosterSectionCount, rosterFace } from './roster-section.tsx'
import { OfficialLimitsController, type OfficialLimitsValue } from './official-surfaces.ts'
import { SettingsSectionController, type CatalogPort, type SettingsFormPort } from './settings-controller.js'
import { UnifiedSaveController } from './unified-save.js'
import { bindSettingsSection } from './settings-section.tsx'
import { PAGE_STYLE_CSS } from './settings-styles.ts'

/** Client services this bundle binds. */
export const inject = ['slots', 'locale', 'remote', 'remote.session', 'configForms']

/** Narrow the shared config form to the controller's port shape (one boundary cast onto the host's op type). */
function asFormPort(form: { getSnapshot(): { status: string; value?: unknown; revision?: number }; subscribe(listener: () => void): () => void; mutate(ops: readonly never[], expectedRevision?: number): Promise<boolean> }): SettingsFormPort {
  return {
    getSnapshot: () => form.getSnapshot(),
    subscribe: listener => form.subscribe(listener),
    mutate: (ops, expectedRevision) => form.mutate(ops as never, expectedRevision),
  }
}

export function apply(ctx: Context): void {
  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, { zh, en }))
  // Page-lifetime styles: the roster's amber current row and the displaced
  // lineage crumb's restated official look. Light DOM only: slots render
  // without shadow roots, so a head <style> reaches the [data-slot] anchor
  // seam.
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.dsmpPage = ''
    style.textContent = PAGE_STYLE_CSS
    document.head.append(style)
    return () => { style.remove() }
  })

  // The parallel input-bar badge is retired (round 2): since host
  // v0.2.3-alpha.3 the official model selector owns the child input-bar
  // surface. Round 3 restores the badge's wayfinding role INSIDE the
  // official seat itself: the model-label slot tints a child's trigger label
  // amber with the provider-qualified route (the selector's collapsed state
  // never names the provider). Disabling this bundle removes the
  // registration and the official default renders untouched.
  ctx.slots.inject(MODEL_LABEL_SLOT, () => ctx.slots.register({
    name: MODEL_LABEL_SLOT,
    locale: NS,
    // The official seat resolves provider-authored badge text through the
    // locale service's active-language chain (ModelSelectInjected's
    // `resolveText: text => ctx.locale.resolveText(text)`); without a
    // resolver the label hard-falls to English. InjectFace passes plain
    // members through as props, so the label receives `resolveText` directly
    // (only `hooks:` members become `use*` hooks). Reading the service per
    // call keeps the resolver on the active language after a switch.
    inject: (): { resolveText: BadgeTextResolver } => ({
      resolveText: text => ctx.locale.resolveText(text),
    }),
  }, ModelLabel))

  // Session panel roster (round 5): the official subagents activity lists each
  // session's own descendants, so a child without children shows no subagent
  // section in its panel; this list-kind section entry lists the ROOT's
  // descendants in child windows only (roots keep the official section), and
  // the keyed actions entry is the section title's count badge. Both ride
  // slots.inject dormancy — hosts before v0.2.3-alpha.1 never declare these
  // seats, so the callbacks never run there. The face is built once per load;
  // its functions reach every service through ctx.get per call (the same lazy
  // pattern as the catalogue port), so nothing here needs a static inject.
  const roster = rosterFace(ctx)
  ctx.slots.inject(ROSTER_SECTION_SLOT, () => ctx.slots.register({
    name: ROSTER_SECTION_SLOT,
    id: ROSTER_SECTION_ID,
    // Between the official subagents activity (200) and side conversations (220).
    order: 205,
    label: () => t('roster.title'),
    locale: NS,
    inject: () => roster,
  }, RosterSection))
  ctx.slots.inject(ROSTER_SECTION_ACTIONS_SLOT, () => ctx.slots.register({
    name: ROSTER_SECTION_ACTIONS_SLOT,
    key: ROSTER_SECTION_ID,
    locale: NS,
  }, RosterSectionCount))

  // Lineage crumb without the switcher (round 6): the official breadcrumb seat
  // renders the catalog-switcher trigger for subagent crumbs; the Session
  // panel's roster now carries that wayfinding (amber current row, anchored on
  // open), so this entry displaces the official one — a single seat renders
  // its lowest-priority entry, and the official registration carries no
  // priority (0). The component renders the official crumb fallback forms and
  // nothing for non-subagent crumbs, so root and side windows keep exactly
  // one title. Disabling the plugin restores the official switcher untouched.
  ctx.slots.inject(LINEAGE_TITLE_SLOT, () => ctx.slots.register({
    name: LINEAGE_TITLE_SLOT,
    priority: -1,
    locale: NS,
  }, LineageTitle))

  // Settings section: the shared config form owns reads and revision-fenced
  // writes; the catalogue port adapts whichever Remote namespace this host
  // serves (`remote.models` on 0.3.0+, `remote.session.modelCatalog` earlier).
  // The models namespace is probed through ctx.get inside every load: a static
  // inject would stall this whole half on 0.2.x hosts, and a property chain
  // (`ctx.remote.models`) would throw without that inject — both ruled out in
  // the 2026-12-17 takeover review.
  const form = asFormPort(ctx.configForms.get<PinConfig>(NS))
  const catalog: CatalogPort = {
    load: () => loadCatalog({
      getModels: () => ctx.get('remote.models') as { catalog(): Promise<ModelsCatalogResult> } | undefined,
      // The 0.2.x wire view and the 0.3.0+ namespace type face intentionally
      // share no members (the RPC was removed upstream), so the boundary cast
      // goes through unknown once, here at the only legacy call site.
      loadLegacy: () => (ctx.remote.session as unknown as { modelCatalog?: () => Promise<ModelCatalogResult> }).modelCatalog?.(),
    }),
  }
  const controller = new SettingsSectionController(form, catalog)
  // Takeover surface (ADR 0003): the runtime-limits namespace is absorbed
  // into the settings card through the same keys — disabling this plugin
  // restores the official page with these values. The model-selection
  // allowlist has no editing face: the candidate list is the replacement.
  const limits = new OfficialLimitsController(asFormPort(ctx.configForms.get<OfficialLimitsValue>('subagent')))
  // One footer button, fixed commit order: the official limits namespace
  // first, the plugin's own form last.
  const save = new UnifiedSaveController([
    { key: 'limits', save: limits.save },
    { key: 'self', save: controller.save },
  ])
  ctx.effect(() => () => { controller.dispose(); limits.dispose(); save.dispose() }, 'dsh-subagent-plus: settings form subscriptions')
  // The catalogue is not part of the settings document: adapters come and go,
  // and a commit elsewhere can change which routes exist. The three additional
  // invalidations are registered unconditionally: `$on` does not validate event
  // keys, so on hosts that never emit them they stay dormant listeners, while
  // `llm/models-updated` and the credentials pair keep catalogues fresh where
  // they do fire (model lists and provider credentials both change routes).
  ctx.effect(() => ctx.remote.$on('llm/adapters-updated', () => { void controller.refreshCatalog() }), 'dsh-subagent-plus: adapter invalidations')
  ctx.effect(() => ctx.remote.$on('llm/models-updated', () => { void controller.refreshCatalog() }), 'dsh-subagent-plus: model-list invalidations')
  ctx.effect(() => ctx.remote.$on('credentials/record-updated', () => { void controller.refreshCatalog() }), 'dsh-subagent-plus: credential record invalidations')
  ctx.effect(() => ctx.remote.$on('credentials/reference-updated', () => { void controller.refreshCatalog() }), 'dsh-subagent-plus: credential reference invalidations')
  ctx.effect(() => ctx.remote.$on('settings/document-updated', () => { void controller.refreshCatalog() }), 'dsh-subagent-plus: settings invalidations')
  ctx.effect(() => ctx.on('connection/reset', () => { void controller.refreshCatalog() }), 'dsh-subagent-plus: connection generation')
  // The section stays mounted only while the host serves this namespace. The
  // official-surface controllers bind alongside: their own availability is
  // per-namespace (T7), independent of this plugin's namespace.
  ctx.effect(() => ctx.configForms.whileServed([NS], () => {
    controller.init()
    limits.init()
    return ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section',
      id: NS,
      order: 17,
      label: () => t('nav'),
      locale: NS,
    }, bindSettingsSection(controller, limits, save)))
  }), 'dsh-subagent-plus: settings section')
}
