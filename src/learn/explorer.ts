/** Master games statistics from the lichess opening explorer (open API, no account needed). */

export interface ExplorerMove {
  uci: string
  san: string
  white: number
  draws: number
  black: number
  averageRating?: number
  opening?: { eco: string; name: string } | null
}

export interface ExplorerData {
  white: number
  draws: number
  black: number
  moves: ExplorerMove[]
  opening?: { eco: string; name: string } | null
}

const cache = new Map<string, Promise<ExplorerData>>()

export function mastersStats(fen: string): Promise<ExplorerData> {
  const key = fen.split(' ').slice(0, 4).join(' ')
  let p = cache.get(key)
  if (!p) {
    p = fetch(`https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}&moves=12&topGames=0`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<ExplorerData>
      })
      .catch((e) => {
        cache.delete(key)
        throw e
      })
    cache.set(key, p)
  }
  return p
}

export const total = (x: { white: number; draws: number; black: number }) => x.white + x.draws + x.black

export function pct(n: number, t: number): number {
  return t ? Math.round((n * 100) / t) : 0
}

/** score of a side in percent: wins + half the draws */
export function scoreFor(x: { white: number; draws: number; black: number }, side: 'w' | 'b'): number {
  const t = total(x)
  if (!t) return 0
  return (((side === 'w' ? x.white : x.black) + x.draws / 2) * 100) / t
}

export function games(n: number): string {
  return n.toLocaleString('fr-FR')
}
