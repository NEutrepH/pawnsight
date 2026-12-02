import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { playerKey, useSettings } from './store'

/** Learning progress, kept separately for each player (see playerKey). */

export interface LessonProgress {
  done: boolean
  mistakes: number
  at: number
}

export interface PuzzleResult {
  id: string
  rating: number
  ok: boolean
  delta: number
  at: number
}

export interface PuzzleStats {
  rating: number
  played: number
  solved: number
  streak: number
  best: number
  recent: PuzzleResult[]
}

export interface LineProgress {
  runs: number
  clean: number
  at: number
}

export interface TreeProgress {
  /** ids of the validated steps (see stepsOf in src/learn/tree.ts) */
  done: string[]
  /** last time the tree was practised */
  at: number
  /** lines played in free practice */
  free?: number
}

export interface PlayerProgress {
  lessons: Record<string, LessonProgress>
  puzzles: PuzzleStats
  lines: Record<string, LineProgress>
  /** opening trees ("parcours"); missing in progress saved before they existed */
  trees?: Record<string, TreeProgress>
}

export const START_PUZZLE_RATING = 1000
/** a line counts as learned after this many runs without a mistake */
export const LINE_LEARNED = 3

export function emptyProgress(): PlayerProgress {
  return {
    lessons: {},
    puzzles: { rating: START_PUZZLE_RATING, played: 0, solved: 0, streak: 0, best: 0, recent: [] },
    lines: {},
    trees: {},
  }
}

const EMPTY = emptyProgress()

interface ProgressStore {
  players: Record<string, PlayerProgress>
  update: (key: string, fn: (p: PlayerProgress) => PlayerProgress) => void
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set) => ({
      players: {},
      update: (key, fn) => set((s) => ({ players: { ...s.players, [key]: fn(s.players[key] ?? emptyProgress()) } })),
    }),
    { name: 'pawnsight-progress', version: 1, partialize: (s) => ({ players: s.players }) },
  ),
)

/** Progress of the active player (or of a guest), and a way to change it. */
export function useMyProgress() {
  const key = useSettings((s) => playerKey(s.account))
  const progress = useProgressStore((s) => s.players[key]) ?? EMPTY
  const updateFor = useProgressStore((s) => s.update)
  const update = (fn: (p: PlayerProgress) => PlayerProgress) => updateFor(key, fn)
  return { key, progress, update }
}

export function progressOf(key: string): PlayerProgress {
  return useProgressStore.getState().players[key] ?? EMPTY
}

/** Elo-style change of the puzzle rating after one rated puzzle. */
export function puzzleDelta(stats: PuzzleStats, puzzleRating: number, ok: boolean): number {
  const k = stats.played < 15 ? 48 : 32
  const expected = 1 / (1 + 10 ** ((puzzleRating - stats.rating) / 400))
  return Math.round(k * ((ok ? 1 : 0) - expected))
}
