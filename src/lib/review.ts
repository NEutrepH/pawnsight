import { create } from 'zustand'
import type { GameAnalysis, GameRecord, Ply } from './types'
import { applyUci, START_FEN } from './chess'
import { playSound } from './sound'

export type Tab = 'report' | 'analysis' | 'insights'

export interface BranchMove {
  uci: string
  san: string
  fen: string
  check: boolean
  mate: boolean
  captured?: string
}

export interface Branch {
  /** branch starts from the position after main-line ply `root` */
  root: number
  moves: BranchMove[]
  /** number of branch moves currently applied (0..moves.length) */
  pos: number
}

export interface RetryState {
  list: number[]
  i: number
  status: 'asking' | 'checking' | 'correct' | 'wrong' | 'shown'
  tried?: { uci: string; san: string }
}

interface ReviewState {
  game?: GameRecord
  plies: Ply[]
  startFen: string
  analysis?: GameAnalysis
  progress?: { done: number; total: number }
  error?: string
  ply: number
  branch: Branch | null
  tab: Tab
  flipped: boolean
  retry: RetryState | null
  reset: (game: GameRecord, plies: Ply[], startFen: string, ply: number) => void
  set: (patch: Partial<ReviewState>) => void
  goto: (ply: number, sound?: boolean) => void
  step: (delta: number) => void
  playUci: (uci: string) => void
  setBranch: (root: number, ucis: string[], pos?: number) => void
  exitBranch: () => void
}

function soundFor(m: { captured?: string; check?: boolean; mate?: boolean; san?: string }) {
  if (m.mate) playSound('end')
  else if (m.check) playSound('check')
  else if (m.captured) playSound('capture')
  else if (m.san?.startsWith('O-O')) playSound('castle')
  else playSound('move')
}

export const useReview = create<ReviewState>()((set, get) => ({
  plies: [],
  startFen: START_FEN,
  ply: 0,
  branch: null,
  tab: 'report',
  flipped: false,
  retry: null,
  reset: (game, plies, startFen, ply) =>
    set({ game, plies, startFen, ply, analysis: undefined, progress: undefined, error: undefined, branch: null, retry: null }),
  set: (patch) => set(patch),
  goto: (ply, sound = true) => {
    const { plies, ply: cur } = get()
    const next = Math.max(0, Math.min(plies.length, ply))
    if (next === cur && !get().branch) return
    set({ ply: next, branch: null })
    if (sound && next > 0 && next === cur + 1) soundFor(plies[next - 1])
    else if (sound && next !== cur) playSound('move')
  },
  step: (delta) => {
    const { branch, ply, plies } = get()
    if (branch) {
      const pos = branch.pos + delta
      if (pos < 0) {
        set({ branch: null, ply: branch.root })
        return
      }
      if (pos > branch.moves.length) return
      set({ branch: { ...branch, pos } })
      if (delta > 0) soundFor(branch.moves[pos - 1])
      else playSound('move')
      return
    }
    const next = Math.max(0, Math.min(plies.length, ply + delta))
    if (next === ply) return
    set({ ply: next })
    if (delta > 0) soundFor(plies[next - 1])
    else playSound('move')
  },
  playUci: (uci) => {
    const { branch, ply, plies, startFen } = get()
    const fenNow = branch
      ? branch.pos > 0
        ? branch.moves[branch.pos - 1].fen
        : ply > 0
          ? plies[ply - 1].fenAfter
          : startFen
      : ply > 0
        ? plies[ply - 1].fenAfter
        : startFen
    // following the game's own move: just step forward on the main line
    if (!branch && plies[ply]?.uci === uci) {
      set({ ply: ply + 1 })
      soundFor(plies[ply])
      return
    }
    if (branch && branch.moves[branch.pos]?.uci === uci) {
      set({ branch: { ...branch, pos: branch.pos + 1 } })
      soundFor(branch.moves[branch.pos])
      return
    }
    const r = applyUci(fenNow, uci)
    if (!r) return
    const move: BranchMove = { uci, san: r.san, fen: r.fen, check: r.check, mate: r.mate, captured: r.captured }
    if (branch) {
      const moves = [...branch.moves.slice(0, branch.pos), move]
      set({ branch: { root: branch.root, moves, pos: moves.length } })
    } else {
      set({ branch: { root: ply, moves: [move], pos: 1 } })
    }
    soundFor(move)
  },
  setBranch: (root, ucis, pos) => {
    const { plies, startFen } = get()
    let fen = root > 0 ? plies[root - 1].fenAfter : startFen
    const moves: BranchMove[] = []
    for (const u of ucis) {
      const r = applyUci(fen, u)
      if (!r) break
      moves.push({ uci: u, san: r.san, fen: r.fen, check: r.check, mate: r.mate, captured: r.captured })
      fen = r.fen
    }
    if (!moves.length) return
    const p = Math.max(1, Math.min(moves.length, pos ?? 1))
    set({ branch: { root, moves, pos: p }, ply: root })
    soundFor(moves[p - 1])
  },
  exitBranch: () => {
    const { branch } = get()
    if (!branch) return
    set({ branch: null, ply: branch.root })
  },
}))

/** FEN currently shown on the board. */
export function currentFen(s: Pick<ReviewState, 'branch' | 'ply' | 'plies' | 'startFen'>): string {
  if (s.branch && s.branch.pos > 0) return s.branch.moves[s.branch.pos - 1].fen
  const ply = s.branch ? s.branch.root : s.ply
  return ply > 0 ? s.plies[ply - 1].fenAfter : s.startFen
}
