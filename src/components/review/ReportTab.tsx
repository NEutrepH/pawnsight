import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Color, GameAnalysis, GameRecord, Ply, Quality } from '../../lib/types'
import { useReview } from '../../lib/review'
import { useQualityNames } from '../../lib/store'
import { gameSummary, type Seg } from '../../lib/coach'
import { computePrinciples, PRINCIPLE_INFO } from '../../lib/principles'
import { QualityIcon, QUALITY_INK } from '../QualityIcon'
import { CoachAvatar } from '../CoachAvatar'
import { Segs } from '../CoachText'
import { EvalGraph } from '../EvalGraph'
import { ChevronDown, ChevronRight, Help, PrincipleIcon } from '../Icons'
import { loadCategories, saveCategories, type CategoryRatings } from '../../lib/db'

const MAIN: Quality[] = ['brilliant', 'very_good', 'best', 'inaccuracy', 'mistake', 'miss', 'blunder']
const ALL: Quality[] = ['brilliant', 'very_good', 'best', 'excellent', 'good', 'theoretical', 'inaccuracy', 'mistake', 'miss', 'blunder']

export function ProgressCard({ progress, onCancel }: { progress?: { done: number; total: number }; onCancel?: () => void }) {
  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0
  return (
    <div className="progress-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="spinner">
          <i />
          <i />
          <i />
        </span>
        <div style={{ fontSize: 15, fontWeight: 600 }}>Analyzing with Stockfish 19</div>
        <span className="num" style={{ marginLeft: 'auto', fontSize: 13.5, color: 'var(--inkMeta)' }}>
          {progress ? `${Math.max(0, progress.done - 1)}/${progress.total - 1}` : ''}
        </span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div style={{ display: 'flex', fontSize: 13.5, color: 'var(--inkMeta)' }}>
        <span>Runs on your device, nothing is uploaded.</span>
        {onCancel && (
          <button className="quiet-text" style={{ marginLeft: 'auto', height: 'auto' }} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}

/** Medal for a phase from its average centipawn loss. */
function phaseMedal(acpl: number): Quality | null {
  if (!Number.isFinite(acpl)) return null
  if (acpl <= 12) return 'best'
  if (acpl <= 30) return 'excellent'
  if (acpl <= 55) return 'good'
  if (acpl <= 90) return 'inaccuracy'
  if (acpl <= 160) return 'mistake'
  return 'blunder'
}

const MEDAL_SCORE: Record<string, number> = { best: 1, excellent: 0.8, good: 0.62, inaccuracy: 0.45, mistake: 0.3, blunder: 0.15 }

function useCategories(game: GameRecord, an: GameAnalysis, you: Color) {
  const [cats, setCats] = useState<{ rating: Record<string, number>; delta: Record<string, number> } | null>(null)
  const me = you === 'w' ? an.white : an.black
  const name = you === 'w' ? game.white.name : game.black.name
  const startElo = (you === 'w' ? game.white.elo : game.black.elo) ?? me.elo
  useEffect(() => {
    let alive = true
    ;(async () => {
      const stored: CategoryRatings = (await loadCategories(name)) ?? {
        opening: startElo,
        tactics: startElo,
        conversion: startElo,
        applied: {},
      }
      let applied = stored.applied[game.id]
      if (!applied) {
        const phase = { opening: me.acpl.opening, tactics: me.acpl.middlegame, conversion: me.acpl.endgame }
        const delta = (k: 'opening' | 'tactics' | 'conversion') => {
          const medal = phaseMedal(phase[k])
          if (!medal) return 0
          // Elo-style update: score vs expectation at the current category rating
          const expected = 0.62
          return Math.round(Math.max(-30, Math.min(30, 40 * (MEDAL_SCORE[medal] - expected))))
        }
        applied = { opening: delta('opening'), tactics: delta('tactics'), conversion: delta('conversion') }
        stored.opening += applied.opening
        stored.tactics += applied.tactics
        stored.conversion += applied.conversion
        stored.applied[game.id] = applied
        await saveCategories(name, stored)
      }
      if (alive)
        setCats({
          rating: { opening: stored.opening, tactics: stored.tactics, conversion: stored.conversion },
          delta: applied,
        })
    })()
    return () => {
      alive = false
    }
  }, [game.id, name, startElo, me.acpl.opening, me.acpl.middlegame, me.acpl.endgame])
  return cats
}

export function ReportTab(props: {
  game: GameRecord
  plies: Ply[]
  analysis?: GameAnalysis
  wins: number[]
  evalLabels: string[]
  you: Color
  onCancel: () => void
}) {
  const { game, plies, analysis: an, you } = props
  const names = useQualityNames()
  const ply = useReview((s) => s.ply)
  const goto = useReview((s) => s.goto)
  const set = useReview((s) => s.set)
  const progress = useReview((s) => s.progress)
  const error = useReview((s) => s.error)
  const [all, setAll] = useState(false)
  const [catsOpen, setCatsOpen] = useState(false)

  const summary: Seg[] = useMemo(() => {
    if (!an) return [error ? error : 'Give me a moment, I am going through every move of this game.']
    return gameSummary(game, plies, an, you, (q) => names[q])
  }, [an, game, plies, you, names, error])

  const onMoveSeg = (s: Extract<Seg, { kind: 'move' }>) => {
    const idx = plies.findIndex((p) => p.fenBefore === s.fen && p.san === s.san)
    if (idx >= 0) {
      goto(idx + 1)
      set({ tab: 'analysis' })
    }
  }

  const jumpTo = (color: Color, q: Quality) => {
    if (!an) return
    const list = an.plies.filter((a) => a.quality === q && plies[a.index - 1].color === color).map((a) => a.index)
    if (!list.length) return
    const next = list.find((i) => i > ply) ?? list[0]
    goto(next)
    set({ tab: 'analysis' })
  }

  const winner = game.result === '1-0' ? 'w' : game.result === '0-1' ? 'b' : null
  const qs = all ? ALL : MAIN

  return (
    <div className="panel-scroll">
      <div className="coach-row">
        <div className="coach-ava">
          <CoachAvatar size={96} mood={an ? 'happy' : 'wow'} />
        </div>
        <div className="balloon balloon-fade" key={an ? 'ready' : 'wait'}>
          <span className="balloon-tail" />
          <p>
            <Segs segs={summary} onMove={onMoveSeg} />
          </p>
        </div>
      </div>

      {!an && <ProgressCard progress={progress} onCancel={progress ? props.onCancel : undefined} />}

      {an && (
        <>
          <div style={{ marginTop: 14 }}>
            <EvalGraph wins={props.wins} evalLabels={props.evalLabels} analysis={an.plies} ply={ply} height={78} onSelect={(p) => goto(p)} />
          </div>

          <div className="rt">
            <div className="rt-row">
              <div className="rt-name">
                <Link to={`/games?username=${encodeURIComponent(game.white.name)}`}>{game.white.name}</Link>
              </div>
              <span />
              <div className="rt-name">
                <Link to={`/games?username=${encodeURIComponent(game.black.name)}`}>{game.black.name}</Link>
              </div>
            </div>
            <div className="rt-row" style={{ height: 64 }}>
              <div className="rt-cell">
                <div className="rt-ava" data-win={winner === 'w' ? 1 : 0}>
                  {game.white.name.slice(0, 1).toUpperCase()}
                </div>
              </div>
              <span />
              <div className="rt-cell">
                <div className="rt-ava" data-win={winner === 'b' ? 1 : 0}>
                  {game.black.name.slice(0, 1).toUpperCase()}
                </div>
              </div>
            </div>
            <div className="rt-row" style={{ height: 54 }}>
              <div className="rt-cell">
                <div className="rt-read">{an.white.accuracy.toFixed(1)}</div>
              </div>
              <span className="rt-label">Accuracy</span>
              <div className="rt-cell">
                <div className="rt-read">{an.black.accuracy.toFixed(1)}</div>
              </div>
            </div>

            {qs.map((q) => {
              const cw = an.white.counts[q] ?? 0
              const cb = an.black.counts[q] ?? 0
              const cell = (c: number, color: Color) =>
                c > 0 ? (
                  <button className="rt-count" style={{ color: QUALITY_INK[q] }} onClick={() => jumpTo(color, q)} title={`Go to ${names[q]} moves`}>
                    {c}
                  </button>
                ) : (
                  <span className="rt-count">0</span>
                )
              return (
                <div className="rt-row rt-q" key={q}>
                  <div className="rt-cell">{cell(cw, 'w')}</div>
                  <div className="rt-q-mid">
                    <QualityIcon q={q} size={16} />
                    <span>{names[q]}</span>
                  </div>
                  <div className="rt-cell">{cell(cb, 'b')}</div>
                </div>
              )
            })}
            <button className="rt-more" aria-expanded={all} onClick={() => setAll(!all)} aria-label="Show all classifications">
              <ChevronDown size={16} />
            </button>

            <div className="rt-row" style={{ height: 54 }}>
              <div className="rt-cell">
                <div className="rt-read">{an.white.elo}</div>
              </div>
              <span className="rt-label">Game rating</span>
              <div className="rt-cell">
                <div className="rt-read">{an.black.elo}</div>
              </div>
            </div>

            <div className="rt-rule" />
            <Principles plies={plies} an={an} you={you} />
            <div className="rt-rule" />
            <Categories game={game} an={an} you={you} open={catsOpen} onToggle={() => setCatsOpen(!catsOpen)} names={names} />
          </div>
        </>
      )}

      <div className="cta-wrap">
        <button
          className="key btn cta"
          data-tone="primary"
          disabled={!an}
          onClick={() => {
            goto(1)
            set({ tab: 'analysis', retry: null })
          }}
        >
          Start review
        </button>
        <MistakesButton plies={plies} an={an} you={you} />
      </div>
    </div>
  )
}

export function MistakesButton({ plies, an, you }: { plies: Ply[]; an?: GameAnalysis; you: Color }) {
  const set = useReview((s) => s.set)
  const list = an
    ? an.plies.filter((a) => plies[a.index - 1].color === you && (a.quality === 'mistake' || a.quality === 'blunder' || a.quality === 'miss')).map((a) => a.index)
    : []
  return (
    <button
      className="quiet-text"
      disabled={!list.length}
      onClick={() => {
        set({ tab: 'analysis', branch: null, ply: list[0] - 1, retry: { list, i: 0, status: 'asking' } })
      }}
    >
      Learn from your mistakes
      <span className="chip">{list.length}</span>
    </button>
  )
}

function Principles({ plies, an, you }: { plies: Ply[]; an: GameAnalysis; you: Color }) {
  const goto = useReview((s) => s.goto)
  const set = useReview((s) => s.set)
  const rep = useMemo(() => computePrinciples(plies, an, you), [plies, an, you])
  const broken = rep.items.filter((i) => i.value < 0)
  const win = Math.max(0, Math.min(100, rep.winChance))
  let x = win
  const losses = broken.map((b) => {
    const w = Math.min(100 - x, -b.value)
    const seg = { left: x, width: w, id: b.id }
    x += w
    return seg
  })
  const groups: ('Opening' | 'Middlegame')[] = ['Opening', 'Middlegame']
  return (
    <section className="pr" aria-label="Principles">
      <div className="pr-top">
        <span className="pr-title">Principles</span>
        <span className="tip">
          <button className="pr-help" aria-label="What Principles means">
            <Help size={14} />
          </button>
          <span className="tip-bubble">Eight habits of good chess, checked on every one of your moves.</span>
        </span>
        <span className="pr-winlab">Win chance</span>
        <span className="pr-win">{win}%</span>
      </div>
      <div className="pr-track" role="img" aria-label={`Win chance ${win}% out of 100. Broken habits cost ${rep.lost}%.`}>
        <span className="pr-fill" style={{ width: `${win}%` }} />
        {losses.map((l) => (
          <span key={l.id} className="pr-loss" style={{ width: `${l.width}%` }} />
        ))}
      </div>
      <div className="pr-scale">
        <span style={{ left: 0 }}>0</span>
        {rep.lost > 0 && (
          <span className="lost" style={{ left: `${Math.min(88, win + Math.min(100 - win, rep.lost) / 2)}%` }}>
            −{rep.lost}
          </span>
        )}
        <span style={{ right: 0 }}>100</span>
      </div>
      <div className="pr-list">
        {groups.map((g) => (
          <div key={g}>
            <span className="pr-group">{g}</span>
            {rep.items
              .filter((i) => i.group === g)
              .map((i) => (
                <button
                  key={i.id}
                  className="pr-row"
                  data-bad={i.value < 0 ? 1 : 0}
                  data-na={!i.applicable ? 1 : 0}
                  title={PRINCIPLE_INFO[i.id].tip}
                  onClick={() => {
                    if (i.broken.length) {
                      goto(i.broken[0])
                      set({ tab: 'analysis' })
                    }
                  }}
                >
                  <PrincipleIcon id={i.id} size={30} />
                  <span className="pr-name">{i.name}</span>
                  {i.applicable && (
                    <span className="pr-end">
                      <span className="pr-v" data-sign={i.value < 0 ? '-' : '+'}>
                        {i.value < 0 ? `−${-i.value}` : `+ ${i.value}`}
                      </span>
                      {i.pips > 0 && (
                        <span className="pr-pips">
                          {Array.from({ length: i.pips }, (_, k) => (
                            <i key={k} />
                          ))}
                        </span>
                      )}
                    </span>
                  )}
                  {i.value < 0 && <ChevronRight size={12} style={{ color: 'var(--inkDim)' }} />}
                </button>
              ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function Categories({
  game,
  an,
  you,
  open,
  onToggle,
  names,
}: {
  game: GameRecord
  an: GameAnalysis
  you: Color
  open: boolean
  onToggle: () => void
  names: Record<Quality, string>
}) {
  const cats = useCategories(game, an, you)
  const rows: { key: 'opening' | 'tactics' | 'conversion'; label: string; phase: 'opening' | 'middlegame' | 'endgame' }[] = [
    { key: 'opening', label: 'Openings', phase: 'opening' },
    { key: 'tactics', label: 'Tactics', phase: 'middlegame' },
    { key: 'conversion', label: 'Conversion', phase: 'endgame' },
  ]
  const side = (c: Color) => (c === 'w' ? an.white : an.black)
  const cell = (c: Color, r: (typeof rows)[number]) => {
    const medal = phaseMedal(side(c).acpl[r.phase])
    const name = c === 'w' ? game.white.name : game.black.name
    const acpl = side(c).acpl[r.phase]
    const tip = medal ? `${name}, ${r.label} this game: ${names[medal]} (${r.phase} ACPL ${Math.round(acpl)})` : `${name}: no ${r.phase} this game`
    if (c === you && cats) {
      const d = cats.delta[r.key]
      return (
        <div className="cat-cell">
          <span className="cat-read">
            <span className="cat-elo">{cats.rating[r.key]}</span>
            {d !== 0 && (
              <span className="cat-delta" data-sign={d > 0 ? '+' : '-'}>
                {d > 0 ? `+${d}` : d}
              </span>
            )}
          </span>
          {medal && (
            <span className="tip">
              <QualityIcon q={medal} size={18} />
              <span className="tip-bubble">{tip}</span>
            </span>
          )}
        </div>
      )
    }
    return (
      <div className="cat-cell">
        {medal ? (
          <span className="tip">
            <QualityIcon q={medal} size={18} />
            <span className="tip-bubble">{tip}</span>
          </span>
        ) : (
          <span style={{ color: 'var(--inkDim)', fontSize: 13.5 }}>—</span>
        )}
      </div>
    )
  }
  return (
    <div>
      {rows.map((r) => (
        <div className="rt-row cat-row" key={r.key}>
          {cell('w', r)}
          <span className="rt-label">{r.label}</span>
          {cell('b', r)}
        </div>
      ))}
      <button className="rt-more" aria-expanded={open} onClick={onToggle} aria-label="Category ratings info" title="Ratings per category grow with every game you review here.">
        <ChevronDown size={16} />
      </button>
      {open && (
        <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--inkMeta)', textAlign: 'center' }}>
          Category ratings start from your game rating and move after every game you review on this device.
        </p>
      )}
    </div>
  )
}
