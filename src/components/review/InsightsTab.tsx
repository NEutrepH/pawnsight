import { useMemo } from 'react'
import type { Color, GameAnalysis, GameRecord, Ply } from '../../lib/types'
import { useReview } from '../../lib/review'
import { phaseSummary } from '../../lib/coach'
import { CoachAvatar } from '../CoachAvatar'
import { MiniBoard } from '../MiniBoard'
import { ObjBoard, ObjBulb, ObjReport, ObjTrain, PrincipleIcon } from '../Icons'
import { QualityIcon } from '../QualityIcon'

/* expected accuracy / ACPL / blunders for a rating, rough population model */
function expectedAccuracy(elo: number) {
  return Math.log(Math.max(120, elo) / 29) / 0.0481
}
function expectedAcpl(elo: number) {
  return 340 * Math.exp(-0.0016 * elo) + 8
}
function expectedBlunders(elo: number, moves: number) {
  return Math.max(0.2, (moves / 40) * 3.2 * Math.exp(-0.0011 * (elo - 600)))
}
function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return x >= 0 ? y : -y
}
const pctOf = (z: number) => Math.round(50 * (1 + erf(z / Math.SQRT2)))

function verdictFor(p: number): { text: string; color: string } {
  if (p >= 60) return { text: `top ${Math.max(1, 100 - p)}%`, color: 'var(--success)' }
  if (p <= 40) return { text: `bottom ${Math.max(1, p)}%`, color: p <= 25 ? 'var(--danger)' : 'var(--amber)' }
  return { text: '≈ your level', color: 'var(--inkMeta)' }
}

function StandRow({ icon, label, p }: { icon: React.ReactNode; label: string; p: number | null }) {
  if (p == null)
    return (
      <div className="stand-row">
        {icon}
        <span>{label}</span>
        <div className="stand-track" />
        <span className="stand-verdict" style={{ color: 'var(--inkDim)' }}>
          not reached
        </span>
      </div>
    )
  const v = verdictFor(p)
  const left = Math.min(50, p)
  const width = Math.abs(p - 50)
  return (
    <div className="stand-row">
      {icon}
      <span>{label}</span>
      <div className="stand-track">
        {width >= 10 && <span className="stand-bar" style={{ left: `${left}%`, width: `${width}%`, background: v.color }} />}
        <span className="stand-dot" style={{ left: `${p}%`, background: width >= 10 ? v.color : 'var(--amber)' }} />
      </div>
      <span className="stand-verdict" style={{ color: v.color }}>
        {v.text}
      </span>
    </div>
  )
}

function AccuracyChart({ plies, an, you }: { plies: Ply[]; an: GameAnalysis; you: Color }) {
  const W = 360
  const H = 96
  const series = (c: Color) => an.plies.filter((a) => plies[a.index - 1].color === c)
  const mine = series(you)
  const theirs = series(you === 'w' ? 'b' : 'w')
  const n = Math.max(mine.length, theirs.length, 2) - 1
  const pts = (xs: typeof mine) => xs.map((a, i) => `${(i / n) * W},${H - 6 - (a.accuracy / 100) * (H - 12)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Accuracy per move">
      <line x1="0" x2={W} y1={H - 6 - 0.5 * (H - 12)} y2={H - 6 - 0.5 * (H - 12)} stroke="var(--line)" />
      <polyline points={pts(theirs)} fill="none" stroke="#8f8f8f" strokeWidth="1.6" strokeLinejoin="round" opacity="0.8" />
      <polyline points={pts(mine)} fill="none" stroke="#fbbf24" strokeWidth="2.2" strokeLinejoin="round" />
      {mine.map((a, i) =>
        a.quality === 'blunder' || a.quality === 'miss' ? (
          <circle key={i} cx={(i / n) * W} cy={H - 6 - (a.accuracy / 100) * (H - 12)} r="3.4" fill="#e5534b" />
        ) : null,
      )}
    </svg>
  )
}

function TimeChart({ plies, you }: { plies: Ply[]; you: Color }) {
  const W = 360
  const H = 110
  const mid = H / 2
  const times = plies.map((p) => p.time ?? 0)
  const max = Math.max(1, ...times)
  const moves = Math.ceil(plies.length / 2)
  const bw = W / Math.max(1, moves)
  const mineMax = Math.max(0, ...plies.filter((p) => p.color === you).map((p) => p.time ?? 0))
  const theirMax = Math.max(0, ...plies.filter((p) => p.color !== you).map((p) => p.time ?? 0))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Time per move">
      {plies.map((p, i) => {
        const k = Math.floor(i / 2)
        const h = ((p.time ?? 0) / max) * (mid - 14)
        const mineBar = p.color === you
        const isMax = (mineBar ? mineMax : theirMax) === p.time && (p.time ?? 0) > 0
        return (
          <g key={i}>
            <rect
              x={k * bw + 1}
              y={mineBar ? mid - h : mid}
              width={Math.max(1, bw - 2)}
              height={Math.max(0.5, h)}
              fill={mineBar ? (isMax ? '#fbbf24' : '#8a6a1c') : isMax ? '#bdbdbd' : '#555'}
            />
            {isMax && (
              <text x={k * bw + bw / 2} y={mineBar ? mid - h - 4 : mid + h + 11} fontSize="10" textAnchor="middle" fill={mineBar ? '#fbbf24' : '#a3a3a3'} fontFamily="var(--mono)">
                {Math.round(p.time ?? 0)}s
              </text>
            )}
          </g>
        )
      })}
      <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--edge)" />
    </svg>
  )
}

export function InsightsTab({ game, plies, analysis: an, you }: { game: GameRecord; plies: Ply[]; analysis?: GameAnalysis; you: Color }) {
  const goto = useReview((s) => s.goto)
  const set = useReview((s) => s.set)
  const me = an ? (you === 'w' ? an.white : an.black) : null
  const myName = you === 'w' ? game.white.name : game.black.name
  const theirName = you === 'w' ? game.black.name : game.white.name
  const elo = (you === 'w' ? game.white.elo : game.black.elo) ?? me?.elo ?? 1200
  const band = Math.floor(elo / 200) * 200

  const stand = useMemo(() => {
    if (!an || !me) return null
    const myMoves = an.plies.filter((a) => plies[a.index - 1].color === you)
    const acc = pctOf((me.accuracy - expectedAccuracy(elo)) / 9)
    const phase = (k: 'opening' | 'middlegame' | 'endgame') => {
      const v = me.acpl[k]
      if (!Number.isFinite(v)) return null
      return pctOf((Math.log(expectedAcpl(elo)) - Math.log(Math.max(2, v))) / 0.65)
    }
    const blunders = myMoves.filter((a) => a.quality === 'blunder' || a.quality === 'miss').length
    const exp = expectedBlunders(elo, myMoves.length)
    const bl = pctOf((exp - blunders) / Math.max(0.8, Math.sqrt(exp)))
    return { acc, opening: phase('opening'), middlegame: phase('middlegame'), endgame: phase('endgame'), blunders: bl }
  }, [an, me, plies, you, elo])

  const tactics = an ? an.tactics.filter((t) => t.color === you) : []
  const found = tactics.filter((t) => t.status === 'found').length

  if (!an || !me || !stand)
    return (
      <div className="panel-scroll">
        <div className="coach-row">
          <CoachAvatar size={96} mood="wow" />
          <div className="balloon">
            <span className="balloon-tail" />
            <p>Insights show up as soon as the analysis is done.</p>
          </div>
        </div>
      </div>
    )

  const myTimes = plies.filter((p) => p.color === you).map((p) => p.time ?? 0)
  const hasTimes = plies.some((p) => p.time != null)
  void myTimes

  return (
    <div className="panel-scroll">
      <div className="coach-row">
        <div className="coach-ava">
          <CoachAvatar size={96} />
        </div>
        <div className="balloon">
          <span className="balloon-tail" />
          <p>{phaseSummary(an, you)}</p>
        </div>
      </div>

      <section className="ins-sec" style={{ marginTop: 8 }}>
        <div className="ins-head">
          <PrincipleIcon id="active" size={26} />
          <div>
            <div className="ins-title">From this game</div>
            <div className="ins-sub">
              <b style={{ color: 'var(--ink)' }}>{found}</b> {found === 1 ? 'tactic' : 'tactics'} found
              {tactics.length > found ? `, ${tactics.length - found} missed` : ''}
            </div>
          </div>
        </div>
        {tactics.length ? (
          <div className="tactic-list">
            {tactics.slice(0, 6).map((t) => {
              const p = plies[t.ply - 1]
              const a = an.plies[t.ply - 1]
              return (
                <button
                  key={t.ply}
                  className="tactic-card"
                  onClick={() => {
                    goto(t.ply)
                    set({ tab: 'analysis' })
                  }}
                >
                  <MiniBoard fen={p.fenBefore} orientation={you} size={96} highlight={a.bestUci ? [a.bestUci.slice(0, 2), a.bestUci.slice(2, 4)] : []} />
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <QualityIcon q={t.status === 'found' ? 'best' : 'miss'} size={14} />
                    <span style={{ textTransform: 'capitalize' }}>{t.kind}</span>
                  </span>
                  <span>
                    <b>{t.status === 'found' ? p.san : a.bestSan}</b> {t.status === 'found' ? 'found' : 'missed'}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 14.5, color: 'var(--inkMeta)' }}>No sharp tactical chances came up for you in this game.</p>
        )}
      </section>

      <section className="ins-sec">
        <div className="ins-head">
          <ObjReport size={26} />
          <div className="ins-title">Where you stand this game</div>
          <span className="ins-right">
            vs {band}–{band + 199}
          </span>
        </div>
        <StandRow icon={<ObjTrain size={24} />} label="Accuracy" p={stand.acc} />
        <StandRow icon={<PrincipleIcon id="develop" size={24} />} label="Opening" p={stand.opening} />
        <StandRow icon={<ObjBoard size={24} />} label="Middlegame" p={stand.middlegame} />
        <StandRow icon={<PrincipleIcon id="king" size={24} />} label="Endgame" p={stand.endgame} />
        <StandRow icon={<QualityIcon q="blunder" size={22} />} label="Blunders" p={stand.blunders} />
      </section>

      <section className="ins-sec">
        <div className="ins-head">
          <ObjBulb size={26} />
          <div className="ins-title">Accuracy per move</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, fontSize: 13.5 }}>
          <span className="legend">
            <i style={{ background: '#fbbf24' }} />
            {myName}
          </span>
          <span className="num" style={{ marginLeft: 'auto', fontWeight: 700 }}>
            {me.accuracy.toFixed(1)}
          </span>
          <span className="num" style={{ color: 'var(--inkMeta)' }}>
            {(you === 'w' ? an.black : an.white).accuracy.toFixed(1)}
          </span>
          <span className="legend" style={{ marginLeft: 'auto' }}>
            {theirName}
            <i style={{ background: '#8f8f8f' }} />
          </span>
        </div>
        <AccuracyChart plies={plies} an={an} you={you} />
        <div className="legend" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <i style={{ background: '#e5534b', borderRadius: '50%' }} /> blunders
        </div>
      </section>

      {hasTimes && (
        <section className="ins-sec">
          <div className="ins-head">
            <PrincipleIcon id="trade" size={26} />
            <div className="ins-title">Time per move</div>
            <span className="ins-right" style={{ display: 'flex', gap: 10 }}>
              <span className="legend">
                <i style={{ background: '#fbbf24' }} />
                {myName}
              </span>
              <span className="legend">
                <i style={{ background: '#8f8f8f' }} />
                {theirName}
              </span>
            </span>
          </div>
          <TimeChart plies={plies} you={you} />
        </section>
      )}
    </div>
  )
}
