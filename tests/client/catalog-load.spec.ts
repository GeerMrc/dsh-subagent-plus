import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { loadCatalog, type ModelsCatalogResult } from '../../src/client/catalog-load.js'

/** One shared group shape; the wire group identity is the matching key. */
const group = { id: 'sz', name: 'sz', models: [{ id: 'Qwen3.8-27B-FP8', name: 'Qwen3.8-27B-FP8' }] }

/** A models-namespace face returning a canned result on each catalog() call. */
function modelsFace(result: ModelsCatalogResult): { catalog: ReturnType<typeof vi.fn> } {
  return { catalog: vi.fn(async () => result) }
}

/** A 0.2.x legacy-RPC thunk face; `undefined as never` becomes `loadLegacy: () => undefined`. */
function legacyRpc(result: { ok: boolean; value?: { groups: typeof group[]; failures?: unknown[] } }): ReturnType<typeof vi.fn> & (() => Promise<{ ok: boolean; value?: { groups: typeof group[]; failures?: unknown[] } }>) {
  return vi.fn(async () => result) as never
}

describe('catalog load (models-remote migration, 2026-12-17 breakage #1)', () => {
  it('serves from the models namespace with groups and failure count on 0.3.0+ hosts', async () => {
    const failure = { id: 'hh', name: 'hh', message: 'no credentials' }
    const loaded = await loadCatalog({
      getModels: () => modelsFace({ ok: true, value: { groups: [group], failures: [failure] } }),
      loadLegacy: () => undefined,
    })
    expect(loaded).toEqual({ groups: [group], failureCount: 1 })
  })

  it('treats an empty models groups array as an empty catalogue, not an error', async () => {
    const loaded = await loadCatalog({
      getModels: () => modelsFace({ ok: true, value: { groups: [], failures: [] } }),
      loadLegacy: () => undefined,
    })
    expect(loaded).toEqual({ groups: [], failureCount: 0 })
  })

  it('throws with the error code and message from an ok:false models envelope', async () => {
    await expect(loadCatalog({
      getModels: () => modelsFace({ ok: false, error: { code: 'models/provider-credentials-unavailable', message: 'locked' } }),
      loadLegacy: () => undefined,
    })).rejects.toThrow('models/provider-credentials-unavailable: locked')
  })

  it('falls back to the session modelCatalog RPC when the models namespace is absent (0.2.x hosts)', async () => {
    const legacy = legacyRpc({ ok: true, value: { groups: [group] } })
    const loaded = await loadCatalog({ getModels: () => undefined, loadLegacy: legacy })
    expect(legacy).toHaveBeenCalledTimes(1)
    expect(loaded).toEqual({ groups: [group], failureCount: 0 })
  })

  it('throws when the legacy RPC answers ok:false', async () => {
    await expect(loadCatalog({
      getModels: () => undefined,
      loadLegacy: legacyRpc({ ok: false, value: undefined }),
    })).rejects.toThrow('model catalogue unavailable')
  })

  it('throws when neither namespace serves the catalogue (no models, no legacy method)', async () => {
    await expect(loadCatalog({ getModels: () => undefined, loadLegacy: () => undefined }))
      .rejects.toThrow('model catalogue unavailable')
  })

  it('re-probes the models namespace on every load, so a late-mounted namespace heals without a restart', async () => {
    // The first load runs before the models namespace mounts (0.2.x-shaped
    // host or an assembly that mounts settingsControllerRemote later); the
    // second load sees it. The per-call probe — not an apply()-time snapshot —
    // is what makes the channel switch without a restart (takeover F1).
    let mounted: ReturnType<typeof modelsFace> | undefined
    const legacy = legacyRpc({ ok: true, value: { groups: [group] } })
    const deps = {
      getModels: () => mounted,
      loadLegacy: () => legacy(),
    }
    const first = await loadCatalog(deps)
    expect(first).toEqual({ groups: [group], failureCount: 0 })
    expect(legacy).toHaveBeenCalledTimes(1)
    mounted = modelsFace({ ok: true, value: { groups: [group, group] } })
    const second = await loadCatalog(deps)
    expect(second.groups).toHaveLength(2)
    expect(mounted.catalog).toHaveBeenCalledTimes(1)
    expect(legacy).toHaveBeenCalledTimes(1)
  })

  it('prefers the models namespace even when the legacy method also exists (mixed-face host)', async () => {
    const models = modelsFace({ ok: true, value: { groups: [group] } })
    const legacy = legacyRpc({ ok: true, value: { groups: [] } })
    await loadCatalog({ getModels: () => models, loadLegacy: legacy })
    expect(models.catalog).toHaveBeenCalledTimes(1)
    expect(legacy).not.toHaveBeenCalled()
  })
})

describe('catalogue invalidation wiring (2026-12-17 breakage #4)', () => {
  // Source-level assertion in the style of tests/client-boundary.spec.ts: the
  // entry registers every catalogue-invalidation event the official model
  // selection surfaces listen to, unconditionally (dormant on hosts that never
  // emit them). Behavior of refreshCatalog is covered in settings-controller.spec.
  const entry = readFileSync(join(process.cwd(), 'src', 'client', 'index.ts'), 'utf8')

  it.each([
    'llm/adapters-updated',
    'llm/models-updated',
    'credentials/record-updated',
    'credentials/reference-updated',
    'settings/document-updated',
  ])('registers the %s remote event', (event) => {
    expect(entry).toContain(`ctx.remote.$on('${event}'`)
  })

  it('keeps the connection generation invalidation on the context face', () => {
    expect(entry).toContain("ctx.on('connection/reset'")
  })
})
