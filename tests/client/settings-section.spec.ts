import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Save-footer status lines (R9 audit C-6): the three `save.*` messages take
 * the section title as a parameter. The old call sites interpolated with
 * `String.replace('{section}', …)`, whose replacement patterns (`$&`, `$'`,
 * '`', `$$`) would mangle any section title carrying them — the brace-param
 * form of `t` interpolates literally (the same mechanism as
 * `roster.rowAria`), so the replace idiom must stay gone.
 */
const section = readFileSync(join(process.cwd(), 'src', 'client', 'settings-section.tsx'), 'utf8')
const locales = readFileSync(join(process.cwd(), 'src', 'client', 'locales.ts'), 'utf8')

const SAVE_STATUS_KEYS = ['save.blockedAt', 'save.failedAt', 'save.conflictAt'] as const

describe('save footer status lines', () => {
  it('passes section titles through t params, never String.replace', () => {
    expect(section, 'String.replace replacement patterns ($& $\' $` $$) mangle titles').not.toContain(`.replace('{section}'`)
    for (const key of SAVE_STATUS_KEYS) {
      expect(section).toContain(`t('${key}', { section: sectionTitle(`)
    }
  })

  it('keeps the {section} placeholder in both dictionaries', () => {
    for (const key of SAVE_STATUS_KEYS) {
      const matches = locales.match(new RegExp(`'${key}': '[^']*\\{section\\}[^']*'`, 'g')) ?? []
      expect(matches.length, `${key} must carry {section} in zh and en`).toBe(2)
    }
  })
})
