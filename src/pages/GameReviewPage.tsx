import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import type { Color, GameRecord } from '../lib/types'
import { currentFen, useReview, type Tab } from '../lib/review'
import { BOARD_THEMES, PIECE_SETS, markStreakToday, useSettings, type Account } from '../lib/store'
import { parsePgn, sideToMove } from '../lib/chess'
import { analyzeGame, evalScore } from '../lib/analysis'
import { formatEval, winPercent } from '../lib/accuracy'
import { deleteAnalysis, loadAnalysis, loadGame, saveAnalysis, saveGame, saveSummary } from '../lib/db'
import { DEMO_ID, demoGame } from '../lib/demo'
import { retryMove } from '../lib/retry'
import { useLiveEngine } from '../lib/useLiveEngine'
import { PROFILES } from '../lib/players'
import { Board, type BoardArrow } from '../components/Board'
import { EVAL_COL, EvalBar, MoveStrip, PlayersBar, useBoardSize } from '../components/BoardColumn'
import { PHONE, useMedia } from '../lib/boardSize'
import { ReportTab } from '../components/review/ReportTab'
import { AnalysisTab } from '../components/review/AnalysisTab'
import { InsightsTab } from '../components/review/InsightsTab'
import { SettingsModal } from '../components/SettingsModal'
import { ObjBoard, ObjBulb, ObjGear, ObjReport } from '../components/Icons'

/** Your side: the active player first, then any other player saved on this device. */
function youColor(game: GameRecord, account: Account | undefined, players: Account[]): Color {
  const w = game.white.name.toLowerCase()
  const b = game.black.name.toLowerCase()
  const a = account?.username.toLowerCase()
  if (a === b) return 'b'
  if (a === w) return 'w'
  const known = new Set(players.map((p) => p.username.toLowerCase()))
  return known.has(b) && !known.has(w) ? 'b' : 'w'
}

export function GameReviewPage() {
  const { id = '' } = useParams()
  const [search, setSearch] = useSearchParams()
  const st = useReview()
  const settings = useSettings()
  const [colEl, setColEl] = useState<HTMLDivElement | null>(null)
  const size = useBoardSize(colEl)
  const phone = useMedia(PHONE)
  const [showSettings, setShowSettings] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const { game, plies, analysis: an, ply, branch, tab, retry } = st

  const runAnalysis = useCallback(async (g: GameRecord) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const total = parsePgn(g.pgn).plies.length + 1
    useReview.getState().set({ progress: { done: 0, total }, error: undefined })
    try {
      const result = await analyzeGame(g.pgn, {
        signal: ctrl.signal,
        onProgress: (p) => {
          if (abortRef.current === ctrl && useReview.getState().game?.id === g.id) useReview.getState().set({ progress: p })
        },
      })
      await saveAnalysis(g.id, result)
      await saveSummary(g.id, { accuracy: { w: result.white.accuracy, b: result.black.accuracy } })
      if (abortRef.current !== ctrl || useReview.getState().game?.id !== g.id) return
      useReview.getState().set({ analysis: result, progress: undefined })
      markStreakToday()
    } catch (e) {
      if (abortRef.current !== ctrl || useReview.getState().game?.id !== g.id) return
      const aborted = (e as Error).name === 'AbortError'
      useReview.getState().set({ progress: undefined, error: aborted ? 'Analysis stopped. Use Recompute analysis in the settings to run it again.' : `Analysis failed: ${(e as Error).message}` })
    }
  }, [])

  // load the game, then its analysis (or analyse it)
  useEffect(() => {
    let alive = true
    ;(async () => {
      let g: GameRecord | undefined = id === DEMO_ID ? demoGame() : await loadGame(id)
      if (!alive) return
      if (!g) {
        useReview.setState({ game: undefined, plies: [], error: 'Game not found on this device.' })
        return
      }
      if (id === DEMO_ID) await saveGame(g)
      const { plies, startFen } = parsePgn(g.pgn)
      const mv = search.get('move')
      const start = mv != null && Number.isFinite(Number(mv)) ? Math.max(0, Math.min(plies.length, Number(mv))) : plies.length
      useReview.getState().reset(g, plies, startFen, start)
      useReview.getState().set({ tab: plies.length ? 'report' : 'analysis', flipped: false })
      document.title = `${g.white.name} vs ${g.black.name}: Chess Game Analysis | Pawnsight`
      const saved = await loadAnalysis(g.id)
      if (!alive) return
      if (saved) {
        useReview.getState().set({ analysis: saved })
        markStreakToday()
      } else {
        g = { ...g }
        void runAnalysis(g)
      }
    })()
    return () => {
      alive = false
      abortRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // keep ?move= in sync
  useEffect(() => {
    if (!game) return
    const cur = search.get('move')
    if (cur !== String(ply)) setSearch({ move: String(ply) }, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ply, game])

  // keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      const s = useReview.getState()
      if (e.key === 'ArrowLeft') s.step(-1)
      else if (e.key === 'ArrowRight') s.step(1)
      else if (e.key === 'Home' || e.key === 'ArrowUp') s.goto(0)
      else if (e.key === 'End' || e.key === 'ArrowDown') s.goto(s.plies.length)
      else if (e.key === 'f' && !e.metaKey && !e.ctrlKey) s.set({ flipped: !s.flipped })
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => setHint(false), [retry?.i, retry?.status])

  const you = game ? youColor(game, settings.account, [...PROFILES.map((p) => p.account), ...settings.recentAccounts]) : 'w'
  const orientation: Color = (you === 'b') !== st.flipped ? 'b' : 'w'
  const fen = currentFen(st)

  const fens = useMemo(() => [st.startFen, ...plies.map((p) => p.fenAfter)], [plies, st.startFen])
  const wins = useMemo(() => (an ? an.evals.map((e, i) => winPercent(evalScore(e, fens[i]))) : []), [an, fens])
  const evalLabels = useMemo(() => (an ? an.evals.map((e, i) => formatEval(evalScore(e, fens[i]), 1)) : []), [an, fens])

  const liveOn = settings.liveEngine && tab === 'analysis' && !st.progress && !retry
  const live = useLiveEngine(fen, liveOn, settings.engineDepth, 3, settings.threatArrows)

  // board decorations
  const chess = useMemo(() => {
    try {
      return new Chess(fen)
    } catch {
      return null
    }
  }, [fen])
  let check: { square: string; mate: boolean } | undefined
  if (chess?.inCheck()) {
    const color = sideToMove(fen)
    const king = chess.findPiece({ type: 'k', color })[0]
    if (king) check = { square: king, mate: chess.isCheckmate() }
  }
  let lastMove: { from: string; to: string; quality?: import('../lib/types').Quality } | undefined
  let badge: { square: string; quality: import('../lib/types').Quality } | undefined
  if (branch && branch.pos > 0) {
    const m = branch.moves[branch.pos - 1]
    lastMove = { from: m.uci.slice(0, 2), to: m.uci.slice(2, 4) }
  } else if (!branch && ply > 0) {
    const p = plies[ply - 1]
    const q = an?.plies[ply - 1]?.quality
    lastMove = { from: p.from, to: p.to, quality: q }
    if (q) badge = { square: p.to, quality: q }
  } else if (branch && branch.root > 0 && branch.pos === 0) {
    const p = plies[branch.root - 1]
    lastMove = { from: p.from, to: p.to, quality: an?.plies[branch.root - 1]?.quality }
  }

  const arrows: BoardArrow[] = []
  if (tab === 'analysis' && !retry) {
    const best = settings.liveEngine ? live.lines[0]?.pv[0] : !branch ? an?.evals[ply]?.lines[0]?.pv[0] : undefined
    if (settings.showBest && best) arrows.push({ from: best.slice(0, 2), to: best.slice(2, 4), kind: 'best' })
    if (settings.threatArrows && live.threat) arrows.push({ from: live.threat.slice(0, 2), to: live.threat.slice(2, 4), kind: 'threat' })
  }
  if (retry?.status === 'shown' && an) {
    const a = an.plies[retry.list[retry.i] - 1]
    if (a.bestUci) arrows.push({ from: a.bestUci.slice(0, 2), to: a.bestUci.slice(2, 4), kind: 'best' })
  }
  const hintSquare = retry && hint && an ? an.plies[retry.list[retry.i] - 1]?.bestUci?.slice(0, 2) : undefined

  // eval bar
  let barScore = undefined as import('../lib/types').Score | undefined
  if (branch) barScore = settings.liveEngine && live.lines[0] ? live.lines[0].score : undefined
  else if (an) barScore = evalScore(an.evals[ply], fen)
  else if (live.lines[0]) barScore = live.lines[0].score
  if (!barScore && chess?.isCheckmate()) barScore = { result: sideToMove(fen) === 'w' ? '0-1' : '1-0' }

  const onBoardMove = (uci: string) => {
    if (retry && (retry.status === 'asking' || retry.status === 'wrong')) {
      void retryMove(uci)
      return
    }
    if (retry) return
    st.playUci(uci)
    if (tab !== 'analysis') st.set({ tab: 'analysis' })
  }

  const share = async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(`${url}\n\n${game?.pgn ?? ''}`)
      setToast('Link and PGN copied to the clipboard')
    } catch {
      setToast(url)
    }
    setTimeout(() => setToast(null), 2400)
  }

  if (!game) {
    return (
      <div className="stage" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        {st.error ? (
          <>
            <p style={{ color: 'var(--inkMeta)' }}>{st.error}</p>
            <Link to="/games" className="key btn" data-tone="primary">
              Back to games
            </Link>
          </>
        ) : (
          <span className="spinner">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
    )
  }

  const theme = BOARD_THEMES[settings.boardTheme]
  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'report', label: 'Report', icon: <ObjReport /> },
    { id: 'analysis', label: 'Analysis', icon: <ObjBoard /> },
    { id: 'insights', label: 'Insights', icon: <ObjBulb /> },
  ]

  return (
    <div className="stage">
      <h1 className="sr-only">
        {game.white.name} vs {game.black.name} – Chess Game Analysis
      </h1>
      <div className="board-col" ref={setColEl}>
        <div className="board-stack" style={{ width: phone ? size : size + EVAL_COL, ['--evalCol' as string]: phone ? '0px' : `${EVAL_COL}px` }}>
          <div className="board-line">
            <PlayersBar game={game} plies={plies} ply={branch ? branch.root : ply} />
          </div>
          {phone && <EvalBar score={barScore} height={size} flipped={orientation === 'b'} across />}
          <div className="board-row">
            {!phone && <EvalBar score={barScore} height={size} flipped={orientation === 'b'} />}
            <div
              className="board-wrap"
              data-in-branch={branch ? 1 : 0}
              style={{ width: size, height: size, ['--sq-light' as string]: theme.light, ['--sq-dark' as string]: theme.dark }}
            >
              <Board
                fen={fen}
                orientation={orientation}
                size={size}
                pieceFile={PIECE_SETS[settings.pieceSet].file}
                lastMove={lastMove}
                check={check}
                badge={badge}
                arrows={arrows}
                hint={hintSquare}
                interactive={!(retry && retry.status === 'checking')}
                animate={settings.animations}
                onMove={onBoardMove}
              />
            </div>
          </div>
          <div className="board-line">
            <MoveStrip
              plies={plies}
              analysis={an?.plies}
              ply={ply}
              branch={branch}
              onGoto={(p) => st.goto(p)}
              onStep={(d) => st.step(d)}
              onBranchPos={(pos) => branch && st.set({ branch: { ...branch, pos } })}
              onExitBranch={st.exitBranch}
              width={size}
            />
          </div>
        </div>
      </div>

      <div className="panel-col">
        <section className="panel">
          <div className="panel-tabs">
            <div className="tabs" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  className="key tab"
                  data-state={tab === t.id ? 'selected' : undefined}
                  onClick={() => st.set({ tab: t.id })}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
            <button className="key tab-gear" aria-label="Settings" onClick={() => setShowSettings(true)}>
              <ObjGear />
            </button>
          </div>
          <div className="panel-body">
            {tab === 'report' && (
              <ReportTab game={game} plies={plies} analysis={an} wins={wins} evalLabels={evalLabels} you={you} onCancel={() => abortRef.current?.abort()} />
            )}
            {tab === 'analysis' && (
              <AnalysisTab plies={plies} analysis={an} wins={wins} evalLabels={evalLabels} you={you} live={live} hint={hint} onHint={() => setHint((h) => !h)} />
            )}
            {tab === 'insights' && <InsightsTab game={game} plies={plies} analysis={an} you={you} />}
          </div>
        </section>
      </div>

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onFlip={() => st.set({ flipped: !st.flipped })}
          canRecompute={!st.progress}
          onRecompute={async () => {
            setShowSettings(false)
            await deleteAnalysis(game.id)
            st.set({ analysis: undefined, tab: 'report', retry: null })
            void runAnalysis(game)
          }}
          onShare={share}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
