import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Plugin-page card EXTENSION guards (beyond the SKILL's canonical
 * package-meta contract): the 2026-12-18 takeover audit (round 8) found the
 * canonical suite green while the card had drifted — rounds 5-7 grew one
 * bullet to ~233 display chars (the rendered card overflows the SKILL's
 * ~456px height budget), and a card sentence cloned a README matrix row
 * verbatim, which is what made the detail page read "like the README".
 * These assertions pin the two gaps the standard leaves open:
 *   - fingerprint disjointness: the detail card and the developer README are
 *     different documents — README-only headings never appear on the card,
 *     card-only headings never appear in the README (zh + en);
 *   - clone-overlap: no normalized shared run ≥ 8 CJK / ≥ 16 ASCII between
 *     the card and (a) locale meta.description, (b) the README — the card
 *     must restate, not copy;
 *   - rendered-height proxy: non-heading card text wraps to ≤ 13 lines at a
 *     conservative 40 CJK per line — the jsdom-free stand-in for the SKILL's
 *     scrollHeight ≤ clientHeight budget (ui-patterns §1 / MAINTENANCE M10).
 */
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

const zhCard = read('docs/plugin-page.zh.md')
const enCard = read('docs/plugin-page.en.md')
const zhReadme = read('README.md')
const enReadme = read('README.en.md')
const zhDescription = (JSON.parse(read('locale/zh.json')) as { meta: { description: string } }).meta.description
const enDescription = (JSON.parse(read('locale/en.json')) as { meta: { description: string } }).meta.description

/** README-only section headings, anchored as full headings (bare words false-positive). */
const README_ONLY_HEADINGS = {
  zh: ['## 功能矩阵', '## 从零安装', '## 配置速览', '## 接管语义', '## 开关与卸载', '## 升级与版本线', '## 已知行为与限制', '## 统一命名规范', '## 开发'],
  en: ['## Feature matrix', '## Install from scratch', '## Configuration at a glance', '## Takeover semantics', '## Toggle and uninstall', '## Upgrade and version lines', '## Known behavior and limits', '## Unified naming', '## Development'],
} as const

/** Card-only section headings — the detail card's own skeleton. */
const CARD_ONLY_HEADINGS = {
  zh: ['## 它做什么', '## 设置与使用', '## 关闭与兼容'],
  en: ['## What it does', '## Settings and use', '## Turning it off and compatibility'],
} as const

/** Normalize for clone comparison: drop whitespace, CJK/fullwidth punctuation, lowercase ASCII. */
function normalize(text: string): string {
  return text
    .replace(/[\s，。；：、（）「」『』【】《》—…·！？,.;:()"'\[\]{}!?<>|/\\*`~#$_+=-]/g, '')
    .toLowerCase()
}

/**
 * Longest shared contiguous run between two texts, normalized: the metric is
 * its weight — CJK chars count 1 each, ASCII 0.5 each — so a run trips at
 * ≥ 8 CJK or ≥ 16 ASCII of verbatim copying.
 */
function longestSharedRunWeight(a: string, b: string): number {
  const x = normalize(a)
  const y = normalize(b)
  let best = 0
  let previous = new Array<number>(y.length + 1).fill(0)
  for (let i = 1; i <= x.length; i++) {
    const current = new Array<number>(y.length + 1).fill(0)
    const cx = x[i - 1] as string
    const weight = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(cx) ? 1 : 0.5
    for (let j = 1; j <= y.length; j++) {
      if (cx === y[j - 1]) {
        current[j] = (previous[j - 1] ?? 0) + weight
        if (current[j] > best) best = current[j]
      }
    }
    previous = current
  }
  return best
}

/**
 * The heaviest clone a card carries against one other document, per card
 * line: whole-document normalization joins neighbouring lines and
 * manufactures phantom runs across structural boundaries, so the card's own
 * lines are the comparison unit. Heading lines and URL-bearing lines (the
 * identity footer) carry no prose to clone and are skipped.
 */
function heaviestClonedLine(card: string, other: string): { line: string, weight: number } {
  let heaviest = { line: '', weight: 0 }
  for (const line of card.split('\n')) {
    if (line.trim() === '' || line.startsWith('#') || line.includes('http')) continue
    const weight = longestSharedRunWeight(line, other)
    if (weight > heaviest.weight) heaviest = { line, weight }
  }
  return heaviest
}

/**
 * The card's estimated rendered text lines at 40 CJK per line (conservative;
 * the 456px budget holds about 13 wrapped lines beside headings and chrome).
 */
function renderedTextLines(card: string): number {
  let lines = 0
  for (const line of card.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue
    const cjk = (line.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) ?? []).length
    const ascii = line.length - cjk
    lines += Math.ceil((cjk + ascii / 2) / 40)
  }
  return lines
}

describe('plugin-page card fingerprints (card ≠ README)', () => {
  it('zh: README-only headings never appear on the card', () => {
    for (const heading of README_ONLY_HEADINGS.zh) {
      expect(zhCard, `${heading} is developer-README content — the detail card must not carry it`).not.toContain(heading)
    }
  })

  it('en: README-only headings never appear on the card', () => {
    for (const heading of README_ONLY_HEADINGS.en) {
      expect(enCard, `${heading} is developer-README content — the detail card must not carry it`).not.toContain(heading)
    }
  })

  it('zh: card-only headings never appear in the README', () => {
    for (const heading of CARD_ONLY_HEADINGS.zh) {
      expect(zhReadme, `${heading} is the card's skeleton — the README must not carry it`).not.toContain(heading)
    }
  })

  it('en: card-only headings never appear in the README', () => {
    for (const heading of CARD_ONLY_HEADINGS.en) {
      expect(enReadme, `${heading} is the card's skeleton — the README must not carry it`).not.toContain(heading)
    }
  })
})

describe('plugin-page card clone guards (restate, never copy)', () => {
  it('zh card lines share no verbatim run with meta.description (≥ 8 CJK weight)', () => {
    const worst = heaviestClonedLine(zhCard, zhDescription)
    expect(worst.weight, `the description is cloned by: ${worst.line}`).toBeLessThan(8)
  })

  it('en card lines share no verbatim run with meta.description (≥ 8 CJK weight)', () => {
    const worst = heaviestClonedLine(enCard, enDescription)
    expect(worst.weight, `the description is cloned by: ${worst.line}`).toBeLessThan(8)
  })

  it('zh card lines share no verbatim run with the README (≥ 8 CJK weight)', () => {
    const worst = heaviestClonedLine(zhCard, zhReadme)
    expect(worst.weight, `a README run is cloned by: ${worst.line}`).toBeLessThan(8)
  })

  it('en card lines share no verbatim run with the README (≥ 8 CJK weight)', () => {
    const worst = heaviestClonedLine(enCard, enReadme)
    expect(worst.weight, `a README run is cloned by: ${worst.line}`).toBeLessThan(8)
  })
})

describe('plugin-page card height proxy (SKILL ~456px budget)', () => {
  it('zh card text wraps to at most 13 rendered lines at 40 CJK per line', () => {
    const lines = renderedTextLines(zhCard)
    expect(lines, `zh card text wraps to ~${lines} lines — the SKILL height budget holds about 13; slim the bullets`).toBeLessThanOrEqual(13)
  })

  it('en card text wraps to at most 13 rendered lines at 40 CJK per line', () => {
    const lines = renderedTextLines(enCard)
    expect(lines, `en card text wraps to ~${lines} lines — the SKILL height budget holds about 13; slim the bullets`).toBeLessThanOrEqual(13)
  })
})
