import type { Color } from '../lib/types'
import { BOARD_THEMES, PIECE_SETS, useSettings } from '../lib/store'
import { asset } from '../lib/base'

/** Static board thumbnail drawn from the same piece sprite as the main board. */
export function MiniBoard({ fen, orientation = 'w', size = 96, highlight }: { fen: string; orientation?: Color; size?: number; highlight?: string[] }) {
  const theme = useSettings((s) => BOARD_THEMES[s.boardTheme])
  const pieceFile = useSettings((s) => PIECE_SETS[s.pieceSet].file)
  const rows = fen.split(' ')[0].split('/')
  const cells: { r: number; f: number; p: string }[] = []
  rows.forEach((row, r) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch)
      else {
        cells.push({ r, f, p: ch })
        f++
      }
    }
  })
  const flip = orientation === 'b'
  const pos = (r: number, f: number) => ({ x: (flip ? 7 - f : f) * 40, y: (flip ? 7 - r : r) * 40 })
  const hl = new Set(highlight ?? [])
  const sprite = asset(`vendor/cm/${pieceFile}`)
  return (
    <svg viewBox="0 0 320 320" width={size} height={size} style={{ borderRadius: 6, display: 'block' }} aria-hidden>
      {Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8)
        const f = i % 8
        const { x, y } = pos(r, f)
        const sq = 'abcdefgh'[f] + (8 - r)
        return <rect key={i} x={x} y={y} width="40" height="40" fill={hl.has(sq) ? '#f2d65b' : (r + f) % 2 ? theme.dark : theme.light} />
      })}
      {cells.map((c, i) => {
        const { x, y } = pos(c.r, c.f)
        const id = (c.p === c.p.toUpperCase() ? 'w' : 'b') + c.p.toLowerCase()
        return <use key={i} href={`${sprite}#${id}`} x={x} y={y} width="40" height="40" />
      })}
    </svg>
  )
}
