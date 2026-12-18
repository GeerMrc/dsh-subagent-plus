/**
 * Inline styles for the settings section, mirroring the official settings
 * page's measured values: 13px/500 labels, 34px inputs (32px selects),
 * 0.5px hairline separators, radius 12 cards, 36×20 switches, and the
 * reversed primary save button. Interactive pseudo-classes live in one
 * injected <style> block (single-file bundle, no CSS imports); every color
 * rides a `--dsw-alias-*` semantic token.
 *
 * @module dsh-subagent-plus/client/settings-styles
 */

export const rootStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  maxWidth: 720,
  width: '100%',
} as const

export const cardStyle = {
  border: '0.5px solid var(--dsw-alias-border-l2)',
  borderRadius: 12,
  background: 'var(--dsw-alias-bg-layer-3)',
  padding: '12px 14px',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
} as const

export const fieldRowStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  padding: '12px 0',
  borderTop: '0.5px solid var(--dsw-alias-border-l2)',
} as const

export const inputStyle = {
  height: 34,
  padding: '0 12px',
  border: '0.5px solid var(--dsw-alias-border-l4)',
  borderRadius: 12,
  background: 'var(--dsw-alias-bg-layer-1)',
  color: 'var(--dsw-alias-label-primary)',
  fontSize: 13,
  lineHeight: 1.5,
  width: '100%',
  boxSizing: 'border-box',
} as const

/* Compact inline select (the dsh-websearch form): auto width so the box hugs
   its content, 32px tall, chevron tucked at the right edge. */
/** Enum select (R10-2): the closed box caps at the official enum-picker
 *  width (ModelsSection.module.css `select.input { max-width: 240px }` — "a
 *  field-width dropdown reads as a text field") and ellipsizes with the full
 *  value on the hover title — the option list itself always shows full text.
 *  Before the cap an EN option string stretched the select ~2x its zh width,
 *  breaking the card's cross-locale footprint grid; the cap is the durable
 *  floor, copy de-redundancy the immediate relief. */
export const selectStyle = {
  ...inputStyle,
  width: 'auto',
  minWidth: 0,
  maxWidth: 240,
  height: 32,
  margin: 0,
  appearance: 'none',
  WebkitAppearance: 'none',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  paddingRight: 24,
  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2381858C\' stroke-width=\'2.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 6px center',
} as const

export const hintStyle = {
  margin: 0,
  fontSize: 12,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-label-tertiary)',
} as const

export const invalidStyle = {
  ...hintStyle,
  color: 'var(--dsw-alias-state-error-primary)',
} as const

/** Hover-tooltip anchor (the dsh-websearch form): transparent, inherits the
   label color at reduced opacity, help cursor, no fixed box. */
export const infoButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  opacity: 0.6,
  cursor: 'help',
} as const

/** Page header: h3 16px/500 with the ⓘ inline, description below the heading. */
export const pageHeaderRowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
} as const

export const pageHeadingStyle = {
  margin: 0,
  fontSize: 16,
  fontWeight: 500,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  color: 'var(--dsw-alias-label-primary)',
} as const

/* Matches the settings-General row description (DeveloperToolsRow.module.css
 * 12px/18px label-secondary), not the Models page intro. */
export const pageDescriptionStyle = {
  margin: 0,
  marginTop: 4,
  fontSize: 12,
  lineHeight: '18px',
  color: 'var(--dsw-alias-label-secondary)',
} as const

/** Card heading: the h4 inside a header row — 12px/500 secondary. */
export const cardHeadingStyle = {
  margin: 0,
  fontSize: 12,
  fontWeight: 500,
  color: 'var(--dsw-alias-label-secondary)',
} as const

/** Card header row: heading + ⓘ + pending badge, then a trailing control or a
 *  headerActionsStyle group. R10: wraps like the official fold heads
 *  (ModelsSection.module.css .foldHead — `flex-wrap: wrap; gap: 4px 8px`): a
 *  fitting row is visually unchanged (the row-gap only applies between
 *  wrapped lines); an overflowing one gains a second line instead of
 *  squeezing its items — the pre-R10 no-wrap row folded the Restore button's
 *  own label under EN label widths. The limits header keeps its spacer (its
 *  right side is empty — no squeeze source). */
export const cardHeaderRowStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '4px 8px',
} as const

export const listRowStyle = {
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: 8,
  padding: 6,
  borderRadius: 12,
} as const

export const indexChipStyle = {
  fontSize: 12,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-label-tertiary)',
  fontVariantNumeric: 'tabular-nums',
  minWidth: 14,
  textAlign: 'right' as const,
} as const

export const routeNameStyle = {
  fontSize: 13,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-label-primary)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap' as const,
} as const

/* Track follows the dsh-websearch switch shape (36x20, pad 2, r10): green
   only when enabled — the advanced-fold semantics. */
export const switchStyle = (checked: boolean) => ({
  boxSizing: 'border-box' as const,
  position: 'relative' as const,
  flex: '0 0 auto' as const,
  width: 36,
  height: 20,
  padding: 2,
  border: 'none',
  borderRadius: 10,
  cursor: 'pointer',
  background: checked ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-border-l3)',
})

export const switchThumbStyle = (checked: boolean) => ({
  display: 'block' as const,
  position: 'absolute' as const,
  top: 2,
  left: 2,
  width: 16,
  height: 16,
  borderRadius: '50%',
  background: 'var(--dsw-alias-label-primary-foreground)',
  transition: 'transform 120ms ease',
  transform: checked ? 'translateX(16px)' : 'translateX(0px)',
})

export const saveButtonStyle = (disabled: boolean) => ({
  borderRadius: 12,
  padding: '5px 14px',
  fontSize: 13,
  lineHeight: 1.5,
  border: 'none',
  background: 'var(--dsw-alias-label-primary)',
  color: 'var(--dsw-alias-bg-layer-3)',
  cursor: disabled ? 'default' : 'pointer',
  opacity: disabled ? 0.4 : 1,
})

export const statusTextStyle = (tone: 'success' | 'error' | 'warn') => ({
  margin: 0,
  fontSize: 12,
  lineHeight: 1.5,
  color: tone === 'success'
    ? 'var(--dsw-alias-state-success-primary)'
    : tone === 'error'
      ? 'var(--dsw-alias-state-error-primary)'
      : 'var(--dsw-alias-state-warn-label)',
})

export const foldButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  border: 'none',
  background: 'transparent',
  color: 'var(--dsw-alias-label-secondary)',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  padding: 0,
} as const

/** Interactive pseudo-classes for the class-marked controls in one injected block. */
export const settingsCss = `
.dsmp-hover:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-4); }
.dsmp-input:focus, .dsmp-select:focus { border-color: var(--dsw-alias-state-business-primary); outline: none; }
.dsmp-invalid { border-color: var(--dsw-alias-state-error-primary) !important; }
.dsmp-switch:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-alias-focus-ring); outline-offset: 2px; }
.dsmp-pop-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
/* Open disclosure state (O2): the toggle whose panel is open — quiet fill +
   business border/text. !important is REQUIRED: these buttons carry the
   resetButtonStyle→inputStyle background/border/color trio INLINE, and a
   plain class loses the cascade to the style attribute (the .dsmp-invalid
   precedent; ADR 0016 d4). Note the trio also smothers .dsmp-hover:hover's
   fill on these buttons — pre-existing since they adopted resetButtonStyle. */
.dsmp-open { background: var(--dsw-alias-bg-layer-4) !important; border-color: var(--dsw-alias-state-business-primary) !important; color: var(--dsw-alias-state-business-primary) !important; }
@keyframes dsmp-flash {
  0% { border-color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-bg-layer-0); }
  60% { border-color: var(--dsw-alias-state-business-primary); }
  100% { }
}
.dsmp-flash { animation: dsmp-flash 1.8s ease-out 1; }
@media (prefers-reduced-motion: reduce) { .dsmp-switch, .dsmp-switch > span { transition: none; } .dsmp-flash { animation: none; } }
`

/** Route select: compact box (the closed value truncates with an ellipsis);
 *  the full route name rides the hover tooltip and option titles. R10-2: the
 *  cap tightens 280→240 to the official enum-picker width, so the EN
 *  placeholder ("Pick a pinned model…" post-trim) and zh boxes share one
 *  footprint ceiling. */
export const routeSelectStyle = {
  ...selectStyle,
  maxWidth: 240,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const

/** Label + control row (O5): one shared convention for the field rows that
 *  pair a card heading with a right-side control (添加模型/分配策略/添加映射/
 *  兜底模型) — row+center+wrap so narrow windows flow the control under the
 *  label instead of clipping; the label cluster (label [+Info] [+badge])
 *  stays nowrap. Extracted from the 分配策略/兜底 rows verbatim. */
export const fieldLabelRowStyle: React.CSSProperties = {
  ...fieldRowStyle,
  gap: 8,
  flexDirection: 'row',
  alignItems: 'center',
  flexWrap: 'wrap',
}

/** Inline-tier label row (P1, the vertical-rhythm two-tier rule): rows
 *  nested INSIDE a section block — the advancedRowStyle rhythm (8px 0, no
 *  divider; the block's own fieldRowStyle keeps the single hairline). */
export const inlineLabelRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 8,
  flexDirection: 'row',
  alignItems: 'center',
  flexWrap: 'wrap',
  padding: '8px 0',
}

/** One row inside the advanced fold: no divider — spacing separates rows, the
 *  fold header keeps the single boundary line above the group. */
export const advancedRowStyle = {
  display: 'flex',
  gap: 8,
  flexDirection: 'row',
  alignItems: 'center',
  flexWrap: 'wrap',
  padding: '8px 0',
} as const

/** Advanced row title (13px/500, primary). */
export const advancedTitleStyle = {
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--dsw-alias-label-primary)',
} as const

/** Compact horizontal action popover: one line of short text buttons, flush
 *  against the name (any margin is a dead zone that closes the popup before
 *  the pointer crosses it) with generous button hit areas. */
export const rowPopupStyle = {
  position: 'absolute' as const,
  top: '100%',
  left: 0,
  marginTop: 0,
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  padding: '4px 6px',
  background: 'var(--dsw-alias-bg-layer-1)',
  border: '0.5px solid var(--dsw-alias-border-l2)',
  borderRadius: 8,
  boxShadow: 'var(--dsw-elevation-prominent)',
  whiteSpace: 'nowrap' as const,
  zIndex: 20,
} as const

/** One popover text button (12px, quiet until hover). */
export const rowPopupButtonStyle = {
  border: 'none',
  background: 'transparent',
  padding: '4px 10px',
  borderRadius: 6,
  fontSize: 12,
  lineHeight: '18px',
  color: 'var(--dsw-alias-label-secondary)',
  cursor: 'pointer',
} as const

/* Page-lifetime rules, injected by the client entry. Three families:
 *
 * 1. Which subagent window you are in: the Session panel's roster section
 *    (child windows) tints the row of the child you have open amber — the
 *    plugin's identity color, the same token as the child-route model label
 *    — on top of the official check marker. The rule keys on the roster row's
 *    own `data-dsmp-roster-row` anchor plus the official `aria-current`, so
 *    it reaches nothing else; label and check icon inherit the tint, the
 *    trailing time keeps its own tertiary color.
 *
 * 2. The roster's section-title count: the official actions-slot idiom (the
 *    forge change-requests count and the panel's own fold control, whose
 *    css names it "the type of the counts beside the section titles") —
 *    12px tertiary tabular text. The 16px pill badge beside activity
 *    section titles is activity-kind-only in the panel's markup, not
 *    reachable by a slot section. While the reader hovers a movable title
 *    row the drag handle covers the count — seat semantics, not this rule.
 *
 * 3. The displaced lineage crumb: the lineage-title entry replaces the
 *    official switcher trigger, and the official crumb styles live in a css
 *    module the plugin cannot import, so these rules restate them — same
 *    values as `ConversationRoot.module.css` `.crumb` (cursor comes from the
 *    element: the ancestor button pointer, the current span default),
 *    `.crumbCurrent`, and the hover fill. They scope to the seat's
 *    `data-slot` wrapper (display: contents in the official renderer) plus
 *    the entry's own `data-dsmp-crumb` anchor, so nothing else in the header
 *    matches. If the host restyles its crumbs the restatement ages — pure
 *    appearance, no functional loss. The retired sibling-switcher tree never
 *    mounts while this plugin is enabled (its only renderer was the
 *    displaced switcher), and when the plugin is disabled this stylesheet is
 *    not injected at all, so no tree rule remains either way.
 *
 * 4. The model label's badged-name geometry: the official fallback that this
 *    slot content replicates lays a badged model name out with
 *    `ModelSelect.module.css` `.badgedName` (flex row, 4px gap, baseline,
 *    nowrap, capped at the seat width), `.badgedNameText` (the name
 *    ellipsizes, the badge never does — `.badge` flex none), but the seat
 *    wraps slot content in a plain span, so those rules never reach ours.
 *    Same values restated over the label's own `data-dsmp-badged-name`
 *    anchors; the badge carries its anchor on a wrapper span because Tag
 *    forwards no arbitrary props. If the host restyles its badged names the
 *    restatement ages — pure appearance, no functional loss. */
export const PAGE_STYLE_CSS = `
[data-dsmp-roster-row][aria-current='true'] { color: var(--dsw-alias-state-warn-primary); }
[data-dsmp-roster-count] { color: var(--dsw-alias-label-tertiary); font: var(--dsw-font-xxs-12); font-variant-numeric: tabular-nums; }
[data-dsmp-badged-name] {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  gap: 4px;
  vertical-align: baseline;
  white-space: nowrap;
}
[data-dsmp-badged-name-text] {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
[data-dsmp-badge] { flex: none; }
[data-slot='conversation.session.header.lineage'] [data-dsmp-crumb='ancestor'],
[data-slot='conversation.session.header.lineage'] [data-dsmp-crumb='current'] {
  display: inline-block;
  max-width: 220px;
  overflow: hidden;
  padding: 4px 8px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  font-size: 14px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
[data-slot='conversation.session.header.lineage'] [data-dsmp-crumb='current'] {
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  cursor: default;
}
@media (hover: hover) {
  [data-slot='conversation.session.header.lineage'] button[data-dsmp-crumb='ancestor']:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
`

/** Name input of a by-name mapping row (ADR 0006): the standard input face
 *  sized to a teammate-name column instead of a full-width field. */
export const nameInputStyle: React.CSSProperties = {
  ...inputStyle, width: 96, minWidth: 88, flex: '0 1 auto', height: 30,
}

/** Restore-defaults button (ADR 0015 d2, 2026-11-14 fix): a PLAIN bordered
 *  button — never the select style, whose caret background made it look like a
 *  dropdown and whose affordance belied the no-op click in defaults mode.
 *  R10: `whiteSpace: nowrap` — the official idiom keeps a button's label on
 *  one line and moves the WHOLE button (or its group) to a wrapped line
 *  instead (PluginManagerPage.module.css .failureRetry); the pre-R10 style
 *  let a squeezed button fold "Restore Defaults" onto two internal lines. */
export const resetButtonStyle: React.CSSProperties = {
  ...inputStyle,
  width: 'auto',
  height: 26,
  margin: 0,
  padding: '0 10px',
  paddingRight: 10,
  cursor: 'pointer',
  lineHeight: 1.2,
  fontSize: 12,
  whiteSpace: 'nowrap',
} as const

/** A card header's trailing action group (R10): the official fold-head actions
 *  idiom (ModelsSection.module.css .foldActions — `inline-flex; gap;
 *  margin-left: auto`) plus the never-fragment guarantee of the official
 *  tight-row buttons (.failureRetry): `flex: none` + `whiteSpace: nowrap`.
 *  When the header fits, the auto margin right-aligns the group on line 1;
 *  when it overflows, the whole group lands on the second wrapped line,
 *  still right-aligned (auto margins act per flex line) — a button's label
 *  never wraps internally and the group never scatters. Deliberate
 *  deviations from the official `.foldActions`: gap 8 keeps the card's
 *  current inter-button spacing, and no minHeight (official 28px stabilises
 *  fold toggles; this card's header rows are 26px). The inherited tradeoff:
 *  below ~400px of content width the group overflows the card edge rather
 *  than splitting — the same choice the official rows make. */
export const headerActionsStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  flex: 'none',
  margin: '0 0 0 auto',
  whiteSpace: 'nowrap',
} as const

/** "Pending save" badge for per-section dirty state (ADR 0016 d4): warn-coloured
 *  chip beside the section title, so a change is visible without scrolling to
 *  the unified footer. */
export const pendingBadgeStyle: React.CSSProperties = {
  fontSize: 11,
  lineHeight: 1.5,
  color: 'var(--dsw-alias-state-warning-primary, inherit)',
  border: '0.5px solid var(--dsw-alias-border-l4)',
  borderRadius: 999,
  padding: '0 8px',
  whiteSpace: 'nowrap',
} as const

export const chipTriggerStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  display: 'inline-flex',
  font: 'inherit',
}

/** By-name mapping row (ADR 0015 d3, superseding 0007 d7's five tracks):
 *  chip-with-remove / name input / elastic route select / effort select —
 *  the delete moved onto the chip hover, so the trailing track disappears and
 *  the elastic route select widens. */
export const nameMapRowStyle: React.CSSProperties = {
  ...listRowStyle,
  gridTemplateColumns: 'auto auto minmax(0,1fr) auto',
  alignItems: 'center',
}
