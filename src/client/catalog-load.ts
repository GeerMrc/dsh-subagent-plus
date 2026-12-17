/**
 * Catalogue loading across host lines: the `remote.models` namespace (0.3.0+)
 * or the removed `remote.session.modelCatalog` RPC (0.2.x). The deps view
 * keeps this unit testable without a live Remote service and keeps the
 * lazy-probe contract explicit: `getModels` is re-evaluated on every load, so
 * an assembly that mounts the namespace late is picked up without a restart,
 * and the property-chain ban (`ctx.remote.models` requires a static inject
 * this bundle does not declare) lives at the single call site in the entry.
 *
 * @module dsh-subagent-plus/client/catalog-load
 */
import type { CatalogGroup } from './settings-controller.js'

/** Structural view of the `remote.session.modelCatalog` result (0.2.x hosts);
 *  the group shape is the shared {@link CatalogGroup} so the wire type lives once. */
export interface ModelCatalogResult {
  ok: boolean
  value?: {
    groups: CatalogGroup[]
    failures?: unknown[]
  }
}

/** Structural view of the `remote.models.catalog` result (0.3.0+ hosts); the
 *  `models` Remote namespace succeeds the removed session-controller RPC and
 *  carries the error as `{ ok: false, error: { code, message } }`. */
export interface ModelsCatalogResult {
  ok: boolean
  value?: {
    groups?: CatalogGroup[]
    failures?: unknown[]
  }
  error?: { code: string; message: string }
}

/** The two Remote faces a catalogue load probes, in the order it probes them. */
export interface CatalogLoadDeps {
  /** Lazy probe for the 0.3.0+ `remote.models` namespace; `undefined` on
   *  0.2.x hosts and re-evaluated on every load. */
  getModels(): { catalog(): Promise<ModelsCatalogResult> } | undefined
  /** 0.2.x fallback: start the session-controller `modelCatalog` RPC, or
   *  `undefined` when the method is absent (0.3.0+ removed it). */
  loadLegacy(): Promise<ModelCatalogResult> | undefined
}

/**
 * Load the catalogue through whichever Remote namespace this host serves.
 * Prefers the `models` namespace; on hosts without it, falls back to the
 * session-controller RPC; with neither, the catalogue is unavailable.
 * @param deps - the two probed Remote faces.
 * @returns the shared wire view: catalogue groups plus a failure count.
 * @throws when neither namespace yields an `ok` payload.
 */
export async function loadCatalog(deps: CatalogLoadDeps): Promise<{ groups: CatalogGroup[]; failureCount: number }> {
  const models = deps.getModels()
  if (models !== undefined) {
    const result = await models.catalog()
    if (!result.ok || result.value === undefined) throw new Error(result.error !== undefined ? `${result.error.code}: ${result.error.message}` : 'model catalogue unavailable')
    return { groups: result.value.groups ?? [], failureCount: result.value.failures?.length ?? 0 }
  }
  const legacy = deps.loadLegacy()
  if (legacy !== undefined) {
    const result = await legacy
    if (!result.ok || result.value === undefined) throw new Error('model catalogue unavailable')
    return { groups: result.value.groups, failureCount: result.value.failures?.length ?? 0 }
  }
  throw new Error('model catalogue unavailable')
}
