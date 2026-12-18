import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { manifestProsePlaceholders, preflight, scanPlaceholders, unexportedFiles, verifyTarball } from '../scripts/release-preflight.mjs'

/** PH6: release.yml runs the pre-flight BEFORE creating the GitHub Release,
 *  so a tree that cannot publish fails early instead of at `npm publish`
 *  (after the release and its tag already exist). */
describe('release pre-flight (PH6)', () => {
  const pkg = { name: 'dsh-subagent-plus', version: '0.0.4' }

  it('passes a publishable tree: matching tag, not private, version unseen on npm', () => {
    expect(preflight(pkg, 'v0.0.4', ['0.0.1', '0.0.2', '0.0.3'])).toEqual([])
  })

  it('passes a prerelease tag that names the prerelease version', () => {
    expect(preflight({ ...pkg, version: '0.0.5-rc.1' }, 'v0.0.5-rc.1', [])).toEqual([])
  })

  it('refuses a tag that names another version than package.json', () => {
    expect(preflight(pkg, 'v0.0.5', [])).toEqual([
      'tag "v0.0.5" names 0.0.5 but package.json is 0.0.4',
    ])
  })

  it('refuses a non-release ref', () => {
    expect(preflight(pkg, 'main', [])).toEqual(['ref "main" is not a release tag (expected v<semver>)'])
    expect(preflight(pkg, '', [])).toEqual(['ref "" is not a release tag (expected v<semver>)'])
  })

  it('refuses a private tree — the release commit must remove "private"', () => {
    expect(preflight({ ...pkg, private: true }, 'v0.0.4', [])).toEqual([
      'package.json is private — remove "private" in the release commit (docs/release-runbook.md)',
    ])
  })

  it('refuses a version that is already on npm', () => {
    expect(preflight(pkg, 'v0.0.4', ['0.0.3', '0.0.4'])).toEqual([
      'version 0.0.4 is already published to npm',
    ])
  })

  it('fails closed when the registry could not be read', () => {
    expect(preflight(pkg, 'v0.0.4', undefined)).toEqual([
      'could not read https://registry.npmjs.com to check whether 0.0.4 is already published',
    ])
  })

  it('reports every problem at once', () => {
    // Tag/version mismatch, private, and the package's own version already on npm.
    const problems = preflight({ ...pkg, private: true }, 'v0.0.3', ['0.0.4'])
    expect(problems).toEqual([
      'tag "v0.0.3" names 0.0.3 but package.json is 0.0.4',
      'package.json is private — remove "private" in the release commit (docs/release-runbook.md)',
      'version 0.0.4 is already published to npm',
    ])
  })

  it('rejects THIS tree while it is private — the guard is wired to the real manifest', () => {
    const real = JSON.parse(readFileSync('package.json', 'utf8')) as { name: string; version: string; private?: boolean }
    expect(preflight(real, `v${real.version}`, []).some(problem => problem.includes('is private'))).toBe(real.private === true)
  })
})

/**
 * Tarball face (R13, W-03 closure): the repo preflight gains the SKILL
 * template's full --tarball verification. These assertions pin the pure
 * exports so the CLI surface cannot rot — every red here is a red the
 * release workflow would otherwise discover only on tag day.
 */
describe('release pre-flight tarball face (R13)', () => {
  const packed = (files: string[]): string[] => files.map(file => `package/${file}`)

  it('verifyTarball flags every shipped-face hole at once', () => {
    const problems = verifyTarball(
      packed(['lib/index.js', 'docs/plugin-page.en.md', 'docs/decisions/secret.md']),
      ['locale/zh.json', 'locale/en.json'],
      ['docs/plugin-page.zh.md'],
      ['lib/index.js', 'lib/client.js'],
      ['docs/plugin-page.en.md:4: <Point one>'],
      ['lib', 'locale', 'docs', 'src'],
    )
    expect(problems).toEqual([
      '"locale/zh.json" exists in the source tree but is missing from the tarball (the host resolves the intro card through it — silent README fallback)',
      '"locale/en.json" exists in the source tree but is missing from the tarball (the host resolves the intro card through it — silent README fallback)',
      'meta.detail target "docs/plugin-page.zh.md" missing from the tarball (hard error, no README fallback)',
      'internal governance doc leaked into the tarball: package/docs/decisions/secret.md',
      'exports points at "lib/client.js" but the tarball does not contain it — a build half wiped the other half\'s output while every local gate stayed green',
      'files whitelist names "locale" but the tarball contains nothing under it',
      'files whitelist names "src" but the tarball contains nothing under it',
      'placeholder shipped: docs/plugin-page.en.md:4: <Point one>',
    ])
  })

  it('verifyTarball passes a healthy tarball', () => {
    const problems = verifyTarball(
      packed(['lib/index.js', 'lib/client.js', 'locale/zh.json', 'locale/en.json', 'docs/plugin-page.zh.md', 'docs/plugin-page.en.md']),
      ['locale/zh.json', 'locale/en.json'],
      ['docs/plugin-page.zh.md', 'docs/plugin-page.en.md'],
      ['lib/index.js', 'lib/client.js'],
      [],
      ['lib', 'locale', 'docs'],
    )
    expect(problems).toEqual([])
  })

  it('scanPlaceholders reports content placeholders but exempts identity tokens in CHANGELOG entries only', async () => {
    const files = new Map<string, string>([
      ['package/docs/plugin-page.en.md', '# Card\n\nDoes <Point one> things.\n'],
      ['package/CHANGELOG.md', '## v0.2.0\n\n- replaced <plugin-id> and <year> tokens; <Point one> remains content\n'],
      ['package/lib/index.js', 'const x: Map<string, number> = new Map()\n'],
      ['package/LICENSE', 'Copyright (c) 2026 holder\n'],
    ])
    const hits = await scanPlaceholders(async (entry: string) => files.get(entry) ?? '', [...files.keys()], [])
    expect(hits).toEqual([
      'docs/plugin-page.en.md:3: <Point one>',
      // CHANGELOG: <plugin-id>/<year> are identity-token groups (exempt per group); <Point one> is content (reported)
      'CHANGELOG.md:3: <Point one>',
    ])
  })

  it('scanPlaceholders skips the governance docs and package.json spec syntax', async () => {
    const files = new Map<string, string>([
      ['package/docs/decisions/leak.md', '<Point one>'],
      ['package/package.json', '{"exports": {"./client": {"types": "./x.d.ts"}} <Point one> in description'],
    ])
    const hits = await scanPlaceholders(async (entry: string) => files.get(entry) ?? '', [...files.keys()], [])
    expect(hits).toEqual([])
  })

  it('manifestProsePlaceholders checks only name and description', () => {
    expect(manifestProsePlaceholders({ name: 'dsh-subagent-plus', description: 'Routes children.' })).toEqual([])
    expect(manifestProsePlaceholders({ name: 'dsh-subagent-plus', description: '<Point one> does routing' })).toEqual([
      'package.json description ships a placeholder: <Point one>',
    ])
  })

  it('unexportedFiles lists locale files the exports field cannot resolve', () => {
    expect(unexportedFiles({ './locale/*.json': './locale/*.json' }, ['locale/zh.json'])).toEqual([])
    expect(unexportedFiles({ './client': './lib/client.js' }, ['locale/zh.json'])).toEqual(['locale/zh.json'])
    expect(unexportedFiles(undefined, ['locale/zh.json'])).toEqual([])
  })

  it('the repo whitelists its own documented command/UI-example placeholders — real residue still reports', async () => {
    // Read from the module source: the CLI tarball face passes these patterns to
    // scanPlaceholders. They are this repo's PROSE (command examples like
    // `dsh-subagent-plus-<ver>.tgz`, the UI-copy sample 「当前：<档名>」, the log
    // sample "<角色名>"), not unfilled template tokens — but the whitelist must
    // stay narrow: a content placeholder like <Point one> still reports.
    const source = readFileSync('scripts/release-preflight.mjs', 'utf8')
    for (const literal of ['<ver>', '<pkg>', '<product>', '<name>', '<档名>', '<角色名>']) {
      expect(source, `${literal} must stay whitelisted`).toContain(`/${literal}/`)
    }
    const files = new Map<string, string>([
      ['package/README.md', 'Install with dsh-subagent-plus-<ver>.tgz, or <Point one> for short.\n'],
    ])
    const hits = await scanPlaceholders(async (entry: string) => files.get(entry) ?? '', [...files.keys()], [/<ver>/, /<pkg>/, /<product>/, /<name>/, /<档名>/, /<角色名>/])
    expect(hits).toEqual(['README.md:1: <Point one>'])
  })
})
