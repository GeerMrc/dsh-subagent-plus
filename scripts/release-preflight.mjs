#!/usr/bin/env node
/**
 * Release pre-flight (PH6) — release.yml runs this BEFORE the workflow
 * creates any side effect. The release chain packs, creates the GitHub
 * Release, and only then publishes; a tree that cannot publish must fail
 * here, not at `npm publish` with the release and its tag already in place.
 *
 * Tag face (`release-preflight.mjs <tag>`):
 *   - the pushed tag names the version package.json carries
 *   - the package is not private (the release commit removes "private")
 *   - that version is not already on npm
 *
 * Tarball face (R13, W-03 closure — `release-preflight.mjs --tarball <path>`):
 *   - every source-tree locale json is packed (the host resolves the intro
 *     card through locale/<lang>.json — an unshipped locale silently falls
 *     back to README)
 *   - every meta.detail target is packed (hard error on the host, no README
 *     fallback) and does not point across languages
 *   - no internal governance doc leaked through the files whitelist
 *   - every path `exports` points at is packed, and every files-whitelist
 *     entry has content in the tarball
 *   - no placeholder shipped in packed prose (the CHANGELOG exemption is
 *     only the twelve identity token groups, per group; content
 *     placeholders still report) and package.json's name/description are
 *     real copy (zh-only repositories fall back to the description)
 *
 * Every problem is reported, then the process exits 1. The registry check
 * fails closed: an unreachable registry stops the run. That happens before
 * any side effect, so a re-run is safe.
 *
 * @module release-preflight
 */
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const execFileAsync = promisify(execFile)
const REGISTRY = 'https://registry.npmjs.com'
/** Internal governance docs the tarball must never carry (the files whitelist
 *  is authored by hand and one wrong entry ships them to users). */
const GOVERNANCE_LEAK = /^package\/docs\/(decisions\/|takeover\/|dont-do\.md|release-runbook\.md|e2e-manual\.md|upstream-feedback)/
/**
 * The identity/version tokens the skill templates ship with (the substitution
 * list). A CHANGELOG entry quoting a token it just replaced is history, not an
 * unfilled placeholder: inside CHANGELOG entries those GROUPS are exempt. The
 * exemption is per group, not per line — a whole-line exemption would let a
 * content placeholder ride a token-quoting line; content placeholders
 * (`<要点一>`, `<Point one>`…) still report. Assembled from bare keys so a
 * substituted repo copy of this script never rewrites the list.
 */
const TOKEN_KEYS = ['plugin-id', 'package-name', 'github-owner', 'repo-name', 'repo-url', 'form-id', 'pnpm-version', 'dsh-min', 'dsh-dev', 'cordis-dev-version', 'year', 'copyright holder']
const TOKEN_LITERALS = new Set(TOKEN_KEYS.map((k) => `<${k}>`))
/** the host's rule for a locale file name (app-boot package-meta): letters, then optional subtags */
const LANGUAGE_ID = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/

/**
 * Decide whether the tree a tag points at can publish.
 * @param pkg - the package manifest the tag points at.
 * @param refName - the pushed ref, e.g. `v0.0.4`.
 * @param publishedVersions - versions found on npm, or undefined when the
 *  registry could not be read.
 * @returns the problems found; empty when the tree can publish.
 */
export function preflight(pkg, refName, publishedVersions) {
  const problems = []
  const tag = /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(refName)
  if (tag === null) problems.push(`ref "${refName}" is not a release tag (expected v<semver>)`)
  else if (tag[1] !== pkg.version) problems.push(`tag "${refName}" names ${tag[1]} but package.json is ${pkg.version}`)
  if (pkg.private === true) problems.push('package.json is private — remove "private" in the release commit (docs/release-runbook.md)')
  if (publishedVersions === undefined) problems.push(`could not read ${REGISTRY} to check whether ${pkg.version} is already published`)
  else if (publishedVersions.includes(pkg.version)) problems.push(`version ${pkg.version} is already published to npm`)
  return problems
}

/**
 * Tarball whitelist verification as a PURE function of the entry list.
 * @param tarballEntries - `tar -tzf` lines (e.g. `package/docs/...`).
 * @param localeFiles - `locale/<lang>.json` names present in the source tree.
 * @param detailTargets - locale meta.detail paths collected from the source tree.
 * @param exportTargets - every path package.json's `exports` field names (with
 *  glob patterns resolved against the source tree by the caller).
 * @param placeholderScan - the scanPlaceholders hits, or null to skip that check.
 * @param whitelist - package.json's `files` entries.
 * @returns the problems found; empty when the tarball passes.
 */
export function verifyTarball(tarballEntries, localeFiles, detailTargets, exportTargets = [], placeholderScan = null, whitelist = []) {
  const problems = []
  const entries = new Set(tarballEntries)
  for (const file of localeFiles) {
    if (!entries.has(`package/${file}`)) problems.push(`"${file}" exists in the source tree but is missing from the tarball (the host resolves the intro card through it — silent README fallback)`)
  }
  for (const target of detailTargets) {
    if (!entries.has(`package/${target}`)) problems.push(`meta.detail target "${target}" missing from the tarball (hard error, no README fallback)`)
  }
  for (const entry of tarballEntries) {
    if (GOVERNANCE_LEAK.test(entry)) problems.push(`internal governance doc leaked into the tarball: ${entry}`)
  }
  for (const target of exportTargets) {
    if (!entries.has(`package/${target}`)) problems.push(`exports points at "${target}" but the tarball does not contain it — a build half wiped the other half's output while every local gate stayed green`)
  }
  // a files-whitelist entry the tarball lacks: either a directory npm always empties or a copy
  // step that was skipped — both ship less than the manifest promises
  for (const raw of whitelist) {
    const entry = raw.replace(/^\.\//, '').replace(/\/+$/, '')
    if (entry === '' || entry.includes('*')) continue
    const exact = entries.has(`package/${entry}`)
    const under = [...entries].some(e => e.startsWith(`package/${entry}/`))
    if (!exact && !under) problems.push(`files whitelist names "${entry}" but the tarball contains nothing under it`)
  }
  if (placeholderScan !== null) for (const hit of placeholderScan) problems.push(`placeholder shipped: ${hit}`)
  return problems
}

/**
 * The manifest's own `description` (and `name`) as shipped prose: a placeholder there renders
 * verbatim in the plugin list (zh-only repositories fall back to it). The rest of package.json is
 * exempt — its angle brackets are exports-condition syntax.
 * @param pkg - the parsed package.json of the source tree.
 * @returns the placeholder problems found, empty when clean.
 */
export function manifestProsePlaceholders(pkg) {
  const problems = []
  for (const field of ['name', 'description']) {
    const value = pkg[field]
    if (typeof value !== 'string') continue
    for (const m of value.matchAll(/<[^<>\n]{1,200}>/g)) problems.push(`package.json ${field} ships a placeholder: ${m[0]}`)
  }
  return problems
}

/**
 * Placeholders left in the packed text files. The tarball is what ships, so
 * this scans every packed text file for ANY `<...>` group and reports each
 * against a whitelist of legitimate angle-bracket uses (TS generics and JSX
 * live in .ts/.tsx sources that are not packed from the standard layout —
 * when they are, the caller passes extra whitelist patterns). The 200-char
 * cap: anything longer is prose, not a placeholder.
 * @param readFile - `(entry) => string` for a `package/<path>` entry.
 * @param entries - the tarball entry list.
 * @param whitelist - regexes; a hit containing a match is not reported.
 * @returns the placeholder hits, `file:line: <...>` strings.
 */
export async function scanPlaceholders(readFile, entries, whitelist = []) {
  const hits = []
  for (const entry of entries) {
    // extension-less text files (LICENSE, README in odd layouts) are scanned too
    if (!/\.(?:md|json|ya?ml|html|txt)$/.test(entry) && !/^(?:package\/)?(LICEN[SC]E|README|NOTICE|COPYING)/i.test(entry.replace(/^package\//, ''))) continue
    if (GOVERNANCE_LEAK.test(entry)) continue
    if (entry === 'package/package.json') {
      // the manifest's exports conditions are spec syntax; its description is still prose that
      // ships to the plugin list (zh-only repos fall back to it) — checked on its own below
      continue
    }
    const text = await readFile(entry)
    const lines = text.split('\n')
    const isChangelog = /(^|\/)CHANGELOG/i.test(entry.replace(/^package\//, ''))
    for (let i = 0; i < lines.length; i++) {
      for (const m of lines[i].matchAll(/<[^<>\n]{1,200}>/g)) {
        if (whitelist.some(re => re.test(m[0]))) continue
        if (isChangelog && TOKEN_LITERALS.has(m[0])) continue
        hits.push(`${entry.replace(/^package\//, '')}:${i + 1}: ${m[0]}`)
      }
    }
  }
  return hits
}

/**
 * Why a `meta.detail` value is not acceptable to the host (plugin detail
 * `detailPath`), or undefined when it is.
 * @param value - the `meta.detail` value as parsed.
 * @returns the rule the value breaks, in the host's words, or undefined when it breaks none.
 */
export function detailRule(value) {
  if (typeof value !== 'string' || value.trim() === '') return 'must be a non-empty string'
  if (value.includes('\\') || /^[A-Za-z][A-Za-z\d+.-]*:/u.test(value) || value.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) return 'must be a relative path inside the package'
  if (!/\.(?:md|markdown)$/iu.test(value)) return 'must name a Markdown file'
  return undefined
}

/**
 * The files a package `exports` field does not let the host resolve as subpaths. The plugin list
 * resolves each locale file THROUGH the exports field; once package.json has one, a subpath it
 * does not list cannot be resolved.
 * @param exportsField - package.json `exports`.
 * @param files - repo-relative posix paths, e.g. `locale/zh.json`.
 * @returns the files no exports key covers; empty when all are covered, or when there is no
 *  exports field (subpaths then resolve by path).
 */
export function unexportedFiles(exportsField, files) {
  if (exportsField === undefined) return []
  const keys = typeof exportsField === 'object' && exportsField !== null && !Array.isArray(exportsField) ? Object.keys(exportsField) : ['.']
  return files.filter((file) => {
    const subpath = `./${file}`
    return !keys.some((key) => key.includes('*')
      ? new RegExp('^' + key.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(subpath)
      : key === subpath)
  })
}

/**
 * Every locale json of the source tree, the meta.detail targets they name, and
 * the problems that make the HOST fail on the file (the plugin list parses it
 * with plain JSON.parse; the detail card resolves through it verbatim). A
 * problem is itself reported and the file is left out of the later comparisons:
 * treating "could not parse" as "no such file" would let a broken package pass.
 * @param exportsField - package.json `exports`, read once by the caller.
 * @returns the locale files, the detail targets, and the problems found.
 */
function localeManifestOfTree(exportsField) {
  const localeFiles = []
  const detailTargets = []
  const problems = []
  let dir
  try {
    dir = readdirSync(new URL('../locale', import.meta.url)).sort()
  } catch {
    return { localeFiles, detailTargets, problems } // no locale dir -> nothing to resolve; the plugin ships README only
  }
  for (const file of dir) {
    if (!file.endsWith('.json')) continue
    const resource = `locale/${file}`
    localeFiles.push(resource)
    if (!LANGUAGE_ID.test(file.slice(0, -5))) {
      problems.push(`${resource} is not named as a language id — the host's plugin-list read fails for the whole plugin`)
      continue
    }
    const raw = readFileSync(new URL(`../${resource}`, import.meta.url), 'utf8')
    if (raw.charCodeAt(0) === 0xFEFF) {
      problems.push(`${resource} starts with a byte-order mark — the plugin list parses it with plain JSON.parse, which rejects one; save it as UTF-8 without BOM`)
      continue
    }
    let meta
    try {
      const parsed = JSON.parse(raw)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('its root must be an object')
      meta = parsed.meta
    } catch (error) {
      problems.push(`${resource} is not valid JSON (${error?.message ?? 'parse error'}) — the intro card cannot resolve through it`)
      continue
    }
    if (meta === undefined) continue
    if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) {
      problems.push(`${resource}: meta must be an object — the host's plugin-list read fails for the whole plugin`)
      continue
    }
    for (const field of ['title', 'description']) {
      const value = meta[field]
      if (value !== undefined && (typeof value !== 'string' || value.trim() === '')) problems.push(`${resource}: meta.${field} must be a non-empty string — the host's plugin-list read fails for the whole plugin`)
    }
    if (meta.detail === undefined) continue
    const rule = detailRule(meta.detail)
    if (rule !== undefined) problems.push(`${resource}: meta.detail ${rule} (${JSON.stringify(meta.detail)}) — the intro-card section would fail with Retry, with no README fallback`)
    else {
      // the host reads meta.detail VERBATIM along the UI language chain: a zh.json pointing at
      // the en card shows English to zh readers with every other gate green (A2-F03)
      const tag = /\.([A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*)\.(?:md|markdown)$/i.exec(meta.detail)?.[1]?.toLowerCase()
      if (tag !== undefined && tag !== file.slice(0, -5).toLowerCase()) {
        problems.push(`${resource}: meta.detail points across languages (${resource} → ${meta.detail}) — the host reads it verbatim along the UI language chain`)
      }
      detailTargets.push(meta.detail)
    }
  }
  for (const file of unexportedFiles(exportsField, localeFiles)) problems.push(`${file} is not exported — package.json has an exports field that does not list it, and the plugin list resolves locale files through it (add "./locale/*.json": "./locale/*.json")`)
  return { localeFiles, detailTargets: [...new Set(detailTargets)], problems }
}

/** Versions listed on the npm registry for one package: [] when the package
 *  was never published, undefined when the registry could not be read. */
async function publishedVersions(name) {
  try {
    const response = await fetch(`${REGISTRY}/${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(30_000) })
    if (response.status === 404) return []
    if (!response.ok) return undefined
    return Object.keys((await response.json()).versions ?? {})
  } catch {
    return undefined
  }
}

/** Placeholders this repo's own shipped prose uses LEGITIMATELY — command
 *  examples (`dsh-subagent-plus-<ver>.tgz`), UI-copy examples (「当前：<档名>」),
 *  log samples ("for \"<角色名>\""), and the naming-rule prose (`dsh-<product>`).
 *  The template's scanPlaceholders takes caller whitelist patterns for exactly
 *  this (real template-substitution residue still reports). */
const PROSE_PLACEHOLDER_WHITELIST = [/<ver>/, /<pkg>/, /<product>/, /<name>/, /<档名>/, /<角色名>/]

/** `tar -tzf` entry list of one tarball. */
async function tarballEntries(path) {
  if (!existsSync(path)) throw new Error(`tarball not found: ${path}`)
  const { stdout } = await execFileAsync('tar', ['-tzf', path], { timeout: 30_000 })
  return stdout.split('\n').map((line) => line.trim()).filter((line) => line.length > 0)
}

// Import-safe: the pure exports are pinned by tests/release-preflight.spec.ts,
// so the CLI only runs when executed as a script. realpath on BOTH sides:
// invoked through a symlinked path (macOS /tmp, workspace links) argv[1] keeps
// the link while import.meta.url is canonical — a raw comparison is false
// there. When this file is IMPORTED, argv[1] is the importer's path (or
// undefined under `node -e`), which never realpath-equals this file —
// guarded, because realpathSync(undefined) throws.
const invokedAsScript = typeof process.argv[1] === 'string' && existsSync(process.argv[1])
  && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
if (invokedAsScript) {
  try {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const tarballMode = process.argv[2] === '--tarball'
  if (tarballMode) {
    const locale = localeManifestOfTree(pkg.exports)
    const problems = [...locale.problems]
    // every file the exports field POINTS AT must be packed (the values, not the keys);
    // `*` patterns in a value are expanded against the tree, root level only (the wild shapes)
    const exportTargets = []
    const collect = value => {
      if (typeof value === 'string') {
        const target = value.replace(/^\.\//, '')
        if (target.includes('*')) {
          const prefix = target.slice(0, target.indexOf('*'))
          const suffix = target.slice(target.lastIndexOf('*') + 1)
          for (const file of readdirSync(new URL('../', import.meta.url))) {
            if (file.startsWith(prefix) && file.endsWith(suffix)) exportTargets.push(file)
          }
        } else if (target !== '') exportTargets.push(target)
      } else if (value !== null && typeof value === 'object') for (const inner of Object.values(value)) collect(inner)
    }
    if (typeof pkg.exports === 'object' && pkg.exports !== null && !Array.isArray(pkg.exports)) {
      for (const key of Object.keys(pkg.exports)) {
        if (key === '.') continue // the entry itself: covered by the whitelist rows above
        collect(pkg.exports[key])
      }
    }
    const tarball = process.argv[3] ?? ''
    if (tarball === '') {
      console.error('release pre-flight: --tarball needs a path')
      process.exit(1)
    }
    const tarEntries = await tarballEntries(tarball)
    // placeholders in shipped prose: anything the substitution or writing step missed ships
    // verbatim to users; streamed via tar -xOzf so no temp-dir writes are needed
    const placeholders = await scanPlaceholders(async (e) => (await execFileAsync('tar', ['-xOzf', tarball, e], { timeout: 30_000 })).stdout, tarEntries, PROSE_PLACEHOLDER_WHITELIST)
    placeholders.push(...manifestProsePlaceholders(pkg))
    problems.push(...verifyTarball(tarEntries, locale.localeFiles, locale.detailTargets, exportTargets, placeholders, Array.isArray(pkg.files) ? pkg.files : []))
    if (problems.length > 0) {
      for (const problem of problems) console.error(`release pre-flight: ${problem}`)
      process.exit(1)
    }
    console.log(`release pre-flight: tarball ok — ${tarball}`)
  } else {
    const refName = process.argv[2] ?? ''
    const problems = preflight(pkg, refName, await publishedVersions(pkg.name))
    if (problems.length > 0) {
      for (const problem of problems) console.error(`release pre-flight: ${problem}`)
      process.exit(1)
    }
    console.log(`release pre-flight: ok — ${pkg.name}@${pkg.version} (${refName})`)
  }
  } catch (error) {
    // An unreadable manifest or tarball is a failure, not a crash to be piped away: a release
    // gate that dies with a stack trace reads as "something else broke" and gets retried blind.
    console.error(`release pre-flight: could not run — ${error?.message ?? error}`)
    process.exit(1)
  }
}
