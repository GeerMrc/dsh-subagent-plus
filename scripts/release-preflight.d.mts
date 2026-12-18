/** Type declarations for the release pre-flight script, so its spec imports
 *  it under strict TypeScript (the script itself stays plain .mjs — run by
 *  release.yml, not built). R13: the tarball face's pure exports join the
 *  surface (the tag face is unchanged). */

/** A source-tree locale file or the manifest's `files` entry. */
export function verifyTarball(
  tarballEntries: readonly string[],
  localeFiles: readonly string[],
  detailTargets: readonly string[],
  exportTargets?: readonly string[],
  placeholderScan?: readonly string[] | null,
  whitelist?: readonly string[],
): string[]

export function manifestProsePlaceholders(
  pkg: { name?: unknown; description?: unknown },
): string[]

export function scanPlaceholders(
  readFile: (entry: string) => Promise<string> | string,
  entries: readonly string[],
  whitelist?: readonly RegExp[],
): Promise<string[]>

export function detailRule(value: unknown): string | undefined

export function unexportedFiles(
  exportsField: unknown,
  files: readonly string[],
): string[]

export function preflight(
  pkg: { name: string; version: string; private?: boolean },
  refName: string,
  publishedVersions: readonly string[] | undefined,
): string[]
