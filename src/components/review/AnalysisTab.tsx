import { useState } from 'react'
import type { Color, EngineLine, GameAnalysis, Ply } from '../../lib/types'
import { currentFen, useReview } from '../../lib/review'
import { useQualityNames, useSettings } from '../../lib/store'
import { lineToText, moveComment, type Seg } from '../../lib/coach'
import { formatEval } from '../../lib/accuracy'
import { retryNext, retryShow, retryStop } from '../../lib/retry'
import type { LiveState } from '../../lib/useLiveEngine'
import { QualityIcon } from '../QualityIcon'
import { CoachAvatar } from '../CoachAvatar'
import { Segs } from '../CoachText'
import { EvalGraph } from '../EvalGraph'
import { ArrowRight, Bolt, ChevronLeft, ChevronRight, Crown, Eye, JumpFirst, JumpLast, Undo, Bulb } from '../Icons'

function Balloon({ children, mood = 'happy' }: { children: React.ReactNode; mood?: 'happy' | 'sad' | 'wow' }) {
  return (
    <div className="cc">
      <div className="balloon">
        <span className="balloon-tail" />
        <span className="cc-spacer" />
        {children}
      </div>
      <div className="cc-ava">
        <CoachAvatar size={52} mood={mood} />
      </div>
    </div>
  )
}

function EvalBadge({ text }: { text: string }) {
  const side = text.startsWith('-') || text === '0-1' ? 'b' : 'w'
  return (
    <span className="cc-eval" data-side={side}>
      {text}
    </span>
  )
}

export function AnalysisTab(props: {
  plies: Ply[]
  analysis?: GameAnalysis
  wins: number[]
  evalLabels: string[]
  you: Color
  live: LiveState
  hint: boolean
  onHint: () => void
}) {
  const { plies, analysis: an, you, live } = props
  const names = useQualityNames()
  const st = useReview()
  const { ply, branch, retry } = st
  const settings = useSettings()
  const [showLineMoves] = useState(10)
  const fen = currentFen(st)

  const onMoveSeg = (s: Extract<Seg, { kind: 'move' }>) => {
    if (!s.fen || !s.uci) return
    // a move chip that is the game's move at this point: jump to it, otherwise show it as a line
    const idx = plies.findIndex((p) => p.fenBefore === s.fen)
    if (idx >= 0 && plies[idx].uci === s.uci) st.goto(idx + 1)
    else if (idx >= 0) st.setBranch(idx, [s.uci], 1)
  }

  /* ------------------------------ coach card ------------------------------ */
  let card: React.ReactNode
  if (retry && an) {
    const target = retry.list[retry.i]
    const p = plies[target - 1]
    const a = an.plies[target - 1]
    const counter = `${retry.i + 1}/${retry.list.length}`
    const head = (
      <div className="cc-head">
        <QualityIcon q={a.quality} size={18} />
        <span className="cc-verdict" style={{ fontWeight: 600 }}>
          Learn from your mistakes
        </span>
        <span className="cc-eval">{counter}</span>
      </div>
    )
    if (retry.status === 'correct') {
      card = (
        <Balloon>
          {head}
          <p className="cc-comment">
            <b>{retry.tried?.san}</b> is right. That keeps you on track instead of {p.san}.
          </p>
          <div className="cc-actions">
            <button className="key cc-key" onClick={retryStop}>
              <Undo size={13} /> Back to review
            </button>
            <button className="key cc-key" data-tone="primary" onClick={retryNext}>
              {retry.i + 1 < retry.list.length ? 'Next mistake' : 'Finish'} <ArrowRight size={14} />
            </button>
          </div>
        </Balloon>
      )
    } else if (retry.status === 'shown') {
      card = (
        <Balloon mood="wow">
          {head}
          <p className="cc-comment">
            The move was <b>{a.bestSan}</b>. Take a second to see why, then move on.
          </p>
          <div className="cc-actions">
            <button className="key cc-key" onClick={retryStop}>
              <Undo size={13} /> Back to review
            </button>
            <button className="key cc-key" data-tone="primary" onClick={retryNext}>
              {retry.i + 1 < retry.list.length ? 'Next mistake' : 'Finish'} <ArrowRight size={14} />
            </button>
          </div>
        </Balloon>
      )
    } else {
      card = (
        <Balloon mood={retry.status === 'wrong' ? 'sad' : 'happy'}>
          {head}
          <p className="cc-comment">
            {retry.status === 'checking' ? (
              <>Let me check {retry.tried?.san}…</>
            ) : retry.status === 'wrong' ? (
              <>
                <b>{retry.tried?.san}</b> is not it. Try again.
              </>
            ) : (
              <>
                You played <b>{p.san}</b> here. Find a better move for {p.color === 'w' ? 'White' : 'Black'}.
              </>
            )}
          </p>
          <div className="cc-actions">
            <button className="key cc-key" onClick={props.onHint} data-state={props.hint ? 'selected' : undefined}>
              <Bulb size={13} /> Hint
            </button>
            <button className="key cc-key" data-tone="primary" onClick={retryShow}>
              <Eye size={14} /> Show move
            </button>
          </div>
        </Balloon>
      )
    }
  } else if (branch) {
    const last = branch.pos > 0 ? branch.moves[branch.pos - 1] : null
    const top = live.lines[0]
    card = (
      <Balloon mood="wow">
        <div className="cc-head">
          <span className="cc-san">{last ? last.san : 'Your line'}</span>
          <span className="cc-verdict">{last ? 'in your line' : ''}</span>
          {top && <EvalBadge text={formatEval(top.score, 2)} />}
        </div>
        <p className="cc-comment">
          {last?.mate ? 'Checkmate.' : 'You left the game to explore. Play more moves, or follow the engine lines below.'}
        </p>
        <div className="cc-actions">
          <button
            className="key cc-key"
            disabled={!top?.pv[0]}
            onClick={() => {
              if (!top?.pv[0]) return
              st.setBranch(branch.root, [...branch.moves.slice(0, branch.pos).map((m) => m.uci), top.pv[0]], branch.pos + 1)
            }}
          >
            <Crown size={13} /> Best
          </button>
          <button className="key cc-key" data-tone="primary" onClick={st.exitBranch}>
            <Undo size={13} /> Back to game
          </button>
        </div>
      </Balloon>
    )
  } else if (ply === 0 || !an) {
    card = (
      <Balloon>
        <div className="cc-head">
          <span className="cc-verdict" style={{ fontWeight: 600 }}>
            {an ? 'Ready when you are' : 'Analyzing your game'}
          </span>
        </div>
        <p className="cc-comment">
          {an
            ? 'Step through the game with Next, or play any move on the board to explore your own ideas.'
            : 'The engine is going through every move. You can already browse the game and use the live engine.'}
        </p>
        {an && ply === 0 && (
          <div className="cc-actions" data-single="1">
            <button className="key cc-key" data-tone="primary" onClick={() => st.step(1)}>
              Next <ArrowRight size={14} />
            </button>
          </div>
        )}
      </Balloon>
    )
  } else {
    const p = plies[ply - 1]
    const a = an.plies[ply - 1]
    const c = moveComment(plies, an, ply, names[a.quality], you)
    const bad = ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(a.quality)
    const isBest = a.bestUci === p.uci
    card = (
      <Balloon mood={bad ? 'sad' : a.quality === 'brilliant' || a.quality === 'very_good' ? 'wow' : 'happy'}>
        <div className="cc-head">
          <QualityIcon q={a.quality} size={18} />
          <span className="cc-san">{p.san}</span>
          <span className="cc-verdict">{c.verdict}</span>
          <EvalBadge text={formatEval(a.evalAfter, 2)} />
        </div>
        <p className="cc-comment">
          <Segs segs={c.segs} onMove={onMoveSeg} />
        </p>
        <div className="cc-actions">
          {!isBest && a.bestPv?.length ? (
            <button className="key cc-key" onClick={() => st.setBranch(ply - 1, a.bestPv!, 1)}>
              <Crown size={13} /> Best
            </button>
          ) : (
            <button className="key cc-key" disabled={!a.replyPv?.length} onClick={() => a.replyPv && st.setBranch(ply, a.replyPv, 1)}>
              <Eye size={14} /> Follow-up
            </button>
          )}
          {bad && p.color === you ? (
            <button
              className="key cc-key"
              data-tone="primary"
              onClick={() => st.set({ retry: { list: [ply], i: 0, status: 'asking' }, ply: ply - 1, branch: null })}
            >
              <Undo size={13} /> Retry
            </button>
          ) : (
            <button className="key cc-key" data-tone="primary" disabled={ply >= plies.length} onClick={() => st.step(1)}>
              Next <ArrowRight size={14} />
            </button>
          )}
        </div>
      </Balloon>
    )
  }

  /* ------------------------------ engine lines ----------------------------- */
  const stored = !branch && an ? an.evals[ply] : undefined
  const lines: EngineLine[] = settings.liveEngine ? live.lines : stored?.lines ?? []
  const depthNow = settings.liveEngine ? live.depth : stored?.depth ?? 0
  const target = settings.liveEngine ? settings.engineDepth : Math.max(depthNow, 1)
  const pct = Math.min(100, (depthNow / target) * 100)
  const over = live.over || (stored?.terminal != null)

  const playLine = (pv: string[], k: number) => {
    if (branch) {
      const base = branch.moves.slice(0, branch.pos).map((m) => m.uci)
      st.setBranch(branch.root, [...base, ...pv.slice(0, k + 1)], base.length + k + 1)
    } else st.setBranch(ply, pv.slice(0, k + 1), k + 1)
  }

  const canBack = branch ? true : ply > 0
  const canNext = branch ? branch.pos < branch.moves.length : ply < plies.length

  return (
    <div className="panel-scroll" style={{ paddingTop: 18 }}>
      <div style={{ minHeight: 100 }}>{card}</div>

      {!retry && (
      <>
      <div className="engine-row">
        <div className="depth" title={`Depth ${depthNow}`}>
          <div className="depth-groove">
            <span className="depth-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="depth-badge" style={{ left: `clamp(14px, ${pct}%, calc(100% - 14px))` }}>
            {depthNow || '–'}
          </div>
        </div>
        <button
          className="key engine-key"
          data-tone={settings.liveEngine ? 'primary' : undefined}
          aria-label={settings.liveEngine ? 'Turn off live engine' : 'Turn on live engine'}
          onClick={() => settings.set({ liveEngine: !settings.liveEngine })}
        >
          <Bolt size={17} />
        </button>
      </div>

      <div className="lines">
        {over ? (
          <div className="line">
            <span className="line-eval">{stored?.terminal === 'checkmate' || live.over ? '#' : '½'}</span>
            <span className="line-note">Game over</span>
          </div>
        ) : lines.length ? (
          lines.slice(0, 3).map((l) => {
            const toks = lineToText(fen, l.pv, showLineMoves)
            return (
              <div className="line" key={l.multipv}>
                <span className="line-eval" data-side={(l.score.mate ?? l.score.cp ?? 0) < 0 ? 'b' : 'w'}>
                  {formatEval(l.score, 1)}
                </span>
                <span className="line-moves">
                  {toks.map((t, k) => (
                    <span key={k}>
                      {t.label && <span className="num">{t.label} </span>}
                      <button onClick={() => playLine(l.pv, k)}>{t.san}</button>{' '}
                    </span>
                  ))}
                </span>
              </div>
            )
          })
        ) : (
          [0, 1, 2].map((i) => (
            <div className="line" key={i} style={{ visibility: settings.liveEngine ? 'visible' : 'hidden' }}>
              <span className="skeleton" style={{ width: 42, height: 20 }} />
              <span className="skeleton" style={{ width: 150 + i * 30, height: 12 }} />
            </div>
          ))
        )}
        {!settings.liveEngine && !stored && !over && <div className="line-note">Live engine is off.</div>}
      </div>
      </>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 16 }}>
        {an ? (
          <EvalGraph
            wins={props.wins}
            evalLabels={props.evalLabels}
            analysis={an.plies}
            ply={branch ? branch.root : ply}
            height={120}
            iconSize={13}
            showCursor
            onSelect={(p) => st.goto(p)}
          />
        ) : null}
      </div>

      <div className="move-nav">
        <button className="key icon-btn jump" disabled={!canBack} onClick={() => (branch ? st.exitBranch() : st.goto(0))} aria-label="First move">
          <JumpFirst size={18} />
        </button>
        <button className="key icon-btn grow" disabled={!canBack} onClick={() => st.step(-1)} aria-label="Previous move">
          <ChevronLeft size={20} />
        </button>
        <button className="key btn cta-next" data-tone={canNext ? 'primary' : undefined} disabled={!canNext} onClick={() => st.step(1)}>
          Next <ArrowRight size={16} />
        </button>
        <button className="key icon-btn grow" disabled={!canNext} onClick={() => st.step(1)} aria-label="Next move">
          <ChevronRight size={20} />
        </button>
        <button
          className="key icon-btn jump"
          disabled={!canNext}
          onClick={() => (branch ? st.set({ branch: { ...branch, pos: branch.moves.length } }) : st.goto(plies.length))}
          aria-label="Last move"
        >
          <JumpLast size={18} />
        </button>
      </div>
    </div>
  )
}

