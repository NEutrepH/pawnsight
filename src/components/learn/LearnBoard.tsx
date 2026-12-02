import { useLayoutEffect, useState } from 'react'
import { Board, type BoardArrow } from '../Board'
import { BOARD_THEMES, PIECE_SETS, useSettings } from '../../lib/store'
import type { Color, Quality } from '../../lib/types'
import { checkOf } from '../../learn/fr'

/** Board size for the learning pages: as wide as its column, as tall as the window allows. */
function useLearnSize(el: HTMLDivElement | null): number {
  const [size, setSize] = useState(480)
  useLayoutEffect(() => {
    if (!el) return
    const compute = () => {
      const phone = window.innerWidth < 900
      const w = el.clientWidth
      const h = phone ? Infinity : window.innerHeight - 120
      const s = Math.min(w, h, 680)
      setSize(Math.max(240, Math.floor(s / 8) * 8))
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    window.addEventListener('resize', compute)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', compute)
    }
  }, [el])
  return size
}

export interface LearnBoardProps {
  fen: string
  orientation: Color
  interactive?: boolean
  onMove?: (uci: string) => void
  last?: { from: string; to: string; quality?: Quality }
  hint?: string
  arrows?: BoardArrow[]
  squares?: string[]
}

export function LearnBoard(p: LearnBoardProps) {
  const boardTheme = useSettings((s) => s.boardTheme)
  const pieceSet = useSettings((s) => s.pieceSet)
  const animations = useSettings((s) => s.animations)
  const theme = BOARD_THEMES[boardTheme]
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const size = useLearnSize(el)
  const q = p.last?.quality
  const badge = p.last && (q === 'best' || q === 'blunder') ? { square: p.last.to, quality: q } : undefined
  return (
    <div className="learn-board" ref={setEl}>
      <div className="board-wrap" style={{ width: size, height: size, ['--sq-light' as string]: theme.light, ['--sq-dark' as string]: theme.dark }}>
        <Board
          fen={p.fen}
          orientation={p.orientation}
          size={size}
          pieceFile={PIECE_SETS[pieceSet].file}
          lastMove={p.last}
          check={checkOf(p.fen)}
          hint={p.hint}
          arrows={p.arrows}
          squares={p.squares}
          badge={badge}
          interactive={p.interactive}
          animate={animations}
          onMove={p.onMove}
        />
      </div>
    </div>
  )
}
