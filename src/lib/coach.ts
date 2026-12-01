import type { Color, GameAnalysis, GameRecord, Ply, PlyAnalysis, Quality } from './types'
import { applyUci, forkTargets, hangingPieces, moveNumberLabel, PIECE_NAME, PIECE_VALUE, pvToSan } from './chess'
import { shortOpeningName } from './openings'

export type Seg =
  | string
  | { kind: 'move'; san: string; fen?: string; uci?: string; quality?: Quality }
  | { kind: 'strong'; text: string }
  | { kind: 'link'; text: string; href: string }

const NOUN_LABELS = new Set(['miss', 'blunder', 'mistake', 'inaccuracy', 'book', 'clown', 'tomato', 'lemonade', 'mustard', 'missed win', 'genius'])

export function verdict(label: string): string {
  const l = label.trim().toLowerCase()
  if (NOUN_LABELS.has(l)) return `is ${/^[aeiou]/.test(l) ? 'an' : 'a'} ${l}`
  return `is ${l}`
}

const CENTER = new Set(['d4', 'e4', 'd5', 'e5'])

function whose(you: boolean) {
  return you ? 'your' : 'their'
}

function mateIn(score: { mate?: number }, color: Color): number | null {
  if (score.mate == null) return null
  const good = color === 'w' ? score.mate > 0 : score.mate < 0
  return good ? Math.abs(score.mate) : null
}

/** Positive description of a decent move. */
function describeGood(p: Ply, a: PlyAnalysis, prev: Ply | undefined, you: boolean): string {
  const piece = PIECE_NAME[p.piece]
  if (p.mate) return 'Mate on the board.'
  if (p.castle) return you ? 'Castling tucks your king away and connects your rooks.' : 'They castle and get their king to safety.'
  if (p.promotion) return `The pawn promotes to a ${PIECE_NAME[p.promotion]}.`
  if (p.captured) {
    if (prev?.captured && prev.to === p.to) return 'Taking back keeps the material balance.'
    const gain = PIECE_VALUE[p.captured] - PIECE_VALUE[p.piece]
    const defended = !hangingPieces(p.fenAfter, p.color).some((h) => h.square === p.to)
    if (gain > 0 || defended) return you ? `You grab the ${PIECE_NAME[p.captured]} with your ${piece}.` : `Their ${piece} takes the ${PIECE_NAME[p.captured]}.`
    return `Trading the ${piece} for the ${PIECE_NAME[p.captured]}.`
  }
  const forks = forkTargets(p.fenAfter, p.to)
  if (forks.length >= 2 && p.piece !== 'p') return `The ${piece} on ${p.to} hits two targets at once.`
  if (p.check) return you ? 'A check that keeps the pressure on.' : 'A check that keeps you busy.'
  const backRank = p.color === 'w' ? '1' : '8'
  if ((p.piece === 'n' || p.piece === 'b') && p.from[1] === backRank && p.index <= 24)
    return you ? `You bring your ${piece} into play.` : `Their ${piece} comes into play.`
  if (p.piece === 'p' && CENTER.has(p.to)) return you ? 'Your pawn claims space in the center.' : 'Their pawn grabs space in the center.'
  if (a.quality === 'best') return 'The strongest move in the position.'
  if (a.quality === 'excellent') return 'A precise move, almost as good as the best.'
  return 'A safe, steady move.'
}

/** What goes wrong after a bad move, from the engine's best reply. */
function describeBad(p: Ply, a: PlyAnalysis, you: boolean): string {
  const opp: Color = p.color === 'w' ? 'b' : 'w'
  const mate = mateIn(a.evalAfter, opp)
  if (mate) return mate === 1 ? 'It allows mate in one.' : `It walks into a mate in ${mate}.`
  const reply = a.replyPv?.[0]
  if (reply) {
    const r = applyUci(p.fenAfter, reply)
    if (r?.captured && PIECE_VALUE[r.captured] >= 3) {
      const replySan = r.san
      return `It leaves ${whose(you)} ${PIECE_NAME[r.captured]} on ${reply.slice(2, 4)} hanging: ${replySan} wins it.`
    }
    if (r && forkTargets(r.fen, reply.slice(2, 4)).length >= 2) return `${r.san} forks ${whose(you)} pieces.`
  }
  const hanging = hangingPieces(p.fenAfter, p.color).filter((h) => h.value >= 3)
  if (hanging.length) return `${you ? 'Your' : 'Their'} ${PIECE_NAME[hanging[0].type]} on ${hanging[0].square} is left loose.`
  if (a.quality === 'inaccuracy') return 'Not the most precise.'
  if (a.quality === 'mistake') return 'This lets the advantage slip.'
  return 'This throws away the position.'
}

export interface MoveComment {
  verdict: string
  segs: Seg[]
}

export function moveComment(
  plies: Ply[],
  an: GameAnalysis,
  index: number,
  label: string,
  youColor: Color,
): MoveComment {
  const p = plies[index - 1]
  const a = an.plies[index - 1]
  const prev = plies[index - 2]
  const you = p.color === youColor
  const segs: Seg[] = []
  const bestSeg = (): Seg | null =>
    a.bestSan ? { kind: 'move', san: a.bestSan, fen: p.fenBefore, uci: a.bestUci, quality: 'best' } : null

  switch (a.quality) {
    case 'theoretical': {
      const name = a.opening?.name
      if (name) segs.push(`This is the ${name}.`)
      else segs.push('Still in opening theory.')
      if (index <= 2) segs.push(index === 1 ? ' A classic first move.' : ' A classic reply.')
      break
    }
    case 'forced':
      segs.push('The only legal move.')
      break
    case 'brilliant':
      segs.push(
        you
          ? `You give up your ${PIECE_NAME[p.piece]} and it works. `
          : `They offer their ${PIECE_NAME[p.piece]} and it holds up. `,
      )
      segs.push('The engine still likes the position after the sacrifice.')
      break
    case 'very_good': {
      if (p.mate) {
        segs.push('Mate on the board.')
        break
      }
      const keep = a.winAfter >= 70 ? 'the advantage' : a.winAfter >= 35 ? 'the balance' : 'the game alive'
      segs.push(`The only move that keeps ${keep}. `)
      segs.push(describeGood(p, a, prev, you))
      break
    }
    case 'best':
    case 'excellent':
      segs.push(describeGood(p, a, prev, you))
      break
    case 'good': {
      segs.push(describeGood(p, a, prev, you) === 'A safe, steady move.' ? 'A safe, steady move. ' : describeGood(p, a, prev, you) + ' ')
      const b = bestSeg()
      if (b) segs.push(b, ' was the idea.')
      break
    }
    case 'inaccuracy':
    case 'mistake':
    case 'blunder': {
      segs.push(describeBad(p, a, you) + ' ')
      const b = bestSeg()
      if (b) segs.push(b, a.quality === 'blunder' ? ' was needed.' : a.quality === 'mistake' ? ' was the move.' : ' was better.')
      break
    }
    case 'miss': {
      const b = bestSeg()
      const mate = mateIn(a.evalBefore, p.color)
      const best = a.bestUci ? applyUci(p.fenBefore, a.bestUci) : null
      if (b && mate) segs.push(b, ` would have forced mate in ${mate}.`)
      else if (b && best?.captured && PIECE_VALUE[best.captured] >= 3) segs.push(b, ` would have won the ${PIECE_NAME[best.captured]}.`)
      else if (b) segs.push(b, you ? ' was the way to punish their mistake.' : ' was the way to punish your mistake.')
      else segs.push('A chance to punish the last move slipped by.')
      break
    }
  }
  return { verdict: verdict(label), segs }
}

/** The engine's best continuation from a position, as SAN tokens with move numbers. */
export function lineToText(fen: string, pv: string[], max = 10): { label: string; san: string; uci: string; fenBefore: string }[] {
  const sans = pvToSan(fen, pv, max)
  const out: { label: string; san: string; uci: string; fenBefore: string }[] = []
  let cur = fen
  const parts = fen.split(' ')
  let moveNo = Number(parts[5]) || 1
  let white = parts[1] === 'w'
  sans.forEach((san, i) => {
    const label = white ? `${moveNo}.` : i === 0 ? `${moveNo}...` : ''
    out.push({ label, san, uci: pv[i], fenBefore: cur })
    const next = applyUci(cur, pv[i])
    if (next) cur = next.fen
    if (!white) moveNo++
    white = !white
  })
  return out
}

/** Report-tab summary balloon. */
export function gameSummary(game: GameRecord, plies: Ply[], an: GameAnalysis, youColor: Color, labelOf: (q: Quality) => string): Seg[] {
  const me = youColor === 'w' ? an.white : an.black
  const segs: Seg[] = []
  const op = me.acpl.opening
  if (Number.isFinite(op)) {
    if (op <= 15) segs.push('Nice, your opening looks sharp. ')
    else if (op <= 45) segs.push('Your opening was decent. ')
    else segs.push('The opening was a bit shaky. ')
  }
  // first move out of book, by you
  const firstOut = plies.find((p, i) => p.color === youColor && an.plies[i].quality !== 'theoretical')
  if (an.opening && firstOut && firstOut.index > 1) {
    const short = shortOpeningName(an.opening.name)
    segs.push('You left your ')
    segs.push({ kind: 'link', text: short, href: `https://lichess.org/opening/${encodeURIComponent(an.opening.name.replace(/[:,]/g, '').replace(/\s+/g, '_'))}` })
    segs.push(` prep at move ${Math.ceil(firstOut.index / 2)} with `)
    segs.push({ kind: 'move', san: firstOut.san, fen: firstOut.fenBefore, uci: firstOut.uci })
    segs.push('. ')
  }
  // biggest swing of your game
  const worst = an.plies
    .filter((a) => plies[a.index - 1].color === youColor)
    .sort((a, b) => b.loss - a.loss)[0]
  if (worst && worst.loss >= 10) {
    const p = plies[worst.index - 1]
    segs.push(`The key moment was ${moveNumberLabel(p.index)} `)
    segs.push({ kind: 'move', san: p.san, fen: p.fenBefore, uci: p.uci, quality: worst.quality })
    segs.push(` (${labelOf(worst.quality)}). `)
  } else if (me.accuracy >= 85) {
    segs.push('Clean game, hardly a slip from start to finish. ')
  }
  const res = game.result
  const won = (res === '1-0' && youColor === 'w') || (res === '0-1' && youColor === 'b')
  const lost = (res === '0-1' && youColor === 'w') || (res === '1-0' && youColor === 'b')
  const last = plies[plies.length - 1]
  if (won && last?.mate) segs.push('And you finished it with mate.')
  else if (won) segs.push('You brought the win home.')
  else if (lost) segs.push('Review the swings to see where it got away.')
  else if (res === '1/2-1/2') segs.push('A hard-fought draw.')
  return segs
}

/** Insights-tab summary: which phase held up and which slipped. */
export function phaseSummary(an: GameAnalysis, youColor: Color): string {
  const me = youColor === 'w' ? an.white : an.black
  const entries = (['opening', 'middlegame', 'endgame'] as const)
    .map((k) => [k, me.acpl[k]] as const)
    .filter(([, v]) => Number.isFinite(v))
  if (!entries.length) return 'Not enough moves to judge this one.'
  const best = [...entries].sort((a, b) => a[1] - b[1])[0]
  const worst = [...entries].sort((a, b) => b[1] - a[1])[0]
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
  if (worst[1] < 30) return 'Steady from start to finish. No phase really cost you.'
  if (best[0] === worst[0]) return `The ${worst[0]} decided this one.`
  return `${cap(best[0] === 'opening' ? 'Your opening' : `your ${best[0]}`)} held up well. The ${worst[0]} is where this one slipped.`
}
