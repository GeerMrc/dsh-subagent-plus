import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  cardHeaderRowStyle,
  headerActionsStyle,
  resetButtonStyle,
  routeSelectStyle,
  selectStyle,
} from '../../src/client/settings-styles.js'
import { en } from '../../src/client/locales.js'

/**
 * Settings-card layout guards (R10, EN header overflow): the Team header
 * folded "Restore Defaults" onto two internal lines and spilled a second
 * button onto its own row under EN label widths — the header row was sized
 * for zh and had no wrap floor, the buttons had no nowrap, and one action sat
 * outside the only wrapping container. The fix follows the official fold-head
 * idiom; these assertions pin its three load-bearing decisions so a future
 * style sweep cannot silently unmake them:
 *   - the header row wraps (a fitting row is visually unchanged; an
 *     overflowing one gains a second line instead of squeezing items);
 *   - an action button's label NEVER wraps internally (the whole button, or
 *     its group, moves instead — the official .failureRetry semantics);
 *   - the trailing action group is one never-fragmenting unit that
 *     right-aligns on every wrapped line (official .foldActions + auto
 *     margin; no inner flexWrap key allowed);
 *   - the two headers that host action groups carry no flex spacer: with
 *     `margin-left: auto` on the group a leftover spacer would double up the
 *     free-space absorbers (the seven legitimate spacers in the wrap-floor
 *     field rows below the headers are out of scope and must survive).
 */
const section = readFileSync(join(process.cwd(), 'src', 'client', 'settings-section.tsx'), 'utf8')

/** One JSX element's block: from its opening tag to the closing `</div>` that
 *  ends the header row it opens (the file's indentation is stable). */
function blockFrom(marker: string): string {
  const start = section.indexOf(marker)
  expect(start, `${marker} must exist in settings-section.tsx`).toBeGreaterThan(-1)
  const end = section.indexOf('</div>', start)
  return section.slice(start, end)
}

describe('settings layout guard: header row and buttons (R10)', () => {
  it('the card header row wraps with the official two-value gap', () => {
    expect(cardHeaderRowStyle.flexWrap).toBe('wrap')
    expect(cardHeaderRowStyle.gap).toBe('4px 8px')
  })

  it('an action button never folds its own label', () => {
    expect(resetButtonStyle.whiteSpace).toBe('nowrap')
  })

  it('the header action group is one never-fragmenting right-aligned unit', () => {
    expect(headerActionsStyle.display).toBe('inline-flex')
    expect(headerActionsStyle.flex).toBe('none')
    expect(headerActionsStyle.whiteSpace).toBe('nowrap')
    expect(headerActionsStyle.margin).toBe('0 0 0 auto')
    expect('flexWrap' in headerActionsStyle, 'a flexWrap key would scatter the group across lines').toBe(false)
  })
})

describe('settings layout guard: the two action headers (R10)', () => {
  it('the Team header block carries no flex spacer and its group holds all four actions', () => {
    const block = blockFrom('<h4 id="dsmp-byname"')
    expect(block, 'the auto-margin group owns the free space; a spacer would fight it').not.toContain('flex: 1')
    expect(block).toContain('headerActionsStyle')
    // The reset button rides INSIDE the group: outside it, it is the one
    // unwrapped child the pre-R10 row squeezed hardest.
    const groupStart = block.indexOf('headerActionsStyle')
    const resetAt = block.indexOf(`aria-label={t('byname.reset')}`)
    expect(resetAt).toBeGreaterThan(groupStart)
  })

  it('the routes header block carries no flex spacer and groups its pinned selects', () => {
    const block = blockFrom('<h4 id="dsmp-routes"')
    expect(block, 'the auto-margin group owns the free space; a spacer would fight it').not.toContain('flex: 1')
    expect(block).toContain('headerActionsStyle')
  })
})

describe('settings layout guard: select footprint ceiling (R10-2, cross-locale grid)', () => {
  it('every auto-width select caps at the official enum-picker width and ellipsizes', () => {
    // The official enum-picker ceiling: max-width 240 + ellipsis + hover
    // reveal; the opened list always shows full text. Without the cap an EN
    // option string stretched its select ~2x the zh width.
    for (const style of [selectStyle, routeSelectStyle]) {
      expect(style.maxWidth).toBe(240)
      expect(style.overflow).toBe('hidden')
      expect(style.textOverflow).toBe('ellipsis')
      expect(style.whiteSpace).toBe('nowrap')
    }
  })

  it('the strategy select carries its full current value on the hover title', () => {
    const block = blockFrom("aria-label={t('strategy.label')}")
    expect(block).toContain('title={t(STRATEGY_KEYS.find')
  })

  it('EN strategy option labels carry no parenthetical duplicated by the ⓘ help', () => {
    // De-redundancy, not abbreviation: the ⓘ (strategy.help / pinnedRouteHelp)
    // already explains every strategy and the empty-pin behavior — the option
    // labels stay short so no locale can stretch the shared footprint grid.
    for (const key of ['strategy.pinned', 'strategy.round-robin', 'strategy.random', 'strategy.priority'] as const) {
      expect(en[key], `${key} must stay parenthetical-free`).not.toMatch(/[（(]/)
    }
    expect(en['strategy.pinnedPlaceholder']).toBe('Pick a pinned model…')
  })

  it('the EN defaults hint stays inside the anti-bloat ceiling', () => {
    expect(en['byname.defaultsHint'].length, 'the zh hint is ~110 chars; the EN ceiling keeps the text block near parity')
      .toBeLessThanOrEqual(260)
  })
})

describe('settings layout guard: Team action buttons — one precise word, hint-only hover (R12, user correction)', () => {
  /**
   * The four Team header buttons carry one precise EN word each (the zh
   * 4-char labels are their own compact form); a semantically complete word
   * needs NO hover replay of the full phrase, so the hover title keeps only
   * the state/semantic hints those words cannot hold (disabled reason, KB
   * date, paste format, import count) — the same shape in both locales, per
   * the user's ruling. The *Full echo keys are gone entirely.
   */
  const BUTTON_WORDS = [
    { key: 'byname.reset', word: 'Restore' },
    { key: 'byname.research.export', word: 'Export' },
    { key: 'byname.research.import', word: 'Import' },
    { key: 'byname.research.source', word: 'Scores' },
  ] as const
  const FULL_ECHO_KEYS = [
    'byname.resetFull',
    'byname.research.exportFull',
    'byname.research.importFull',
    'byname.research.sourceFull',
  ] as const

  it('EN button labels are single words and no full-phrase echo keys exist', () => {
    for (const { key, word } of BUTTON_WORDS) expect(en[key]).toBe(word)
    for (const key of FULL_ECHO_KEYS) {
      expect(Object.keys(en), `${key} was the hover-replay crutch a precise word does not need`).not.toContain(key)
      expect(section).not.toContain(`'${key}'`)
    }
  })

  it('hover titles carry the state/semantic hints only — the zh shape, no EN-only replay', () => {
    // Reset: the disabled-why vs the active hint, unprefixed.
    expect(section).toContain("t('byname.resetIdle') : t('byname.resetHint')")
    // Export: the KB-snapshot date; Import: the paste-format panel hint.
    expect(section).toContain("title={t('byname.research.hint')")
    expect(section).toContain("title={t('byname.research.importTitle')}")
    // Source: the import-count/empty state.
    expect(section).toContain("t('byname.research.sourceCount')")
    // And no composed full-phrase prefix anywhere.
    expect(section).not.toContain("} — ${t('")
  })
})
