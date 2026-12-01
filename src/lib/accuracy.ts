import type { Color, Score } from './types'

const CP_CEILING = 1000

/** Centipawns from White's POV, mates mapped to the ceiling (lichess convention). */
export function cpOf(s: Score | undefined): number {
  if (!s) return 0
  if (s.result) return s.result === '1-0' ? CP_CEILING : s.result === '0-1' ? -CP_CEILING : 0
  if (s.mate != null) return s.mate > 0 ? CP_CEILING : -CP_CEILING
  return Math.max(-CP_CEILING, Math.min(CP_CEILING, s.cp ?? 0))
}

/** White win percentage (0..100) from an engine score. */
export function winPercent(s: Score | undefined): number {
  if (!s) return 50
  if (s.result) return s.result === '1-0' ? 100 : s.result === '0-1' ? 0 : 50
  const cp = cpOf(s)
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
}

/** Win percentage from the point of view of `color`. */
export function winFor(s: Score | undefined, color: Color): number {
  const w = winPercent(s)
  return color === 'w' ? w : 100 - w
}

/** Move accuracy from the mover's win% before and after the move. */
export function moveAccuracy(before: number, after: number): number {
  if (after >= before) return 100
  const diff = before - after
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * diff) - 3.166924740191411 + 1
  return Math.max(0, Math.min(100, raw))
}

function stdDev(xs: number[]): number {
  if (xs.length < 2) return 0
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length
  const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length
  return Math.sqrt(v)
}

/**
 * Game accuracy per color, following the volatility-weighted + harmonic mean
 * approach popularised by lichess.
 * @param wins White win% for positions 0..n (0 = before the first move)
 * @param startColor color who played the first move
 */
export function gameAccuracy(wins: number[], startColor: Color = 'w'): { w: number; b: number } {
  const n = wins.length - 1
  if (n < 1) return { w: 100, b: 100 }
  const windowSize = Math.max(2, Math.min(8, Math.floor(n / 10)))
  const windows: number[][] = []
  for (let i = 0; i < Math.min(windowSize, wins.length) - 2; i++) windows.push(wins.slice(0, windowSize))
  for (let i = 0; i + windowSize <= wins.length; i++) windows.push(wins.slice(i, i + windowSize))
  const weights = windows.map((w) => Math.max(0.5, Math.min(12, stdDev(w))))

  const per: Record<Color, { acc: number; w: number }[]> = { w: [], b: [] }
  for (let i = 0; i < n; i++) {
    const color: Color = (i % 2 === 0) === (startColor === 'w') ? 'w' : 'b'
    const prev = wins[i]
    const next = wins[i + 1]
    const acc = color === 'w' ? moveAccuracy(prev, next) : moveAccuracy(100 - prev, 100 - next)
    per[color].push({ acc, w: weights[i] ?? weights[weights.length - 1] ?? 1 })
  }
  // Volatility-weighted and plain means are blended, then averaged with a harmonic mean
  // (floored at 10 so a single blunder does not flatten the whole game).
  const side = (xs: { acc: number; w: number }[]) => {
    if (!xs.length) return 100
    const weighted = xs.reduce((a, x) => a + x.acc * x.w, 0) / xs.reduce((a, x) => a + x.w, 0)
    const plain = xs.reduce((a, x) => a + x.acc, 0) / xs.length
    const harmonic = xs.length / xs.reduce((a, x) => a + 1 / Math.max(10, x.acc), 0)
    return ((weighted + plain) / 2 + harmonic) / 2
  }
  return { w: side(per.w), b: side(per.b) }
}

/** Rough game-performance rating from accuracy (rounded to 50). */
export function estimateElo(accuracy: number): number {
  const elo = 29 * Math.exp(0.0481 * accuracy)
  return Math.max(100, Math.min(3200, Math.round(elo / 50) * 50))
}

/** Display string for an evaluation, White's POV. */
export function formatEval(s: Score | undefined, digits = 1): string {
  if (!s) return '0.0'
  if (s.result) return s.result === '1/2-1/2' ? '½-½' : s.result
  if (s.mate != null) {
    if (s.mate === 0) return '#'
    return (s.mate > 0 ? 'M' : '-M') + Math.abs(s.mate)
  }
  const v = (s.cp ?? 0) / 100
  const txt = Math.abs(v).toFixed(digits)
  if (Number(txt) === 0) return (0).toFixed(digits)
  return (v > 0 ? '+' : '-') + txt
}

/** "+2.6" / "-M3" from White POV, but signless for the eval bar */
export function barLabel(s: Score | undefined): string {
  if (!s) return '0.0'
  if (s.result) return s.result === '1/2-1/2' ? '½' : s.result
  if (s.mate != null) return 'M' + Math.abs(s.mate)
  const v = Math.abs((s.cp ?? 0) / 100)
  return v >= 10 ? v.toFixed(0) : v.toFixed(1)
}
