import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Color, GameRecord, Ply, PlyAnalysis, Score } from '../lib/types'
import { formatClock, parseTimeControl } from '../lib/chess'
import { barLabel, winPercent } from '../lib/accuracy'
import { QualityIcon } from './QualityIcon'
import { ChevronLeft, ChevronRight, Crown, Undo } from './Icons'
import type { Branch } from '../lib/review'

/* ------------------------------ sizing ------------------------------ */

export function useBoardSize(el: HTMLDivElement | null): number {
  const [size, setSize] = useState(560)
  useLayoutEffect(() => {
    if (!el) return
    const compute = () => {
      const stacked = window.innerWidth < 1100
      const w = el.clientWidth - 28
      const h = stacked ? Infinity : el.clientHeight - 100
      let s = Math.min(w, h, stacked ? 720 : 2000)
      s = Math.max(240, Math.floor(s / 8) * 8)
      setSize(s)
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

/* ----------------------------- players ------------------------------ */

function clockAt(plies: Ply[], ply: number, color: Color, base?: number): number | undefined {
  for (let i = Math.min(ply, plies.length) - 1; i >= 0; i--) {
    if (plies[i].color === color && plies[i].clock != null) return plies[i].clock
  }
  return base
}

function PlayerChip({ game, color }: { game: GameRecord; color: Color }) {
  const p = color === 'w' ? game.white : game.black
  const win = (game.result === '1-0' && color === 'w') || (game.result === '0-1' && color === 'b')
  const q = new URLSearchParams({ username: p.name })
  if (game.source === 'lichess') q.set('site', 'lichess')
  return (
    <Link to={`/games?${q}`} className="player-chip" data-color={color} data-win={win ? 1 : 0} title={p.name}>
      {win && (
        <span className="win-crown" aria-label="Winner">
          <Crown size={16} />
        </span>
      )}
      <span className="player-ava">{p.name.slice(0, 1).toUpperCase()}</span>
      <span className="player-name">{p.name}</span>
      {p.elo ? <span className="player-elo">{p.elo}</span> : null}
    </Link>
  )
}

export function PlayersBar({ game, plies, ply }: { game: GameRecord; plies: Ply[]; ply: number }) {
  const base = parseTimeControl(game.timeControl)?.base
  const hasClocks = plies.some((p) => p.clock != null)
  const wc = hasClocks ? clockAt(plies, ply, 'w', base) : undefined
  const bc = hasClocks ? clockAt(plies, ply, 'b', base) : undefined
  return (
    <div className="players">
      <div className="players-side">
        <PlayerChip game={game} color="w" />
        {wc != null && <span className="clock">{formatClock(wc)}</span>}
      </div>
      <div className="players-side">
        {bc != null && <span className="clock">{formatClock(bc)}</span>}
        <PlayerChip game={game} color="b" />
      </div>
    </div>
  )
}

/* ------------------------------ eval bar ----------------------------- */

export function EvalBar({ score, height, flipped }: { score?: Score; height: number; flipped: boolean }) {
  const w = score ? winPercent(score) : 50
  // keep a sliver visible on both sides, like most eval bars
  const frac = score?.result ? w / 100 : Math.max(0.04, Math.min(0.96, w / 100))
  const whiteBetter = w >= 50
  const label = score ? barLabel(score) : ''
  // label sits on the side of the player who is better
  const side = whiteBetter !== flipped ? 'bottom' : 'top'
  return (
    <div className="eval-bar" style={{ height }} data-flipped={flipped ? 1 : 0} aria-label={`Evaluation ${label}`}>
      <div className="eval-fill" style={{ transform: `scaleY(${frac})` }} />
      <div className="eval-mid" />
      {label && (
        <span className="eval-label" data-side={side} data-ink={whiteBetter ? 'dark' : 'light'}>
          {label}
        </span>
      )}
    </div>
  )
}

/* ----------------------------- move strip ---------------------------- */

export function MoveStrip(props: {
  plies: Ply[]
  analysis?: PlyAnalysis[]
  ply: number
  branch: Branch | null
  onGoto: (ply: number) => void
  onStep: (d: number) => void
  onBranchPos: (pos: number) => void
  onExitBranch: () => void
  /** re-centre the selected move when the strip is resized */
  width?: number
}) {
  const tape = useRef<HTMLDivElement>(null)
  const { plies, analysis, ply, branch } = props
  const sel = branch ? `b${branch.pos}` : `m${ply}`

  useEffect(() => {
    const t = tape.current
    if (!t) return
    const el = t.querySelector<HTMLElement>(`[data-key="${sel}"]`)
    if (!el) {
      if (ply === 0 && !branch) t.scrollTo({ left: 0 })
      return
    }
    const target = el.offsetLeft - t.clientWidth / 2 + el.clientWidth / 2
    t.scrollTo({ left: target })
  }, [sel, ply, branch, props.width, !!analysis])

  const mainUntil = branch ? branch.root : plies.length
  const canBack = branch ? true : ply > 0
  const canNext = branch ? branch.pos < branch.moves.length : ply < plies.length

  return (
    <div className="strip" data-branch={branch ? 1 : 0}>
      <button className="key strip-step" disabled={!canBack} onClick={() => props.onStep(-1)} aria-label="Previous move">
        <ChevronLeft size={20} />
      </button>
      <div className="strip-tape" ref={tape}>
        {plies.slice(0, mainUntil).map((p, i) => {
          const a = analysis?.[i]
          const selected = !branch && ply === i + 1
          return (
            <button
              key={i}
              data-key={`m${i + 1}`}
              className="strip-move"
              data-state={selected ? 'selected' : undefined}
              onClick={() => props.onGoto(i + 1)}
              aria-label={`Move ${p.san}${selected ? ' (current)' : ''}`}
            >
              {p.san}
              {a && <QualityIcon q={a.quality} size={16} />}
            </button>
          )
        })}
        {branch && (
          <>
            <span className="strip-cut" />
            <button className="key strip-back" onClick={props.onExitBranch}>
              <Undo size={12} />
              Back
            </button>
            {branch.moves.map((m, i) => (
              <button
                key={'b' + i}
                data-key={`b${i + 1}`}
                className="strip-move"
                data-state={branch.pos === i + 1 ? 'selected' : undefined}
                onClick={() => props.onBranchPos(i + 1)}
              >
                {m.san}
              </button>
            ))}
          </>
        )}
      </div>
      <button className="key strip-step" disabled={!canNext} onClick={() => props.onStep(1)} aria-label="Next move" style={{ marginLeft: 4 }}>
        <ChevronRight size={20} />
      </button>
    </div>
  )
}
