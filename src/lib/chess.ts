import { Chess, type Square, type PieceSymbol } from 'chess.js'
import type { Color, GameRecord, Ply } from './types'

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const PIECE_NAME: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}

export const FILES = 'abcdefgh'

export function sideToMove(fen: string): Color {
  return fen.split(' ')[1] === 'b' ? 'b' : 'w'
}

export function epd(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

export function other(c: Color): Color {
  return c === 'w' ? 'b' : 'w'
}

export function moveNumberLabel(index: number): string {
  // index: 1-based ply index
  const n = Math.ceil(index / 2)
  return index % 2 === 1 ? `${n}.` : `${n}...`
}

/** Parse "[%clk 0:09:58.5]" annotations, in order of appearance. */
function parseClocks(pgn: string): number[] {
  const out: number[] = []
  const re = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(pgn))) out.push(+m[1] * 3600 + +m[2] * 60 + parseFloat(m[3]))
  return out
}

export function parseTimeControl(tc?: string): { base: number; inc: number } | null {
  if (!tc || tc === '-' || tc === '?') return null
  const main = tc.split(':')[0]
  if (main.includes('/')) return null
  const [b, i] = main.split('+')
  const base = Number(b)
  if (!Number.isFinite(base)) return null
  return { base, inc: Number(i) || 0 }
}

export function timeControlLabel(tc?: string): string {
  const t = parseTimeControl(tc)
  if (!t) return ''
  const min = t.base / 60
  const base = min >= 1 ? `${Math.round(min * 10) / 10} min` : `${t.base}s`
  return t.inc ? `${base} + ${t.inc}` : base
}

export function speedLabel(tc?: string): string {
  const t = parseTimeControl(tc)
  if (!t) return 'Classical'
  const est = t.base + 40 * t.inc
  if (est < 180) return 'Bullet'
  if (est < 480) return 'Blitz'
  if (est < 1500) return 'Rapid'
  return 'Classical'
}

export interface ParsedGame {
  headers: Record<string, string>
  startFen: string
  plies: Ply[]
}

export function parsePgn(pgn: string): ParsedGame {
  const chess = new Chess()
  chess.loadPgn(pgn, { strict: false })
  const headers = chess.getHeaders()
  const startFen = headers.FEN || START_FEN
  const moves = chess.history({ verbose: true })
  const clocks = parseClocks(pgn)
  const tc = parseTimeControl(headers.TimeControl)
  const plies: Ply[] = moves.map((m, i) => {
    const after = new Chess(m.after)
    const ply: Ply = {
      index: i + 1,
      san: m.san,
      uci: m.from + m.to + (m.promotion ?? ''),
      color: m.color as Color,
      from: m.from,
      to: m.to,
      piece: m.piece,
      captured: m.captured,
      promotion: m.promotion,
      fenBefore: m.before,
      fenAfter: m.after,
      check: after.inCheck(),
      mate: after.isCheckmate(),
      castle: m.isKingsideCastle() ? 'k' : m.isQueensideCastle() ? 'q' : undefined,
    }
    if (clocks.length >= moves.length) ply.clock = clocks[i]
    return ply
  })
  // time spent per move from clocks
  if (clocks.length >= moves.length && tc) {
    const last: Record<Color, number> = { w: tc.base, b: tc.base }
    for (const p of plies) {
      if (p.clock == null) continue
      p.time = Math.max(0, Math.round((last[p.color] - p.clock + tc.inc) * 10) / 10)
      last[p.color] = p.clock
    }
  }
  return { headers, startFen, plies }
}

export function gameFromPgn(pgn: string, extra: Partial<GameRecord> = {}): GameRecord {
  const { headers } = parsePgn(pgn)
  const result = (['1-0', '0-1', '1/2-1/2'].includes(headers.Result) ? headers.Result : '*') as GameRecord['result']
  const id = extra.id ?? 'pgn-' + hashString(pgn)
  const dateStr = (headers.UTCDate || headers.Date || '').replace(/\./g, '-')
  const timeStr = headers.EndTime || headers.UTCTime || '00:00:00'
  const t = Date.parse(`${dateStr}T${timeStr.split(' ')[0]}Z`)
  return {
    id,
    source: 'pgn',
    white: { name: headers.White || 'White', elo: num(headers.WhiteElo) },
    black: { name: headers.Black || 'Black', elo: num(headers.BlackElo) },
    result,
    termination: headers.Termination,
    timeControl: headers.TimeControl,
    endTime: Number.isFinite(t) ? t : undefined,
    pgn,
    importedAt: Date.now(),
    ...extra,
  }
}

function num(s?: string): number | undefined {
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

/** cyrb53 string hash -> base36 */
export function hashString(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** Convert a UCI line to SAN moves (stops at the first illegal move). */
export function pvToSan(fen: string, pv: string[], max = 99): string[] {
  const chess = new Chess(fen)
  const out: string[] = []
  for (const uci of pv.slice(0, max)) {
    try {
      const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      out.push(m.san)
    } catch {
      break
    }
  }
  return out
}

export function uciToSan(fen: string, uci: string): string | undefined {
  return pvToSan(fen, [uci], 1)[0]
}

export function applyUci(fen: string, uci: string): { fen: string; san: string; captured?: string; piece: string; check: boolean; mate: boolean } | null {
  const chess = new Chess(fen)
  try {
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    return { fen: chess.fen(), san: m.san, captured: m.captured, piece: m.piece, check: chess.inCheck(), mate: chess.isCheckmate() }
  } catch {
    return null
  }
}

export function legalMoveCount(fen: string): number {
  return new Chess(fen).moves().length
}

export function material(fen: string): { w: number; b: number } {
  const board = fen.split(' ')[0]
  const out = { w: 0, b: 0 }
  for (const ch of board) {
    const lower = ch.toLowerCase()
    if (!(lower in PIECE_VALUE)) continue
    if (ch === lower) out.b += PIECE_VALUE[lower]
    else out.w += PIECE_VALUE[lower]
  }
  return out
}

/** Count of non-pawn, non-king pieces for both sides. */
export function majorsAndMinors(fen: string): number {
  let n = 0
  for (const ch of fen.split(' ')[0]) if ('nbrqNBRQ'.includes(ch)) n++
  return n
}

export function hasQueens(fen: string): boolean {
  const b = fen.split(' ')[0]
  return b.includes('q') || b.includes('Q')
}

/** Minor pieces still on their starting squares for a side. */
export function undevelopedMinors(fen: string, color: Color): number {
  const chess = new Chess(fen)
  const squares = color === 'w' ? ['b1', 'g1', 'c1', 'f1'] : ['b8', 'g8', 'c8', 'f8']
  const kinds = ['n', 'n', 'b', 'b']
  let n = 0
  squares.forEach((sq, i) => {
    const p = chess.get(sq as Square)
    if (p && p.color === color && p.type === kinds[i]) n++
  })
  return n
}

/** Lowest-valued attacker of `color` on `square`, or null. */
export function cheapestAttacker(chess: Chess, square: Square, color: Color): number | null {
  const attackers = chess.attackers(square, color)
  if (!attackers.length) return null
  let min = Infinity
  for (const sq of attackers) {
    const p = chess.get(sq)
    if (p) min = Math.min(min, PIECE_VALUE[p.type] || 100)
  }
  return min === Infinity ? null : min
}

/** Pieces of `color` that are attacked and either undefended or attacked by something cheaper. */
export function hangingPieces(fen: string, color: Color): { square: Square; type: PieceSymbol; value: number }[] {
  const chess = new Chess(fen)
  const out: { square: Square; type: PieceSymbol; value: number }[] = []
  const opp = other(color)
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color || cell.type === 'k') continue
      const value = PIECE_VALUE[cell.type]
      const attacker = cheapestAttacker(chess, cell.square, opp)
      if (attacker == null) continue
      const defended = chess.attackers(cell.square, color).length > 0
      if (!defended || attacker < value) out.push({ square: cell.square, type: cell.type, value })
    }
  }
  return out.sort((a, b) => b.value - a.value)
}

/** Does the move put a piece en prise for no immediate material return? (sacrifice heuristic) */
export function isSacrifice(fenBefore: string, uci: string): boolean {
  const chess = new Chess(fenBefore)
  const mover = sideToMove(fenBefore)
  let m
  try {
    m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  } catch {
    return false
  }
  if (chess.isCheckmate()) return false
  const movedValue = PIECE_VALUE[m.promotion ?? m.piece]
  const capturedValue = m.captured ? PIECE_VALUE[m.captured] : 0
  if (movedValue >= 3) {
    // value of the cheapest enemy piece able to take on the destination square (king = 100)
    const attacker = cheapestAttacker(chess, m.to as Square, other(mover))
    if (attacker != null) {
      const defended = chess.attackers(m.to as Square, mover).length > 0
      let lost = 0
      if (!defended) lost = movedValue - capturedValue
      else if (attacker < movedValue) lost = movedValue - attacker - capturedValue
      if (lost >= 2) return true
    }
  }
  // any other piece left hanging by the move (e.g. ignoring a threat on purpose)
  const before = hangingPieces(fenBefore, mover)
    .filter((h) => h.square !== m.from)
    .map((h) => h.square)
  const after = hangingPieces(chess.fen(), mover).filter((h) => h.value >= 3 && h.square !== m.to && !before.includes(h.square))
  return after.some((h) => h.value - capturedValue >= 2)
}

/** Squares attacked by the moved piece that hold more valuable enemy pieces (fork detection). */
export function forkTargets(fenAfter: string, square: string): string[] {
  const chess = new Chess(fenAfter)
  const piece = chess.get(square as Square)
  if (!piece) return []
  const value = PIECE_VALUE[piece.type] || 0
  const opp = other(piece.color as Color)
  const targets: string[] = []
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== opp) continue
      const attackers = chess.attackers(cell.square, piece.color as Color)
      if (!attackers.includes(square as Square)) continue
      const defended = chess.attackers(cell.square, opp).length > 0
      if (cell.type === 'k' || PIECE_VALUE[cell.type] > value || !defended) targets.push(cell.square)
    }
  }
  return targets
}

/** Pawn-structure counts for a side: isolated and doubled pawns. */
export function pawnFlaws(fen: string, color: Color): { isolated: number; doubled: number; islands: number } {
  const board = fen.split(' ')[0].split('/')
  const files = new Array(8).fill(0)
  board.forEach((row) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch)
      else {
        if ((color === 'w' && ch === 'P') || (color === 'b' && ch === 'p')) files[f]++
        f++
      }
    }
  })
  let isolated = 0
  let doubled = 0
  let islands = 0
  for (let f = 0; f < 8; f++) {
    if (!files[f]) continue
    if (f === 0 || !files[f - 1]) islands++
    if (files[f] > 1) doubled += files[f] - 1
    const left = f > 0 ? files[f - 1] : 0
    const right = f < 7 ? files[f + 1] : 0
    if (!left && !right) isolated += files[f]
  }
  return { isolated, doubled, islands }
}

/** Files with no pawns at all / no own pawns. */
export function fileStatus(fen: string, file: number, color: Color): 'open' | 'semi' | 'closed' {
  const board = fen.split(' ')[0].split('/')
  let own = 0
  let opp = 0
  board.forEach((row) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch)
      else {
        if (f === file) {
          if (ch === 'P') color === 'w' ? own++ : opp++
          if (ch === 'p') color === 'b' ? own++ : opp++
        }
        f++
      }
    }
  })
  if (!own && !opp) return 'open'
  if (!own) return 'semi'
  return 'closed'
}

export function squareOf(index: number): string {
  return FILES[index % 8] + (8 - Math.floor(index / 8))
}

export function formatClock(sec?: number): string {
  if (sec == null || !Number.isFinite(sec)) return ''
  const s = Math.max(0, sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = Math.floor(s % 60)
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  if (s < 10) return `${m}:${String(r).padStart(2, '0')}.${Math.floor((s * 10) % 10)}`
  return `${m}:${String(r).padStart(2, '0')}`
}
