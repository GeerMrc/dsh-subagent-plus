#!/usr/bin/env node
/**
 * Content-level secret scan of a repo's git history — the zero-dependency recipe the takeover
 * review's 历史密钥 row points at (gitleaks works too when it is on the machine; this script is
 * the always-available equivalent). Read-only: the only git invocations are rev-list and
 * cat-file, nothing writes.
 *
 * Method: `git rev-list --all --objects` enumerates every object with its path, then blobs are
 * dumped in batches through `git cat-file --batch` and scanned as latin-1 text (a byte-for-byte
 * view — no encoding guess can miss an ASCII secret). Blobs over 1 MiB are skipped and counted
 * (a vendored bundle or a tarball would otherwise drown the report; a real key file is small).
 *
 * Pattern families (deliberately few and high-signal — a first pass that cries wolf hides the
 * real hits, and every hit is a P1 for a HUMAN to confirm, never an automated verdict):
 *   - PEM private-key blocks (BEGIN/END … PRIVATE KEY, incl. OPENSSH/EC/PGP forms)
 *   - AWS access key ids (AKIA + 16 chars)
 *   - Slack tokens (xox[abprs]-…)
 *   - GitHub tokens (gh[pousr]_ + 20+ chars)
 *   - generic long values assigned to api[_-]key / secret / token — the coarse net: hits are
 *     candidates (a URL query or a test fixture matches too); the human decides.
 *
 * Usage:  node scan-secrets.mjs [--root <dir>]
 * Exit:   0 = no hit, 1 = at least one candidate hit, 2 = the target is not a git repository
 *         (or git itself failed — the message says which).
 *
 * Also exports `scanText(text)` — the same pattern families run over WORKING-TREE text (the
 * CI secret-pattern step and the SKILL's 五面过一眼 checklist call it directly); importing the
 * module does NOT run the history scan (main-module guard).
 *
 * @module scan-secrets
 */
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/** the scan families, in report order; the optional third item rejects a candidate hit (tuned
 *  against the five real repos per the plan's uncalibrated-patterns note — see the rejection
 *  helper below) */
export const PATTERNS = [
  ['PEM private key', /-----(?:BEGIN|END) [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/],
  ['AWS access key id', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{20,}\b/],
  ['generic credential assignment', /(?:api[_-]?key|secret|token)\s*[:=]\s*["']?([A-Za-z0-9_\-./+]{16,})/i, genericReject],
]

/** obvious placeholder values (tests, docs) that are not secrets */
const GENERIC_STOP = /(?:fake|dummy|example|redacted|placeholder|sample|xxxxx)/i

/**
 * Whether a generic-family match is indirection rather than a credential, tuned on the five real
 * repos: a member-expression chain (`resolveApiKey: this.options.resolveApiKey`) assigns no
 * literal, a filesystem path is not one, an obvious placeholder is not one, and a token inside a
 * localhost URL guards a dev server that never leaves the machine.
 * @param line - the matched line.
 * @param match - the pattern match (group 1 = the candidate value).
 * @returns whether to skip this hit.
 */
function genericReject(line, match) {
  const value = match[1]
  if (/^[A-Za-z_$][\w$]*(?:\.[\w$]+)+$/.test(value)) return true // member chain: process.env.X, this.options.y
  if (value.startsWith('/')) return true // a filesystem path
  if (GENERIC_STOP.test(value)) return true
  return /https?:\/\/(?:127\.0\.0\.1|localhost)[:/]/i.test(line)
}

/**
 * Scan one working-tree text for the pattern families (PATTERNS + the generic-family rejects) —
 * the same per-line loop the history scan runs, exported for CI's working-tree step and the
 * SKILL's 五面过一眼 checklist. A hit is a LOCATOR, not a verdict.
 * @param text - the file's text (any encoding the caller already decoded).
 * @returns one entry per family/line, `{family, line, text}` with the trimmed line (capped).
 */
export function scanText(text) {
  const lines = text.split('\n')
  const hits = []
  const seen = new Set()
  for (const [family, pattern, reject] of PATTERNS) {
    for (let l = 0; l < lines.length; l++) {
      const m = pattern.exec(lines[l])
      if (m === null || seen.has(family + ':' + l)) continue
      if (reject !== undefined && reject(lines[l], m)) continue
      seen.add(family + ':' + l)
      hits.push({ family, line: l + 1, text: lines[l].trim().slice(0, 80) })
    }
  }
  return hits
}

/** blobs above this size are counted as skipped, not scanned (see header) */
const MAX_BLOB_BYTES = 1_000_000
/** object ids per cat-file batch — big enough to be few spawns, small enough for maxBuffer */
const BATCH = 400

/**
 * Whether a history path is a secret-looking FILE NAME (the name scan the legacy-diagnose
 * history group mirrors). Name coarseness is by design — the hit asks for a human look; the
 * credential-store rule is narrower than the literal `credentials*` glob because governance
 * prose (`credentials-wiring.md`) is not a store.
 * @param path - a repo-relative path from git history.
 * @returns the rule family the path matches, or undefined when it matches none.
 */
export function secretNameFamily(path) {
  const base = path.split('/').pop() ?? ''
  if (/(?:^|\/)\.env(?:\.|$)/.test(path) || base === '.env' || base.startsWith('.env.')) return 'env file'
  if (base.endsWith('.pem')) return 'PEM key file'
  if (base === 'id_rsa' || base === 'id_ed25519') return 'SSH private key'
  if (base.endsWith('.p12') || base.endsWith('.pfx')) return 'PKCS#12 keystore'
  if (base === 'credentials' || /^credentials\.(?:json|ya?ml|txt|store|db)$/i.test(base)) return 'credential store'
  if (base === '.npmrc') return 'npm config'
  if (base === '.netrc') return 'netrc'
  if (base.endsWith('.json') && base.toLowerCase().includes('key')) return 'key json'
  return undefined
}

/** main-module guard: the exports above import cleanly; the history scan below runs only when
 *  this file is the invoked script (the CI step imports scanText without triggering a scan). */
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
const rootArg = process.argv.includes('--root') ? process.argv[process.argv.indexOf('--root') + 1] : undefined
if (process.argv.includes('--root') && (rootArg === undefined || rootArg.startsWith('--'))) {
  console.error('scan-secrets: --root needs a directory — usage: scan-secrets.mjs [--root <dir>]')
  process.exit(2)
}
const root = resolve(rootArg ?? '.')

const git = (args, input) => spawnSync('git', ['-C', root, ...args], { input, maxBuffer: 1 << 30 }) // no encoding: stdout/stderr come back as Buffers, which the batch parser needs
const probe = git(['rev-parse', '--show-toplevel'])
if (probe.status !== 0) {
  console.error(`scan-secrets: ${root} is not readable as a git repository — ${(probe.stderr ?? '').toString().trim().split('\n')[0]}`)
  process.exit(2)
}

const listed = git(['rev-list', '--all', '--objects'])
if (listed.status !== 0) {
  console.error(`scan-secrets: git rev-list failed — ${(listed.stderr ?? '').toString().trim().split('\n')[0]}`)
  process.exit(2)
}
/** object id -> every path rev-list saw it under (renames give several; all are reported) */
const paths = new Map()
for (const line of listed.stdout.toString().split('\n')) {
  if (line.trim() === '') continue
  const at = line.indexOf(' ')
  const sha = at === -1 ? line : line.slice(0, at)
  const path = at === -1 ? '(no path)' : line.slice(at + 1)
  if (!paths.has(sha)) paths.set(sha, new Set())
  paths.get(sha).add(path)
}
const shas = [...paths.keys()]

/** @type {Array<{sha: string, path: string, family: string, line: number}>} */
const hits = []
let blobs = 0
let skipped = 0
for (let i = 0; i < shas.length; i += BATCH) {
  const batch = shas.slice(i, i + BATCH)
  const dump = git(['cat-file', '--batch'], batch.join('\n') + '\n')
  if (dump.status !== 0) {
    console.error(`scan-secrets: git cat-file failed — ${(dump.stderr ?? '').toString().trim().split('\n')[0]}`)
    process.exit(2)
  }
  // parse the batch stream: "<sha> <type> <size>\n<raw bytes>\n" per answer, "missing" for absent ids
  const out = dump.stdout
  let at = 0
  while (at < out.length) {
    const nl = out.indexOf(0x0a, at)
    if (nl === -1) break
    const header = out.slice(at, nl).toString()
    const [sha, type, sizeRaw] = header.split(/\s+/)
    if (type === 'missing' || type === undefined) { at = nl + 1; continue }
    const size = Number(sizeRaw)
    if (!Number.isFinite(size)) { at = nl + 1; continue }
    at = nl + 1
    const body = out.slice(at, at + size)
    at += size + 1 // the LF cat-file appends after the content (trees/commits have content too — skipped, not scanned)
    if (type !== 'blob') continue
    blobs++
    if (size > MAX_BLOB_BYTES) { skipped++; continue }
    const text = body.toString('latin1')
    for (const hit of scanText(text)) for (const path of paths.get(sha) ?? []) hits.push({ sha, path, ...hit })
  }
}

if (hits.length === 0) {
  console.log(`scan-secrets: no secret-looking content in history (${blobs} blobs scanned${skipped > 0 ? `, ${skipped} over ${MAX_BLOB_BYTES} bytes skipped` : ''}).`)
  process.exit(0)
}
for (const h of hits) console.log(`[${h.family}] ${h.path}:${h.line} (blob ${h.sha.slice(0, 12)})`)
console.log(`\nscan-secrets: ${hits.length} candidate hit${hits.length === 1 ? '' : 's'} — names and patterns are LOCATORS, not verdicts: confirm each by reading the blob (git show <sha>), and treat a real secret as a rotate-and-rewrite decision for the user, never a silent cleanup.`)
process.exit(1)
}
