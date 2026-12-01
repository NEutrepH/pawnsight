import { Chess, type Square } from 'chess.js'
import type {
  Color,
  GameAnalysis,
  Opening,
  Ply,
  PlyAnalysis,
  PositionEval,
  Quality,
  Score,
  SideSummary,
  TacticMoment,
} from './types'
import { batchEngine } from './engine'
import {
  applyUci,
  forkTargets,
  isSacrifice,
  legalMoveCount,
  majorsAndMinors,
  parsePgn,
  pvToSan,
  sideToMove,
  PIECE_VALUE,
} from './chess'
import { cpOf, estimateElo, gameAccuracy, moveAccuracy, winFor, winPercent } from './accuracy'
import { isBookPosition, loadBook, openingAt } from './openings'

export const ANALYSIS_VERSION = 5
export const DEFAULT_REVIEW_DEPTH = 16

export interface AnalysisProgress {
  done: number
  total: number
}

/** Score of an evaluated position (White POV), terminal positions included. */
export function evalScore(e: PositionEval | undefined, fen: string): Score {
  if (!e) return { cp: 0 }
  if (e.terminal === 'checkmate') return { result: sideToMove(fen) === 'w' ? '0-1' : '1-0' }
  if (e.terminal) return { result: '1/2-1/2' }
  return e.lines[0]?.score ?? { cp: 0 }
}

export async function evaluatePosition(fen: string, depth: number, multipv = 2): Promise<PositionEval> {
  const chess = new Chess(fen)
  if (chess.isCheckmate()) return { depth: 0, lines: [], terminal: 'checkmate' }
  if (chess.isStalemate()) return { depth: 0, lines: [], terminal: 'stalemate' }
  if (chess.isInsufficientMaterial()) return { depth: 0, lines: [], terminal: 'draw' }
  const res = await batchEngine().analyze(fen, { depth, multipv, movetime: 6000 })
  return { depth: res.depth, lines: res.lines.map((l) => ({ ...l, pv: l.pv.slice(0, 14) })) }
}

export async function analyzeGame(
  pgn: string,
  opts: { depth?: number; onProgress?: (p: AnalysisProgress) => void; signal?: AbortSignal } = {},
): Promise<GameAnalysis> {
  const depth = opts.depth ?? DEFAULT_REVIEW_DEPTH
  const { startFen, plies } = parsePgn(pgn)
  const fens = [startFen, ...plies.map((p) => p.fenAfter)]
  const book = await loadBook()
  batchEngine().newGame()
  const evals: PositionEval[] = []
  opts.onProgress?.({ done: 0, total: fens.length })
  for (let i = 0; i < fens.length; i++) {
    if (opts.signal?.aborted) throw new DOMException('Analysis cancelled', 'AbortError')
    evals.push(await evaluatePosition(fens[i], depth))
    opts.onProgress?.({ done: i + 1, total: fens.length })
  }
  return buildAnalysis(plies, evals, fens, depth, book)
}

type Book = Awaited<ReturnType<typeof loadBook>>

export function buildAnalysis(plies: Ply[], evals: PositionEval[], fens: string[], depth: number, book: Book): GameAnalysis {
  const scores = fens.map((f, i) => evalScore(evals[i], f))
  const wins = scores.map(winPercent)
  const out: PlyAnalysis[] = []
  let inBook = true
  let opening: Opening | undefined
  let lastBookPly = 0

  for (const p of plies) {
    const i = p.index
    const mover = p.color
    const before = evals[i - 1]
    const sBefore = scores[i - 1]
    const sAfter = scores[i]
    const winBefore = winFor(sBefore, mover)
    const winAfter = winFor(sAfter, mover)
    const loss = Math.max(0, winBefore - winAfter)
    const best = before?.lines[0]
    const second = before?.lines[1]
    const cpl =
      mover === 'w' ? Math.max(0, cpOf(sBefore) - cpOf(sAfter)) : Math.max(0, cpOf(sAfter) - cpOf(sBefore))

    let isBook = false
    if (inBook && isBookPosition(book, p.fenAfter)) {
      isBook = true
      lastBookPly = i
      const o = openingAt(book, p.fenAfter)
      if (o) opening = o
    } else inBook = false

    const prev = out[i - 2]
    const prevPly = plies[i - 2]
    let quality: Quality
    let sacrifice = false
    const legal = legalMoveCount(p.fenBefore)
    // the engine's top move, or its second choice when both are practically equal
    const isBest =
      !!best &&
      (best.pv[0] === p.uci ||
        (!!second && second.pv[0] === p.uci && Math.abs(winFor(best.score, mover) - winFor(second.score, mover)) <= 0.6))

    if (isBook) quality = 'theoretical'
    else if (legal === 1) quality = 'forced'
    else {
      if (isBest) quality = 'best'
      else if (loss <= 2) quality = 'excellent'
      else if (loss <= 5) quality = 'good'
      else if (loss <= 10) quality = 'inaccuracy'
      else if (loss <= 20) quality = 'mistake'
      else quality = 'blunder'

      // "Awesome": checkmate, or the only move that keeps the game
      if (quality === 'best') {
        if (p.mate) quality = 'very_good'
        else if (second) {
          const gap = winFor(best!.score, mover) - winFor(second.score, mover)
          const recapture = !!prevPly?.captured && prevPly.to === p.to
          // grabbing material that is simply there for the taking is not "awesome"
          let obvious = false
          if (p.captured) {
            const cv = PIECE_VALUE[p.captured]
            const defended = new Chess(p.fenBefore).attackers(p.to as Square, p.color === 'w' ? 'b' : 'w').length > 0
            obvious = cv > PIECE_VALUE[p.piece] || (!defended && cv >= 3)
          }
          if (gap >= 15 && winAfter >= 25 && !recapture && !obvious) quality = 'very_good'
        }
      }
      // "Sigma": a sound sacrifice
      if ((quality === 'best' || quality === 'very_good' || (quality === 'excellent' && loss <= 1.5)) && winAfter >= 45 && winBefore <= 96) {
        if (isSacrifice(p.fenBefore, p.uci)) {
          quality = 'brilliant'
          sacrifice = true
        }
      }
      // "Miss": the opponent just erred and this move gives the chance back
      if ((quality === 'mistake' || quality === 'blunder' || quality === 'inaccuracy') && prev && (prev.quality === 'mistake' || prev.quality === 'blunder') && loss >= 8) {
        const beforeErr = winFor(scores[i - 2], mover)
        if (winAfter >= beforeErr - 8) quality = 'miss'
      }
    }

    out.push({
      index: i,
      quality,
      accuracy: moveAccuracy(winBefore, winAfter),
      winBefore,
      winAfter,
      loss,
      evalBefore: sBefore,
      evalAfter: sAfter,
      bestUci: best?.pv[0],
      bestSan: best?.pv[0] ? pvToSan(p.fenBefore, [best.pv[0]], 1)[0] : undefined,
      bestPv: best?.pv,
      replyPv: evals[i]?.lines[0]?.pv,
      secondScore: second?.score,
      opening: isBook ? openingAt(book, p.fenAfter) : undefined,
      sacrifice,
      cpl: Math.min(1000, cpl),
    })
  }

  const acc = gameAccuracy(wins, sideToMove(fens[0]))
  const phases = findPhases(fens)
  const tactics = findTactics(plies, out)
  const side = (c: Color): SideSummary => {
    const mine = out.filter((a) => plies[a.index - 1].color === c)
    const phaseOf = (idx: number) =>
      phases.endgame != null && idx >= phases.endgame
        ? 'endgame'
        : phases.middlegame != null && idx >= phases.middlegame
          ? 'middlegame'
          : 'opening'
    const avg = (xs: PlyAnalysis[]) => (xs.length ? xs.reduce((s, a) => s + a.cpl, 0) / xs.length : NaN)
    const counts: Partial<Record<Quality, number>> = {}
    for (const a of mine) counts[a.quality] = (counts[a.quality] ?? 0) + 1
    const accuracy = acc[c]
    return {
      accuracy,
      elo: estimateElo(accuracy),
      acpl: {
        opening: avg(mine.filter((a) => phaseOf(a.index) === 'opening')),
        middlegame: avg(mine.filter((a) => phaseOf(a.index) === 'middlegame')),
        endgame: avg(mine.filter((a) => phaseOf(a.index) === 'endgame')),
        all: avg(mine),
      },
      counts,
    }
  }

  return {
    version: ANALYSIS_VERSION,
    depth,
    createdAt: Date.now(),
    evals,
    plies: out,
    white: side('w'),
    black: side('b'),
    opening: opening ? { ...opening, lastBookPly } : undefined,
    phases,
    tactics,
  }
}

function backrankSparse(fen: string): boolean {
  const rows = fen.split(' ')[0].split('/')
  const count = (row: string, upper: boolean) =>
    [...row].filter((ch) => /[a-z]/i.test(ch) && ch !== 'p' && ch !== 'P' && (upper ? ch === ch.toUpperCase() : ch === ch.toLowerCase())).length
  return count(rows[7], true) < 4 || count(rows[0], false) < 4
}

export function findPhases(fens: string[]): { middlegame: number | null; endgame: number | null } {
  let middlegame: number | null = null
  let endgame: number | null = null
  for (let i = 1; i < fens.length; i++) {
    const mm = majorsAndMinors(fens[i])
    if (middlegame == null && (mm <= 10 || backrankSparse(fens[i]) || i >= 40)) middlegame = i
    if (endgame == null && mm <= 6) {
      endgame = i
      if (middlegame == null) middlegame = i
    }
  }
  return { middlegame, endgame }
}

function findTactics(plies: Ply[], an: PlyAnalysis[]): TacticMoment[] {
  const out: TacticMoment[] = []
  for (const a of an) {
    const p = plies[a.index - 1]
    const prev = an[a.index - 2]
    if (!prev || prev.loss < 10 || a.winBefore < 60 || !a.bestUci) continue
    if (a.quality === 'theoretical' || a.quality === 'forced') continue
    let kind = 'tactic'
    const bestScore = a.evalBefore
    const moverMates = bestScore.mate != null && (p.color === 'w' ? bestScore.mate > 0 : bestScore.mate < 0)
    const after = applyUci(p.fenBefore, a.bestUci)
    if (moverMates) kind = 'mate'
    else if (after && forkTargets(after.fen, a.bestUci.slice(2, 4)).length >= 2) kind = 'fork'
    else if (after?.captured && PIECE_VALUE[after.captured] >= 3) kind = 'hanging piece'
    out.push({ ply: a.index, color: p.color, kind, status: a.loss <= 5 ? 'found' : 'missed' })
  }
  return out
}
