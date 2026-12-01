import { createStore, del, get, set } from 'idb-keyval'
import type { GameAnalysis, GameRecord } from './types'
import { ANALYSIS_VERSION } from './analysis'

const store = createStore('pawnsight', 'kv')

export async function saveGame(g: GameRecord): Promise<void> {
  await set(`game:${g.id}`, g, store)
  const recent = ((await get<string[]>('recent', store)) ?? []).filter((id) => id !== g.id)
  recent.unshift(g.id)
  await set('recent', recent.slice(0, 200), store)
}

export async function loadGame(id: string): Promise<GameRecord | undefined> {
  return get<GameRecord>(`game:${id}`, store)
}

export async function saveAnalysis(id: string, a: GameAnalysis): Promise<void> {
  await set(`analysis:${id}`, a, store)
}

export async function loadAnalysis(id: string): Promise<GameAnalysis | undefined> {
  const a = await get<GameAnalysis>(`analysis:${id}`, store)
  if (a && a.version !== ANALYSIS_VERSION) return undefined
  return a
}

export async function deleteAnalysis(id: string): Promise<void> {
  await del(`analysis:${id}`, store)
}

export async function recentGames(limit = 50): Promise<GameRecord[]> {
  const ids = ((await get<string[]>('recent', store)) ?? []).slice(0, limit)
  const games = await Promise.all(ids.map((id) => loadGame(id)))
  return games.filter((g): g is GameRecord => !!g)
}

/** Lightweight summary of analysed games, for the games list. */
export interface AnalysisSummary {
  accuracy: { w: number; b: number }
}

export async function analysisSummary(id: string): Promise<AnalysisSummary | undefined> {
  const s = await get<AnalysisSummary & { version: number }>(`summary:${id}`, store)
  if (s && s.version === ANALYSIS_VERSION) return s
  return undefined
}

export async function saveSummary(id: string, s: AnalysisSummary): Promise<void> {
  await set(`summary:${id}`, { ...s, version: ANALYSIS_VERSION }, store)
}

/** Running per-category ratings (Openings / Tactics / Conversion) for an account. */
export interface CategoryRatings {
  opening: number
  tactics: number
  conversion: number
  /** game id -> deltas applied for that game */
  applied: Record<string, { opening: number; tactics: number; conversion: number }>
}

export async function loadCategories(user: string): Promise<CategoryRatings | undefined> {
  return get<CategoryRatings>(`cat:${user.toLowerCase()}`, store)
}

export async function saveCategories(user: string, c: CategoryRatings): Promise<void> {
  await set(`cat:${user.toLowerCase()}`, c, store)
}
