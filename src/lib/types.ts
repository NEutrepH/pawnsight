export type Color = 'w' | 'b'

export type Quality =
  | 'brilliant'
  | 'very_good'
  | 'best'
  | 'excellent'
  | 'good'
  | 'theoretical'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder'
  | 'forced'

/** Engine score, always from White's point of view. */
export interface Score {
  cp?: number
  /** mate in N: > 0 White mates, < 0 Black mates */
  mate?: number
  /** set on finished positions (checkmate / stalemate / draw) */
  result?: '1-0' | '0-1' | '1/2-1/2'
}

export interface EngineLine {
  multipv: number
  depth: number
  score: Score
  /** principal variation in UCI notation */
  pv: string[]
}

export interface PositionEval {
  depth: number
  lines: EngineLine[]
  terminal?: 'checkmate' | 'stalemate' | 'draw'
}

export interface PlayerInfo {
  name: string
  elo?: number
}

export type GameSource = 'chesscom' | 'lichess' | 'pgn' | 'demo'

export interface GameRecord {
  id: string
  source: GameSource
  url?: string
  white: PlayerInfo
  black: PlayerInfo
  result: '1-0' | '0-1' | '1/2-1/2' | '*'
  termination?: string
  /** e.g. "600", "180+2" */
  timeControl?: string
  /** unix ms */
  endTime?: number
  pgn: string
  importedAt: number
}

export interface Ply {
  /** 1-based index of the half-move */
  index: number
  san: string
  uci: string
  color: Color
  from: string
  to: string
  piece: string
  captured?: string
  promotion?: string
  fenBefore: string
  fenAfter: string
  check: boolean
  mate: boolean
  castle?: 'k' | 'q'
  /** clock remaining after the move, seconds */
  clock?: number
  /** time spent on the move, seconds */
  time?: number
}

export interface Opening {
  eco: string
  name: string
}

export interface PlyAnalysis {
  index: number
  quality: Quality
  /** move accuracy 0..100 */
  accuracy: number
  /** win chances of the mover, 0..100 */
  winBefore: number
  winAfter: number
  /** win% lost by the mover (>= 0) */
  loss: number
  evalBefore: Score
  evalAfter: Score
  bestUci?: string
  bestSan?: string
  /** best line from the position before the move (UCI) */
  bestPv?: string[]
  /** best reply line from the position after the move (UCI) */
  replyPv?: string[]
  /** score of the second best move (White POV), for "only move" detection */
  secondScore?: Score
  opening?: Opening
  sacrifice?: boolean
  /** centipawn loss (capped), used for ACPL */
  cpl: number
}

export type Phase = 'opening' | 'middlegame' | 'endgame'

export interface SideSummary {
  accuracy: number
  elo: number
  acpl: { opening: number; middlegame: number; endgame: number; all: number }
  counts: Partial<Record<Quality, number>>
}

export interface TacticMoment {
  ply: number
  color: Color
  kind: string
  status: 'found' | 'missed'
}

export interface GameAnalysis {
  version: number
  depth: number
  createdAt: number
  /** evals of positions 0..n (0 = start position) */
  evals: PositionEval[]
  plies: PlyAnalysis[]
  white: SideSummary
  black: SideSummary
  opening?: Opening & { lastBookPly: number }
  /** first ply of the middlegame / endgame (1-based), or null if never reached */
  phases: { middlegame: number | null; endgame: number | null }
  tactics: TacticMoment[]
}
