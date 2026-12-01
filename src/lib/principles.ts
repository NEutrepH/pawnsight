import { Chess } from 'chess.js'
import type { Color, GameAnalysis, Ply } from './types'
import { fileStatus, hasQueens, material, pawnFlaws, undevelopedMinors, FILES } from './chess'
import { winPercent } from './accuracy'

export type PrincipleId = 'develop' | 'center' | 'castle' | 'active' | 'king' | 'trade' | 'file' | 'pawns'

export interface PrincipleResult {
  id: PrincipleId
  name: string
  group: 'Opening' | 'Middlegame'
  /** signed win-chance points: + kept, - broken */
  value: number
  /** 0..3 severity pips for broken habits */
  pips: number
  /** plies (1-based) where the habit was broken */
  broken: number[]
  applicable: boolean
}

export interface PrinciplesReport {
  winChance: number
  lost: number
  items: PrincipleResult[]
}

export const PRINCIPLE_INFO: Record<PrincipleId, { name: string; group: 'Opening' | 'Middlegame'; tip: string }> = {
  develop: { name: 'Develop pieces', group: 'Opening', tip: 'Get knights and bishops out before moving pieces twice or bringing the queen out early.' },
  center: { name: 'Control the center', group: 'Opening', tip: 'Pawns and pieces on d4, e4, d5, e5 give your pieces room.' },
  castle: { name: 'Castle early', group: 'Opening', tip: 'Castle within the first ten moves or so while the queens are on.' },
  active: { name: 'Active pieces', group: 'Middlegame', tip: 'Point your pieces at the action instead of retreating them to passive squares.' },
  king: { name: 'Guard your king', group: 'Middlegame', tip: 'Keep the pawns in front of your king and watch for mating threats.' },
  trade: { name: 'Trade wisely', group: 'Middlegame', tip: 'Trade pieces when ahead, avoid trades when behind.' },
  file: { name: 'Rooks on open files', group: 'Middlegame', tip: 'Rooks belong on open or half-open files.' },
  pawns: { name: 'Keep pawns together', group: 'Middlegame', tip: 'Avoid doubled and isolated pawns unless you get something for them.' },
}

type Verdict = 'good' | 'bad' | null

function mobility(fen: string, color: Color): number {
  const parts = fen.split(' ')
  parts[1] = color
  parts[3] = '-'
  try {
    return new Chess(parts.join(' ')).moves().length
  } catch {
    return 0
  }
}

export function computePrinciples(plies: Ply[], an: GameAnalysis, you: Color): PrinciplesReport {
  const mine = plies.filter((p) => p.color === you)
  const verdicts: Record<PrincipleId, { ply: number; v: Verdict; loss: number }[]> = {
    develop: [],
    center: [],
    castle: [],
    active: [],
    king: [],
    trade: [],
    file: [],
    pawns: [],
  }
  const mg = an.phases.middlegame ?? Infinity
  let castled = false
  let castleFlagged = false
  let kingWing: 'k' | 'q' | null = null

  for (const p of mine) {
    const a = an.plies[p.index - 1]
    if (!a) continue
    const loss = a.loss
    const moveNo = Math.ceil(p.index / 2)
    const opening = p.index < mg
    const add = (id: PrincipleId, v: Verdict) => v && verdicts[id].push({ ply: p.index, v, loss })
    const undevBefore = undevelopedMinors(p.fenBefore, you)

    // 1. development
    if (opening && moveNo <= 12) {
      const back = you === 'w' ? '1' : '8'
      if ((p.piece === 'n' || p.piece === 'b') && p.from[1] === back) add('develop', 'good')
      else if (p.piece === 'q' && undevBefore >= 2 && !p.captured && moveNo <= 10) add('develop', 'bad')
      else if ((p.piece === 'n' || p.piece === 'b') && undevBefore >= 2 && !p.captured && !p.check && p.from[1] !== back && loss >= 2)
        add('develop', 'bad')
      else if (p.piece === 'p' && 'abgh'.includes(p.from[0]) && undevBefore >= 3 && !p.captured) {
        const fianchetto = (p.to === 'g3' || p.to === 'b3' || p.to === 'g6' || p.to === 'b6')
        if (!fianchetto) add('develop', 'bad')
      }
    }

    // 2. center
    if (moveNo <= 15) {
      if (p.piece === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5', 'f4', 'f5'].includes(p.to) && loss < 5) add('center', 'good')
      else if (p.piece !== 'p' && p.piece !== 'k' && ['d4', 'e4', 'd5', 'e5'].includes(p.to) && loss < 5) add('center', 'good')
      else if (p.piece === 'p' && 'ah'.includes(p.from[0]) && moveNo <= 6 && loss >= 3) add('center', 'bad')
    }

    // 3. castling
    if (p.castle) {
      castled = true
      kingWing = p.castle
      add('castle', moveNo <= 12 ? 'good' : null)
    } else if (!castled && !castleFlagged) {
      const rights = p.fenBefore.split(' ')[2]
      const hasRights = you === 'w' ? /[KQ]/.test(rights) : /[kq]/.test(rights)
      if (p.piece === 'k' && hasRights && hasQueens(p.fenBefore) && !new Chess(p.fenBefore).inCheck()) {
        add('castle', 'bad')
        castleFlagged = true
      } else if (moveNo === 13 && hasRights && hasQueens(p.fenBefore)) {
        add('castle', 'bad')
        castleFlagged = true
      }
    }

    // 4. active pieces (middlegame)
    if (!opening && p.piece !== 'p' && p.piece !== 'k') {
      const back = you === 'w' ? '1' : '8'
      const passive = p.to[1] === back || (p.piece === 'n' && 'ah'.includes(p.to[0]))
      if (passive && !p.captured && loss >= 5) add('active', 'bad')
      else if (loss <= 2) {
        const gain = mobility(p.fenAfter, you) - mobility(p.fenBefore, you)
        if (gain >= 4) add('active', 'good')
      }
    }

    // 5. king safety
    const oppMate = a.evalAfter.mate != null && (you === 'w' ? a.evalAfter.mate < 0 : a.evalAfter.mate > 0)
    if (oppMate && !(a.evalBefore.mate != null && (you === 'w' ? a.evalBefore.mate < 0 : a.evalBefore.mate > 0))) add('king', 'bad')
    else if (kingWing && p.piece === 'p') {
      const shield = kingWing === 'k' ? 'fgh' : 'abc'
      if (shield.includes(p.from[0]) && loss >= 3) add('king', 'bad')
    }

    // 6. trades
    if (p.captured && p.piece !== 'p' && p.captured !== 'p') {
      const m = material(p.fenBefore)
      const diff = you === 'w' ? m.w - m.b : m.b - m.w
      const even = Math.abs(({ n: 3, b: 3, r: 5, q: 9 } as Record<string, number>)[p.piece] - ({ n: 3, b: 3, r: 5, q: 9 } as Record<string, number>)[p.captured]) <= 1
      if (even && diff >= 2) add('trade', 'good')
      else if (even && diff <= -2 && loss >= 2) add('trade', 'bad')
      else if (even && loss <= 2) add('trade', 'good')
    }

    // 7. rooks on open files
    if (p.piece === 'r' && !opening && !p.captured) {
      const f = FILES.indexOf(p.to[0])
      const st = fileStatus(p.fenAfter, f, you)
      if (st !== 'closed' && p.from[0] !== p.to[0]) add('file', 'good')
      else if (st === 'closed' && loss >= 3) add('file', 'bad')
    }

    // 8. pawn structure
    const fb = pawnFlaws(p.fenBefore, you)
    const fa = pawnFlaws(p.fenAfter, you)
    const worse = fa.isolated + fa.doubled - (fb.isolated + fb.doubled)
    if (worse > 0 && loss >= 3) add('pawns', 'bad')
    else if (worse < 0) add('pawns', 'good')
  }

  // the opponent's moves can wreck your structure too, only count your own moves
  const items: PrincipleResult[] = (Object.keys(verdicts) as PrincipleId[]).map((id) => {
    const vs = verdicts[id]
    const bad = vs.filter((x) => x.v === 'bad')
    const good = vs.filter((x) => x.v === 'good')
    const info = PRINCIPLE_INFO[id]
    if (bad.length) {
      const cost = Math.min(9, bad.reduce((s, x) => s + Math.min(4, Math.max(1, x.loss * 0.12)), 0))
      return {
        id,
        name: info.name,
        group: info.group,
        value: -Math.max(1, Math.round(cost)),
        pips: Math.min(3, bad.length),
        broken: bad.map((x) => x.ply),
        applicable: true,
      }
    }
    return {
      id,
      name: info.name,
      group: info.group,
      value: Math.min(9, good.length),
      pips: 0,
      broken: [],
      applicable: good.length > 0,
    }
  })

  // average win chance across the game, from your side
  const fens = [plies[0]?.fenBefore, ...plies.map((p) => p.fenAfter)]
  const scores = an.plies.map((a) => a.evalAfter)
  const wins = scores.map((s) => (you === 'w' ? winPercent(s) : 100 - winPercent(s)))
  const winChance = fens.length > 1 && wins.length ? Math.round(wins.reduce((s, w) => s + w, 0) / wins.length) : 50
  const lost = items.reduce((s, it) => s + (it.value < 0 ? -it.value : 0), 0)
  return { winChance, lost, items }
}
