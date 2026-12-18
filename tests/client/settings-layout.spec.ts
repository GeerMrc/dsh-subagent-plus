import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  cardHeaderRowStyle,
  headerActionsStyle,
  resetButtonStyle,
} from '../../src/client/settings-styles.js'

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
