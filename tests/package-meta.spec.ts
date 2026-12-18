import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Package metadata contract (plugin-page trio):
 *   - locale/<lang>.json carry meta.title / meta.description / meta.detail
 *   - meta.detail names a file that EXISTS in the repo — and, critically,
 *     in the tarball (a named file missing from the package is a HARD
 *     error with no README fallback; the tarball side is asserted by the
 *     release workflow's whitelist check AND locally by
 *     `node scripts/release-preflight.mjs --tarball <path>`)
 *   - every locale json is reachable through the files whitelist — the
 *     host resolves the card THROUGH locale/<lang>.json, so a whitelist
 *     that ships the card but not its locale entry silently falls back to
 *     README with every other gate green
 *   - every locale json is exposed by the package exports — the plugin
 *     list resolves each one through them; once package.json has an
 *     exports field, a subpath it does not list cannot be resolved and the
 *     titles fall back to package.json (verified on the published 0.2.2-rc.5)
 *   - the zh/en plugin pages stay structurally aligned (same line count)
 *   - the language sets stay symmetric: every locale/*.json language has a doc-side counterpart
 *     (tagged README.<lang>.md / docs/plugin-page.<lang>.md) and vice versa
 *
 * CONDITIONAL, with VISIBLE skips (a silent skip is a false green):
 *   - no locale/zh.json            -> whole suite skipped (no intro card)
 *   - locale/zh.json without en    -> zh-only is legal; en + alignment
 *                                     assertions skipped by name. It has a
 *                                     cost, printed with the skip: the plugin
 *                                     list is anchored on en.json, so without
 *                                     it no locale title or description is
 *                                     read. The card itself still renders.
 *
 * Adopted verbatim from the dsh-plugin-dev skill's canonical contract test
 * (templates/tests/package-meta.spec.ts, read out → copied → provenance noted
 * per the skill's template protocol): keep the assertions; the card text is
 * the repo's own.
 */
const zhUrl = new URL('../locale/zh.json', import.meta.url)
const enUrl = new URL('../locale/en.json', import.meta.url)
const hasPluginPage = existsSync(zhUrl)
const hasEn = existsSync(enUrl)
if (!hasPluginPage) console.log('SKIP: no plugin-page trio (locale/zh.json absent) — package-meta assertions skipped')
if (hasPluginPage && !hasEn) console.log('SKIP: zh-only intro card (locale/en.json absent) — en and alignment assertions skipped. Cost: the plugin list reads no locale title/description without en.json and falls back to package.json name/description; the card itself still renders')

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { files?: string[]; exports?: unknown }

/** Total line count, wc -l style (trailing newline not counted as a line). */
function totalLines(text: string): number {
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length
}

/**
 * The identity/version tokens the templates ship with (gate-check's substitution list): they are
 * replaced in ONE pass over the whole repo, so any of them remaining on ONE side of a bilingual
 * pair is a half-done substitution, not a translation difference.
 */
const IDENTITY_TOKENS = ['plugin-id', 'package-name', 'github-owner', 'repo-name', 'repo-url', 'form-id', 'pnpm-version', 'dsh-min', 'dsh-dev', 'cordis-dev-version', 'year', 'copyright holder'] as const

/** Every `<...>` group in a text (same 200-char cap the release-preflight tarball scan uses). */
const angleGroups = (text: string): string[] => [...text.matchAll(/<[^<>\n]{1,200}>/g)].map((m) => m[0])

/** The set of identity/version token groups left in a text. */
const identitySet = (text: string): Set<string> =>
  new Set(angleGroups(text).filter((g) => (IDENTITY_TOKENS as readonly string[]).includes(g.slice(1, -1).trim())))

/** `## `-level section headings, in order. */
const sectionHeadings = (text: string): string[] => text.split('\n').filter((l) => /^##\s/.test(l))

/**
 * Whether the files whitelist lets `path` into the package: an exact entry, a directory entry that
 * prefixes it, or a `*`-only glob matched segment by segment. No files field means everything
 * ships (ignore files then govern — out of this assertion's reach). Glob syntax beyond `*` is not
 * evaluated and fails the assertion with a message naming the entry.
 */
function whitelistShips(files: string[] | undefined, path: string): { ships: true } | { ships: false; why: string } {
  if (files === undefined) return { ships: true }
  const segs = path.split('/')
  const literal = (part: string): string => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
  const segment = (pattern: string, text: string): boolean => new RegExp(`^${pattern.split('*').map(literal).join('.*')}$`).test(text)
  const match = (parts: string[], si: number): boolean => {
    const pi = parts.findIndex((part) => part !== undefined)
    if (pi === -1) return si === segs.length
    const rest = parts.slice(pi + 1)
    if (parts[pi] === '**') return rest.length === 0 ? si <= segs.length : segs.slice(si).some((_, k) => match(rest, si + k))
    return si < segs.length && segment(parts[pi] as string, segs[si] as string) && match(rest, si + 1)
  }
  for (const raw of files) {
    if (typeof raw !== 'string' || raw.startsWith('!')) continue
    const entry = raw.replace(/^\.\//, '').replace(/\/+$/, '')
    if (/[[\]{}()?!@+|\\]/.test(entry)) return { ships: false, why: `files entry "${raw}" uses glob syntax this check does not evaluate` }
    if (!entry.includes('*')) {
      if (path === entry || path.startsWith(`${entry}/`)) return { ships: true }
      continue
    }
    const parts = entry.split('/')
    if (parts[parts.length - 1] === '*') parts[parts.length - 1] = '**'
    if (entry.includes('/') ? match(parts, 0) : segs.every((seg) => segment(entry, seg))) return { ships: true }
  }
  return { ships: false, why: `no files entry covers "${path}"` }
}

/** The files a package `exports` field does not cover as subpaths: an exact key, or a `*` pattern that matches. Empty when there is no exports field (subpaths then resolve by path). */
function unexportedFiles(exportsField: unknown, files: string[]): string[] {
  if (exportsField === undefined) return []
  const keys = typeof exportsField === 'object' && exportsField !== null && !Array.isArray(exportsField) ? Object.keys(exportsField) : ['.']
  return files.filter((file) => {
    const subpath = `./${file}`
    return !keys.some((key) => key.includes('*')
      ? new RegExp(`^${key.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(subpath)
      : key === subpath)
  })
}

// BUILD-ARTIFACT assertions: they only bite once a first build exists. Deliberately OUTSIDE the
// plugin-page suite below: a card-less repo still ships types and client entries (audit A-12).
const anyBuildRan = existsSync(new URL('../lib/index.js', import.meta.url))
describe.skipIf(!anyBuildRan)('built artifacts (run after build)', () => {
  it('lib/index.d.ts exists where package.json says', () => {
    const manifest = pkg as { types?: string }
    const types = manifest.types ?? 'lib/index.d.ts'
    expect(existsSync(new URL(`../${types}`, import.meta.url)), `${types} missing from the built output`).toBe(true)
  })
  it('exports["./client"] target exists once any build ran', () => {
    const manifest = pkg as { exports?: Record<string, unknown> }
    const client = manifest.exports?.['./client']
    const target = typeof client === 'string' ? client : (typeof client === 'object' && client !== null ? (client as Record<string, string>).default : undefined)
    if (target === undefined) return
    expect(existsSync(new URL(`../${target.replace(/^\.\//, '')}`, import.meta.url)), `${target} missing from the built output — exports points at a file nothing produced`).toBe(true)
  })
})

describe.skipIf(!hasPluginPage)('plugin-page contract', () => {
  // skipIf marks the suite skipped, but the describe body still runs at
  // COLLECTION time — guard the reads so a card-less repo collects clean.
  if (!hasPluginPage) return
  const zh = JSON.parse(readFileSync(zhUrl, 'utf8')) as { meta: Record<string, string> }
  const en = hasEn ? (JSON.parse(readFileSync(enUrl, 'utf8')) as { meta: Record<string, string> }) : undefined
  const locales = [['zh', zh.meta], ['en', en?.meta]] as const

  for (const [lang, meta] of locales) {
    it.skipIf(meta === undefined)(`${lang}: meta carries title, description and detail`, () => {
      expect(typeof meta?.title).toBe('string')
      expect((meta?.title ?? '').length).toBeGreaterThan(0)
      expect(typeof meta?.description).toBe('string')
      expect((meta?.description ?? '').length).toBeGreaterThan(0)
      expect(typeof meta?.detail).toBe('string')
    })
    it.skipIf(meta === undefined)(`${lang}: meta.detail names an existing file`, () => {
      expect(existsSync(new URL(`../${meta?.detail}`, import.meta.url))).toBe(true)
    })

    // A2-F03: a zh.json whose detail points at the en card (and vice versa) shipped with every
    // gate green — the host reads meta.detail VERBATIM along the UI language chain, so zh
    // readers got the English card. When the detail file's name carries a language tag, it must
    // equal the locale file's own language.
    it.skipIf(meta === undefined)(`${lang}: meta.detail stays language-consistent`, () => {
      const detail = meta?.detail ?? ''
      const tag = /\.([A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*)\.(?:md|markdown)$/i.exec(detail)?.[1]?.toLowerCase()
      if (tag === undefined) return // a detail name without a language tag is not decidable here
      expect(tag, `locale/${lang}.json meta.detail points across languages (${detail}) — the host reads it verbatim along the UI language chain`).toBe(lang.toLowerCase())
    })
  }

  it.skipIf(!hasEn)('plugin pages stay structurally aligned (same line count)', () => {
    const zhPage = readFileSync(new URL('../docs/plugin-page.zh.md', import.meta.url), 'utf8')
    const enPage = readFileSync(new URL('../docs/plugin-page.en.md', import.meta.url), 'utf8')
    expect(totalLines(zhPage)).toBe(totalLines(enPage))
  })

  // Bilingual three layers (V9-03 / V8-09), plugin-page pair: structure (section-heading count),
  // vocabulary (identity tokens substituted symmetrically — the title token is the same on both
  // sides), fill (per-line placeholder-count parity: the pages are line-locked by the assertion
  // above, so one side filling a line its mirror still carries placeholders for is a drift).
  it.skipIf(!hasEn)('plugin pages: section-heading count stays equal', () => {
    const zhPage = readFileSync(new URL('../docs/plugin-page.zh.md', import.meta.url), 'utf8')
    const enPage = readFileSync(new URL('../docs/plugin-page.en.md', import.meta.url), 'utf8')
    const zhN = sectionHeadings(zhPage).length
    const enN = sectionHeadings(enPage).length
    expect(zhN, `zh page carries ${zhN} '##' sections, en carries ${enN} — mirror every section addition on both sides`).toBe(enN)
  })

  it.skipIf(!hasEn)('plugin pages: identity tokens stay symmetric (substituted on both sides or neither)', () => {
    const zhPage = readFileSync(new URL('../docs/plugin-page.zh.md', import.meta.url), 'utf8')
    const enPage = readFileSync(new URL('../docs/plugin-page.en.md', import.meta.url), 'utf8')
    const zhIds = [...identitySet(zhPage)].sort()
    const enIds = [...identitySet(enPage)].sort()
    expect(zhIds, 'identity/version tokens remain on one page only — run the token substitution over BOTH pages in one pass').toEqual(enIds)
  })

  it.skipIf(!hasEn)('plugin pages: fill progress stays aligned (same placeholder count per line)', () => {
    const zhLines = readFileSync(new URL('../docs/plugin-page.zh.md', import.meta.url), 'utf8').split('\n')
    const enLines = readFileSync(new URL('../docs/plugin-page.en.md', import.meta.url), 'utf8').split('\n')
    const drift: string[] = []
    for (let i = 0; i < Math.min(zhLines.length, enLines.length); i++) {
      const zhN = angleGroups(zhLines[i] ?? '').length
      const enN = angleGroups(enLines[i] ?? '').length
      if (zhN !== enN) drift.push(`line ${i + 1}: zh ${zhN} vs en ${enN}`)
    }
    expect(drift, 'fill drift: one page filled a line its mirror still carries placeholders for (write both pages\' copy together)').toEqual([])
  })

  it('zh plugin page keeps to the 16-22 line budget', () => {
    const page = readFileSync(new URL('../docs/plugin-page.zh.md', import.meta.url), 'utf8')
    expect(totalLines(page)).toBeGreaterThanOrEqual(16)
    expect(totalLines(page)).toBeLessThanOrEqual(22)
  })

  // The two assertions below are UNCONDITIONAL within the trio-guarded
  // suite: a present trio with a whitelist miss is the
  // shipped-card-unshipped-locale failure and must FAIL here — skipping
  // on the whitelist itself would be self-neutralizing.
  it('files whitelist ships every plugin page present', () => {
    for (const page of ['docs/plugin-page.zh.md', 'docs/plugin-page.en.md']) {
      if (!existsSync(new URL(`../${page}`, import.meta.url))) continue
      const result = whitelistShips(pkg.files, page)
      expect(result.ships, `${page} not reachable through files: ${'why' in result ? result.why : ''}`).toBe(true)
    }
  })

  it('files whitelist ships every locale json present', () => {
    for (const file of readdirSync(new URL('../locale', import.meta.url), 'utf8')) {
      if (!file.endsWith('.json')) continue
      const result = whitelistShips(pkg.files, `locale/${file}`)
      expect(result.ships, `locale/${file} not reachable through files: ${'why' in result ? result.why : ''}`).toBe(true)
    }
  })


  it('exports exposes every locale json present', () => {
    for (const file of readdirSync(new URL('../locale', import.meta.url), 'utf8')) {
      if (!file.endsWith('.json')) continue
      expect(unexportedFiles(pkg.exports, [`locale/${file}`]), `locale/${file} is not exported`).toEqual([])
    }
  })
})

/**
 * Bilingual README pair, three layers (V9-03 / V8-09): README.md / README.en.md had NO parity
 * check beyond file existence — a section added to one side only shipped with every gate green.
 *   - structure: `##` section-heading count equal, and per-position headings carry the same
 *     `<...>` token multiset (translated prose differs by design; token references do not);
 *   - vocabulary: identity/version tokens (the one-pass substitution list) present on both
 *     sides or neither;
 *   - fill: same TOTAL content-placeholder count on both sides — READMEs are not line-locked,
 *     so fill progress is compared in the aggregate: one side written while the mirror still
 *     carries template copy is the drift that ships.
 *   - the last non-empty line is the symmetric link line (the trailing feedback/releases line,
 *     template form `问题反馈与版本发布：…` / `Issues and releases: …`): before substitution both
 *     read as no-URL, after it
 *     both carry the same target; one-sided substitution turns the pair asymmetric.
 * CONDITIONAL with a VISIBLE skip, same convention as the trio above.
 */
const hasReadmeEn = existsSync(new URL('../README.en.md', import.meta.url))
if (!hasReadmeEn) console.log('SKIP: no README.en.md mirror — bilingual README-pair assertions skipped')
describe.skipIf(!hasReadmeEn)('bilingual README pair stays aligned (structure / vocabulary / fill)', () => {
  if (!hasReadmeEn) return // collection-time guard, same as the plugin-page suite above
  const zh = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const en = readFileSync(new URL('../README.en.md', import.meta.url), 'utf8')

  it('section headings align: same count, per-position token multiset', () => {
    const zhH = sectionHeadings(zh)
    const enH = sectionHeadings(en)
    expect(zhH.length, `zh README carries ${zhH.length} '##' sections, en carries ${enH.length} — mirror every section addition on both sides`).toBe(enH.length)
    expect(zhH.length, 'a README without any ## section is not a template shape').toBeGreaterThan(0)
    const drift: string[] = []
    for (let i = 0; i < zhH.length; i++) {
      const z = angleGroups(zhH[i] ?? '').sort().join(' | ')
      const e = angleGroups(enH[i] ?? '').sort().join(' | ')
      if (z !== e) drift.push(`section ${i + 1}: zh [${z}] vs en [${e}]`)
    }
    expect(drift, 'a section heading references identity tokens on one side only').toEqual([])
  })

  it('identity tokens stay symmetric across the pair', () => {
    const zhIds = [...identitySet(zh)].sort()
    const enIds = [...identitySet(en)].sort()
    expect(zhIds, 'identity/version tokens remain on one README only — run the token substitution over BOTH READMEs in one pass').toEqual(enIds)
  })

  it('fill progress stays aligned (same total content-placeholder count)', () => {
    const isIdentity = (g: string): boolean => (IDENTITY_TOKENS as readonly string[]).includes(g.slice(1, -1).trim())
    const zhN = angleGroups(zh).filter((g) => !isIdentity(g)).length
    const enN = angleGroups(en).filter((g) => !isIdentity(g)).length
    expect(zhN, `one README is filled while its mirror still carries template copy: zh ${zhN} content placeholders vs en ${enN}`).toBe(enN)
  })

  it('last line is the symmetric link line (same target url)', () => {
    const urlOf = (text: string): string | null => {
      const last = [...text.split('\n')].reverse().find((l) => l.trim() !== '') ?? ''
      return /https?:\/\/\S+$/.exec(last)?.[0] ?? null
    }
    expect(urlOf(zh), 'the trailing feedback/releases line must carry the same target on both sides (substitute the repo-url token in one pass)').toBe(urlOf(en))
  })
})

/**
 * Language-set symmetry, checked pairwise per doc surface against locale/*.json:
 *   - README surface: the tagged README.<lang>.md files, plus README.md counted as
 *     DEFAULT_README_LANGUAGE — the untagged README's language is a repo convention (this
 *     template's default is zh; a repo whose default differs edits the constant here);
 *   - plugin-page surface: docs/plugin-page.<lang>.md, checked only when at least one page
 *     exists (a titles-only repo ships locale without detail cards — legal, nothing to compare).
 * A DELIBERATE asymmetry (zh-only README, partial cards) goes into
 * KNOWN_LANGUAGE_ASYMMETRY as "<surface>:<lang>" WITH a reason; those print and pass. Anything
 * else in the symmetric difference FAILS with the diff spelled out.
 */
const DEFAULT_README_LANGUAGE = 'zh'
const KNOWN_LANGUAGE_ASYMMETRY: string[] = []

describe.skipIf(!existsSync(new URL('../locale', import.meta.url)))('language sets stay symmetric (locale vs README*/plugin-page)', () => {
  const localeDir = existsSync(new URL('../locale', import.meta.url))
  if (!localeDir) return // collection-time guard, same as the plugin-page suite above
  const langs = (readdir: URL, pattern: RegExp): string[] =>
    readdirSync(readdir, 'utf8').map((f) => pattern.exec(f)?.[1]).filter((l): l is string => l !== undefined)
  const localeLangs = langs(new URL('../locale', import.meta.url), /^([\w-]+)\.json$/)
  const readmeLangs = readdirSync(new URL('../', import.meta.url), 'utf8')
    .map((f) => (/^README\.([\w-]+)\.md$/i.exec(f)?.[1] ?? (f.toLowerCase() === 'readme.md' ? DEFAULT_README_LANGUAGE : undefined)))
    .filter((l, i, a): l is string => l !== undefined && a.indexOf(l) === i)
  const pageLangs = existsSync(new URL('../docs', import.meta.url))
    ? langs(new URL('../docs', import.meta.url), /^plugin-page\.([\w-]+)\.md$/)
    : []

  const uncovered = (locale: string[], doc: string[]): string[] =>
    [...locale.filter((l) => !doc.includes(l)), ...doc.filter((l) => !locale.includes(l))]

  it('README* languages match the locale set', () => {
    const diff = uncovered(localeLangs, readmeLangs).map((l) => `README:${l}`)
    const known = diff.filter((l) => KNOWN_LANGUAGE_ASYMMETRY.includes(l))
    if (known.length > 0) console.log(`KNOWN asymmetry (deliberate, recorded): ${known.join(', ')}`)
    expect(diff.filter((l) => !KNOWN_LANGUAGE_ASYMMETRY.includes(l)),
      `README language set [${readmeLangs.join(', ')}] differs from locale [${localeLangs.join(', ')}] — add the missing file or record the asymmetry in KNOWN_LANGUAGE_ASYMMETRY with a reason`).toEqual([])
  })

  it.skipIf(pageLangs.length === 0)('plugin-page languages match the locale set', () => {
    const diff = uncovered(localeLangs, pageLangs).map((l) => `plugin-page:${l}`)
    const known = diff.filter((l) => KNOWN_LANGUAGE_ASYMMETRY.includes(l))
    if (known.length > 0) console.log(`KNOWN asymmetry (deliberate, recorded): ${known.join(', ')}`)
    expect(diff.filter((l) => !KNOWN_LANGUAGE_ASYMMETRY.includes(l)),
      `plugin-page language set [${pageLangs.join(', ')}] differs from locale [${localeLangs.join(', ')}] — add the missing file or record the asymmetry in KNOWN_LANGUAGE_ASYMMETRY with a reason`).toEqual([])
  })
})
