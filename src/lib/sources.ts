import type { GameRecord } from './types'

/* ---------------------------- chess.com ---------------------------- */

interface ChessComPlayer {
  username: string
  rating: number
  result: string
}
interface ChessComGame {
  url: string
  pgn?: string
  time_control: string
  end_time: number
  rated: boolean
  time_class: string
  rules: string
  white: ChessComPlayer
  black: ChessComPlayer
}

function chessComResult(g: ChessComGame): GameRecord['result'] {
  if (g.white.result === 'win') return '1-0'
  if (g.black.result === 'win') return '0-1'
  return '1/2-1/2'
}

const CC_TERMINATION: Record<string, string> = {
  checkmated: 'checkmate',
  resigned: 'resignation',
  timeout: 'time',
  abandoned: 'abandonment',
  stalemate: 'stalemate',
  agreed: 'agreement',
  repetition: 'repetition',
  insufficient: 'insufficient material',
  timevsinsufficient: 'timeout vs insufficient material',
  '50move': '50-move rule',
}

function chessComTermination(g: ChessComGame): string {
  const loser = g.white.result === 'win' ? g.black : g.black.result === 'win' ? g.white : g.white
  const winner = g.white.result === 'win' ? g.white : g.black.result === 'win' ? g.black : null
  const how = CC_TERMINATION[loser.result] ?? loser.result
  return winner ? `${winner.username} won by ${how}` : `Draw by ${how}`
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (res.status === 404) throw new Error('Player not found')
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json() as Promise<T>
}

export async function fetchChessComGames(username: string, months = 2): Promise<GameRecord[]> {
  const u = encodeURIComponent(username.trim().toLowerCase())
  const { archives } = await getJson<{ archives: string[] }>(`https://api.chess.com/pub/player/${u}/games/archives`)
  const recent = archives.slice(-months).reverse()
  const out: GameRecord[] = []
  for (const url of recent) {
    const { games } = await getJson<{ games: ChessComGame[] }>(url)
    for (const g of games.reverse()) {
      if (out.length >= 50) break
      if (g.rules !== 'chess' || !g.pgn) continue
      out.push({
        id: 'cc-' + g.url.split('/').pop(),
        source: 'chesscom',
        url: g.url,
        white: { name: g.white.username, elo: g.white.rating },
        black: { name: g.black.username, elo: g.black.rating },
        result: chessComResult(g),
        termination: chessComTermination(g),
        timeControl: g.time_control,
        endTime: g.end_time * 1000,
        pgn: g.pgn,
        importedAt: Date.now(),
      })
    }
    if (out.length >= 50) break
  }
  return out
}

/* ----------------------------- lichess ----------------------------- */

interface LichessGame {
  id: string
  rated: boolean
  variant: string
  speed: string
  createdAt: number
  lastMoveAt: number
  status: string
  winner?: 'white' | 'black'
  players: {
    white: { user?: { name: string }; rating?: number; aiLevel?: number }
    black: { user?: { name: string }; rating?: number; aiLevel?: number }
  }
  clock?: { initial: number; increment: number }
  pgn?: string
}

export async function fetchLichessGames(username: string, max = 40): Promise<GameRecord[]> {
  const u = encodeURIComponent(username.trim())
  const res = await fetch(`https://lichess.org/api/games/user/${u}?max=${max}&clocks=true&opening=true&pgnInJson=true`, {
    headers: { Accept: 'application/x-ndjson' },
  })
  if (res.status === 404) throw new Error('Player not found')
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  const text = await res.text()
  const out: GameRecord[] = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const g = JSON.parse(line) as LichessGame
    if (g.variant !== 'standard' || !g.pgn) continue
    const name = (p: LichessGame['players']['white']) => p.user?.name ?? (p.aiLevel ? `Stockfish level ${p.aiLevel}` : 'Anonymous')
    const w = name(g.players.white)
    const b = name(g.players.black)
    out.push({
      id: 'li-' + g.id,
      source: 'lichess',
      url: `https://lichess.org/${g.id}`,
      white: { name: w, elo: g.players.white.rating },
      black: { name: b, elo: g.players.black.rating },
      result: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '1/2-1/2',
      termination: g.winner ? `${g.winner === 'white' ? w : b} won by ${g.status === 'mate' ? 'checkmate' : g.status === 'outoftime' ? 'time' : g.status}` : `Draw (${g.status})`,
      timeControl: g.clock ? `${g.clock.initial}+${g.clock.increment}` : undefined,
      endTime: g.lastMoveAt,
      pgn: g.pgn,
      importedAt: Date.now(),
    })
  }
  return out
}

export async function fetchGames(site: 'chesscom' | 'lichess', username: string): Promise<GameRecord[]> {
  return site === 'lichess' ? fetchLichessGames(username) : fetchChessComGames(username)
}

/** Result of a game from a player's point of view. */
export function outcomeFor(g: GameRecord, username: string): 'win' | 'loss' | 'draw' {
  const isWhite = g.white.name.toLowerCase() === username.toLowerCase()
  if (g.result === '1/2-1/2' || g.result === '*') return 'draw'
  return (g.result === '1-0') === isWhite ? 'win' : 'loss'
}
