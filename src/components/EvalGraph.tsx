import { useMemo, useRef, useState } from 'react'
import type { PlyAnalysis, Quality } from '../lib/types'
import { QualityIcon } from './QualityIcon'

const MARKED: Quality[] = ['brilliant', 'very_good', 'miss', 'blunder']

export function EvalGraph(props: {
  wins: number[]
  evalLabels?: string[]
  analysis?: PlyAnalysis[]
  ply: number
  height: number
  showCursor?: boolean
  iconSize?: number
  onSelect: (ply: number) => void
}) {
  const { wins, height } = props
  const W = 1000
  const H = height
  const n = Math.max(1, wins.length - 1)
  const ref = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)

  const path = useMemo(() => {
    const pts = wins.map((w, i) => `${((i / n) * W).toFixed(1)},${((1 - w / 100) * H).toFixed(1)}`)
    return `M0,${H} L${pts.join(' L')} L${W},${H} Z`
  }, [wins, n, H])

  const markers = (props.analysis ?? [])
    .filter((a) => MARKED.includes(a.quality))
    .map((a) => ({ q: a.quality, x: a.index / n, y: 1 - (wins[a.index] ?? 50) / 100, ply: a.index }))

  const pick = (clientX: number) => {
    const el = ref.current
    if (!el) return 0
    const r = el.getBoundingClientRect()
    return Math.max(0, Math.min(n, Math.round(((clientX - r.left) / r.width) * n)))
  }

  const cursorX = (props.ply / n) * 100
  const icon = props.iconSize ?? 12
  return (
    <div
      className="graph"
      ref={ref}
      onMouseMove={(e) => setHover(pick(e.clientX))}
      onMouseLeave={() => setHover(null)}
      onClick={(e) => props.onSelect(pick(e.clientX))}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" height={H} role="img" aria-label="Evaluation graph">
        <path d={path} fill="#f1f1ef" />
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="rgba(115,115,115,.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <line x1={(hover / n) * W} x2={(hover / n) * W} y1="0" y2={H} stroke="rgba(120,120,120,.8)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        )}
        {props.showCursor && (
          <line x1={(props.ply / n) * W} x2={(props.ply / n) * W} y1="0" y2={H} stroke="#fbbf24" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <div className="graph-icons">
        {markers.map((m) => (
          <div
            key={m.ply}
            className="graph-icon"
            style={{ left: `${m.x * 100}%`, top: `${Math.max(6, Math.min(94, m.y * 100))}%`, opacity: hover == null || hover === m.ply ? 1 : 0.85 }}
          >
            <QualityIcon q={m.q} size={icon} />
          </div>
        ))}
      </div>
      {hover != null && props.evalLabels?.[hover] != null && (
        <div className="graph-hover" style={{ left: `${(hover / n) * 100}%` }}>
          {hover === 0 ? 'Start' : `${Math.ceil(hover / 2)}${hover % 2 ? '.' : '...'}`} {props.evalLabels[hover]}
        </div>
      )}
      {props.showCursor && <span className="sr-only">Move {Math.round(cursorX)}</span>}
    </div>
  )
}
