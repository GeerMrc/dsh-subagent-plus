/**
 * Pure settings-page aggregate logic, kept free of React and host types so it
 * is unit-testable without a renderer. (The child-route badge that once gave
 * this module its name is retired — the official model selector has owned the
 * child input-bar surface since host v0.2.3-alpha.3 — leaving the visibility,
 * bench-label, noise-band, and shared-as aggregates consumed by the settings
 * card.)
 * @module dsh-subagent-plus/client/badge-logic
 */

import { capabilityOf, familyScore, type CapabilityOverride } from '../capability-scoring.js'
import { NOISE_BAND } from '../strategy.js'

/** One candidate route as the visibility aggregate reads it. */
export interface VisibilityRoute {
  /** Route qualifier — a qualified override scores only its own route. */
  provider: string
  /** Raw model id as listed in the candidate routes. */
  model: string
}

/** KB-visibility aggregate of a candidate list (ADR 0016 3a F2): which
 *  candidates no layer knows (they hold zero rows whenever a known candidate
 *  exists — A-1), and whether every candidate is known-but-estimated (the
 *  ranking-basis hint). Mutually exclusive by construction: a list with
 *  unknowns never claims estimatedAll, because the hint would then describe
 *  rows those unknowns never receive.
 *  @param routes - the candidate route list.
 *  @param overrides - user-imported evaluation rows (L2), rescue path included.
 *  @returns the unknown model ids in list order plus the estimatedAll flag. */
export function kbVisibilityOf(
  routes: readonly VisibilityRoute[],
  overrides: readonly CapabilityOverride[],
): { unknownModels: string[]; estimatedAll: boolean } {
  const unknownModels: string[] = []
  let anyAnchored = false
  for (const route of routes) {
    const view = capabilityOf(route.model, overrides, undefined, route.provider)
    if (view.unknown) unknownModels.push(route.model)
    else if (!view.estimated) anyAnchored = true
  }
  return { unknownModels, estimatedAll: unknownModels.length === 0 && routes.length > 0 && !anyAnchored }
}

/** One derived mapping row as the bench aggregate reads it. */
export interface BenchRow {
  /** Route qualifier of the row's route. */
  provider: string
  /** Model id of the row's route. */
  model: string
}

/** Candidates holding no template row (G3, ADR 0016 3c): the middle failover
 *  tier — idle until a row's model fails, then the first takeover before the
 *  fallback is consulted. Surfaced as the bench hint so an idle candidate
 *  never reads as a bug.
 *  @param routes - the candidate route list.
 *  @param rows - the effective (derived or stored) mapping rows.
 *  @returns `provider/model` labels of candidates no row references. */
export function benchRouteLabelsOf(
  routes: readonly VisibilityRoute[],
  rows: readonly BenchRow[],
): string[] {
  const holding = new Set(rows.map(row => `${row.provider}/${row.model}`))
  return routes
    .filter(route => !holding.has(`${route.provider}/${route.model}`))
    .map(route => `${route.provider}/${route.model}`)
}

/** Noise-band visibility (H4, ADR 0016 3d): when the top two known
 *  candidates' S-family scores sit inside NOISE_BAND, the user's LISTING
 *  ORDER decides the review family — surfaced so the outcome never reads as
 *  an unexplained (or buggy) pick.
 *  @param routes - the candidate route list.
 *  @param overrides - user-imported evaluation rows (L2).
 *  @returns the top-two S-score gap when it falls inside the band and both
 *  candidates are known; undefined otherwise (including single-known lists). */
export function sBandGapOf(
  routes: readonly VisibilityRoute[],
  overrides: readonly CapabilityOverride[],
): number | undefined {
  // Mirror the S pool's composition (A-6): when any anchored candidate
  // exists, only ANCHORED S-scores compete for the review family — a
  // sub-band gap against an estimated runner-up cannot be reordered away
  // (A-6 bars the estimated model from winning S), so the hint stays silent
  // instead of promising a switch.
  let anchored: number[] = []
  let known: number[] = []
  for (const route of routes) {
    const view = capabilityOf(route.model, overrides, undefined, route.provider)
    if (view.unknown) continue
    const score = familyScore(view, 'S')
    known.push(score)
    if (!view.estimated) anchored.push(score)
  }
  const scores = anchored.length > 0 ? anchored : known
  if (scores.length < 2) return undefined
  scores.sort((left, right) => right - left)
  const gap = scores[0]! - scores[1]!
  return gap > 0 && gap < NOISE_BAND ? gap : undefined
}

/** Shared evaluation date (O4): one import stamps one asOf on every row, so
 *  the per-row date is repetition — when ALL rows carry the same date it is
 *  surfaced once; mixed dates (a later re-import next to preserved qualified
 *  rows) keep the per-row display.
 *  @param rows - the imported evaluation rows.
 *  @returns the shared date, or undefined for mixed/empty lists. */
export function sharedAsOfOf(rows: readonly { asOf: string }[]): string | undefined {
  if (rows.length === 0) return undefined
  const first = rows[0]!.asOf
  return rows.every(row => row.asOf === first) ? first : undefined
}
