import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { childTintedLabel, resolveBadgeText } from '../../src/client/model-label.js'

const address = { mode: 'continuable' }

describe('childTintedLabel (round-3 amber label decision)', () => {
  it('tints only a delegated session on the collapsed trigger', () => {
    expect(childTintedLabel(address, 'trigger')).toBe(true)
  })

  it('keeps menus and option rows on the official look even for children', () => {
    expect(childTintedLabel(address, 'menu')).toBe(false)
    expect(childTintedLabel(address, 'option')).toBe(false)
  })

  it('keeps top-level sessions on the official default in every placement', () => {
    for (const placement of ['trigger', 'menu', 'option'] as const) {
      expect(childTintedLabel(null, placement)).toBe(false)
      expect(childTintedLabel(undefined, placement)).toBe(false)
    }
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

describe('model-label seat wiring (source assertions)', () => {
  const entry = readFileSync(join(process.cwd(), 'src', 'client', 'index.ts'), 'utf8')
  const label = readFileSync(join(process.cwd(), 'src', 'client', 'model-label.tsx'), 'utf8')

  it('registers the official model-label seat from the client entry', () => {
    expect(entry).toContain('ctx.slots.inject(MODEL_LABEL_SLOT')
    expect(entry).toContain("name: MODEL_LABEL_SLOT")
  })

  it('declares the seat and tints with the amber identity token', () => {
    expect(label).toContain("'conversation.input.model.label'")
    expect(label).toContain('var(--dsw-alias-state-warn-primary)')
  })

  it('replicates the official default order: badge before the name on the trigger, after it in menus', () => {
    expect(label).toContain("placement === 'trigger'")
    expect(label).toContain(`<>{badgeTag}{' '}{model.name}</>`)
    expect(label).toContain(`<>{model.name}{' '}{badgeTag}</>`)
  })
})
