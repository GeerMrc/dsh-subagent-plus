import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { badgedNameOrder, childTintedLabel, labelPlan, resolveBadgeText, type LocalizedBadgeText } from '../../src/client/model-label.js'

const address = { mode: 'continuable' }

describe('labelPlan (round-4 label treatments)', () => {
  it('tints and prefixes a child session\'s collapsed trigger', () => {
    expect(labelPlan(address, 'trigger')).toEqual({ tinted: true, prefixed: true })
  })

  it('prefixes the root-menu current-value rows for every session, amber never', () => {
    expect(labelPlan(address, 'menu')).toEqual({ tinted: false, prefixed: true })
    expect(labelPlan(null, 'menu')).toEqual({ tinted: false, prefixed: true })
  })

  it('prefixes a main session\'s trigger without the amber tint', () => {
    expect(labelPlan(null, 'trigger')).toEqual({ tinted: false, prefixed: true })
    expect(labelPlan(undefined, 'trigger')).toEqual({ tinted: false, prefixed: true })
  })

  it('keeps dropdown option rows on the official look in every session', () => {
    expect(labelPlan(address, 'option')).toEqual({ tinted: false, prefixed: false })
    expect(labelPlan(null, 'option')).toEqual({ tinted: false, prefixed: false })
  })

  it('keeps the legacy amber predicate as a thin alias over the plan', () => {
    expect(childTintedLabel(address, 'trigger')).toBe(true)
    expect(childTintedLabel(address, 'menu')).toBe(false)
    expect(childTintedLabel(null, 'trigger')).toBe(false)
  })
})

describe('badgedNameOrder (official fallback order, extracted pure)', () => {
  it('leads with the badge on the collapsed trigger', () => {
    expect(badgedNameOrder('trigger')).toBe('badge-first')
  })

  it('leads with the name in menus and option rows', () => {
    expect(badgedNameOrder('menu')).toBe('name-first')
    expect(badgedNameOrder('option')).toBe('name-first')
  })
})

describe('resolveBadgeText (official-default replication input)', () => {
  it('shows a literal as itself', () => {
    expect(resolveBadgeText('Pro')).toBe('Pro')
  })

  it('takes the required English entry from a translation map', () => {
    expect(resolveBadgeText({ en: 'Pro', zh: '专业' })).toBe('Pro')
  })

  it('degrades to empty text when a malformed map lacks the English entry', () => {
    expect(resolveBadgeText({ fr: 'Pro' })).toBe('')
  })
})

describe('resolveBadgeText (resolver path — active-language resolution, R9 C-1)', () => {
  it('runs a translation map through the handed-in resolver', () => {
    // The official resolveText walks the active language's fallback chain;
    // this stand-in models the zh side of it.
    const resolveText = (text: LocalizedBadgeText): string => (typeof text === 'string' ? text : text.zh ?? text.en)
    expect(resolveBadgeText({ en: 'Recommended', zh: '推荐' }, resolveText)).toBe('推荐')
  })

  it('hands a literal to the resolver instead of bypassing it', () => {
    const seen: string[] = []
    const resolveText = (text: LocalizedBadgeText): string => {
      seen.push(typeof text === 'string' ? text : 'map')
      return 'resolved'
    }
    expect(resolveBadgeText('Pro', resolveText)).toBe('resolved')
    expect(seen).toEqual(['Pro'])
  })

  it('never lets a malformed map reach the resolver', () => {
    const seen: string[] = []
    const resolveText = (text: LocalizedBadgeText): string => {
      seen.push(typeof text === 'string' ? text : 'map')
      return 'resolved'
    }
    expect(resolveBadgeText({ fr: 'Pro' }, resolveText)).toBe('')
    expect(seen).toEqual([])
  })
})

describe('model-label seat wiring (source assertions)', () => {
  const entry = readFileSync(join(process.cwd(), 'src', 'client', 'index.ts'), 'utf8')
  const label = readFileSync(join(process.cwd(), 'src', 'client', 'model-label.tsx'), 'utf8')

  it('registers the official model-label seat from the client entry', () => {
    expect(entry).toContain('ctx.slots.inject(MODEL_LABEL_SLOT')
    expect(entry).toContain('name: MODEL_LABEL_SLOT')
  })

  it('declares the seat and tints with the amber identity token', () => {
    expect(label).toContain("'conversation.input.model.label'")
    expect(label).toContain('var(--dsw-alias-state-warn-primary)')
  })

  it('renders the provider prefix inside the official-default form', () => {
    expect(label).toContain('data-dsmp-provider')
    expect(label).toContain('`${provider.id}/`')
  })

  it('replicates the official default order: badge before the name on the trigger, after it in menus', () => {
    expect(label).toContain("placement === 'trigger'")
    expect(label).toContain(`<>{badgeTag}{' '}{name}</>`)
    expect(label).toContain(`<>{name}{' '}{badgeTag}</>`)
  })

  it('hands the label the official locale resolver through the registration inject factory', () => {
    expect(entry).toContain('resolveText: text => ctx.locale.resolveText(text)')
    expect(label).toContain('resolveText?: BadgeTextResolver')
  })

  it('restates the official badged-name geometry over data-dsmp anchors', () => {
    const styles = readFileSync(join(process.cwd(), 'src', 'client', 'settings-styles.ts'), 'utf8')
    for (const anchor of ['data-dsmp-badged-name', 'data-dsmp-badged-name-text', 'data-dsmp-badge']) {
      expect(label, `${anchor} must be rendered by the label`).toContain(anchor)
    }
    for (const declaration of ['display: inline-flex', 'gap: 4px', 'vertical-align: baseline', 'text-overflow: ellipsis', 'flex: none']) {
      expect(styles, `${declaration} is the official .badgedName/.badgedNameText/.badge geometry`).toContain(declaration)
    }
  })
})
