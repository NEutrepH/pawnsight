import type { GameRecord } from './types'

/** The game from the reference page, rebuilt with its clock times so the same URL works locally. */
export const DEMO_ID = 'a51cc9d2-f30f-4a59-a6a5-ba948f5a1128'

const MOVES =
  'd4 d5 Bf4 Nc6 Nf3 Bf5 c3 Nf6 Nbd2 e6 e3 Bd6 Bxd6 Qxd6 Bb5 O-O-O Bxc6 Qxc6 Ne5 Qb6 Nxf7 Rhf8 Nxd8 Rxd8 b3 Bg4 f3 Bf5 O-O Qb5 c4 dxc4 bxc4 Qe8 e4 Bg6 e5 Nh5 Qb3 Rxd4 Nb1 Bf5 g4 Nf4 gxf5 exf5 Nc3 Qxe5 Rfd1 Nh3+ Kf1 Ng5 Rxd4 Qxd4 Rd1 Qe3 c5 Qxf3+ Ke1 Qg2 Qg8#'.split(
    ' ',
  )

const WHITE_TIMES = [
  0.3, 1, 3.7, 25.4, 1.7, 1.1, 7.3, 17.6, 16.8, 6.7, 7.3, 7.3, 2.3, 9.7, 16.3, 5.9, 3.9, 27, 5.4, 45.7, 5.1, 16.2, 11.6, 7.4,
  21.7, 39, 10.3, 1.3, 10.4, 10.7, 4.4,
]
const BLACK_TIMES = [
  4.0, 8.5, 19.3, 7.2, 2.7, 4.2, 0.1, 2.6, 0.1, 18.7, 18.1, 0.1, 11.9, 2.1, 13.4, 11.5, 18.6, 14.3, 8.2, 6.9, 7.5, 18.2, 0.1,
  42.6, 28, 25, 1.5, 11.6, 4.7, 8.2,
]

function clk(sec: number): string {
  const s = Math.max(0, sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = (s % 60).toFixed(1).padStart(4, '0')
  return `${h}:${String(m).padStart(2, '0')}:${r}`
}

function buildPgn(): string {
  const clocks = { w: 600, b: 600 }
  const parts: string[] = []
  MOVES.forEach((san, i) => {
    const white = i % 2 === 0
    const k = Math.floor(i / 2)
    const spent = white ? WHITE_TIMES[k] : BLACK_TIMES[k]
    const side = white ? 'w' : 'b'
    clocks[side] = Math.round((clocks[side] - spent) * 10) / 10
    parts.push(`${white ? `${k + 1}. ` : `${k + 1}... `}${san} {[%clk ${clk(clocks[side])}]}`)
  })
  return [
    '[Event "Live Chess"]',
    '[Site "Chess.com"]',
    '[Date "2026.11.30"]',
    '[Round "-"]',
    '[White "phneutree"]',
    '[Black "1ben1_1"]',
    '[Result "1-0"]',
    '[WhiteElo "692"]',
    '[BlackElo "682"]',
    '[TimeControl "600"]',
    '[Termination "phneutree won by checkmate"]',
    '',
    parts.join(' ') + ' 1-0',
  ].join('\n')
}

export function demoGame(): GameRecord {
  return {
    id: DEMO_ID,
    source: 'demo',
    white: { name: 'phneutree', elo: 692 },
    black: { name: '1ben1_1', elo: 682 },
    result: '1-0',
    termination: 'phneutree won by checkmate',
    timeControl: '600',
    endTime: Date.parse('2026-11-30T18:00:00Z'),
    pgn: buildPgn(),
    importedAt: 0,
  }
}
