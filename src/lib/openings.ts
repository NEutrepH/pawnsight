import { epd } from './chess'
import { asset } from './base'
import type { Opening } from './types'

interface Book {
  names: Map<string, Opening>
  book: Set<string>
}

let loading: Promise<Book> | null = null

/** Opening book built from the lichess chess-openings dataset (CC0), loaded on demand. */
export function loadBook(): Promise<Book> {
  if (!loading) {
    loading = fetch(asset('data/openings.json'))
      .then((r) => r.json() as Promise<{ names: Record<string, [string, string]>; book: string[] }>)
      .then((data) => {
      const names = new Map<string, Opening>()
      for (const [k, [eco, name]] of Object.entries(data.names)) names.set(k, { eco, name })
      const book = new Set<string>(data.book)
      for (const k of names.keys()) book.add(k)
      return { names, book }
      })
      .catch(() => ({ names: new Map<string, Opening>(), book: new Set<string>() }))
  }
  return loading
}

export function isBookPosition(b: Book, fen: string): boolean {
  return b.book.has(epd(fen))
}

export function openingAt(b: Book, fen: string): Opening | undefined {
  return b.names.get(epd(fen))
}

/** "Queen's Pawn Game: Accelerated London System, Steinitz…" -> "Accelerated London System" */
export function shortOpeningName(name: string): string {
  const [family, rest] = name.split(':').map((s) => s.trim())
  if (!rest) return family
  const first = rest.split(',')[0].trim()
  if (/^(Main Line|Normal Variation|Exchange Variation|Accepted|Declined)$/i.test(first)) return family
  return first.replace(/ Variation$/, '')
}
