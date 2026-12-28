import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import type { GameRecord } from '../lib/types'
import { analysisSummary, recentGames, saveGame, type AnalysisSummary } from '../lib/db'
import { gameFromPgn, parsePgn } from '../lib/chess'
import { DEMO_ID, demoGame } from '../lib/demo'
import { CoachAvatar } from '../components/CoachAvatar'
import { ConnectForm, moveCount, openingFromPgn } from './GamesPage'
import { MiniBoard } from '../components/MiniBoard'
import { APP_NAME } from '../components/Shell'
import { gamesUrl, useSettings } from '../lib/store'
import { pickedThisSession } from '../lib/players'

function GameCard({ g, sum }: { g: GameRecord; sum?: AnalysisSummary }) {
  const plies = parsePgn(g.pgn).plies
  const fen = plies.length ? plies[plies.length - 1].fenAfter : undefined
  return (
    <Link to={`/games/${g.id}`} className="recent-card">
      {fen && <MiniBoard fen={fen} size={88} />}
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
        <span style={{ fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {g.white.name} vs {g.black.name}
        </span>
        <span style={{ fontSize: 13.5, color: 'var(--inkMeta)' }}>
          {g.result} · {moveCount(g.pgn)} moves
        </span>
        <span style={{ fontSize: 13.5, color: 'var(--inkDim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{openingFromPgn(g.pgn)}</span>
        {sum && (
          <span className="num" style={{ fontSize: 13.5, color: 'var(--amberText)' }}>
            {sum.accuracy.w.toFixed(1)} · {sum.accuracy.b.toFixed(1)}
          </span>
        )}
      </span>
    </Link>
  )
}

export function PgnImport() {
  const navigate = useNavigate()
  const [pgn, setPgn] = useState('')
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        setError(null)
        try {
          const text = pgn.trim()
          const g = gameFromPgn(text)
          if (!parsePgn(text).plies.length) throw new Error('No moves found in this PGN.')
          await saveGame(g)
          navigate(`/games/${g.id}`)
        } catch (err) {
          setError((err as Error).message || 'This PGN could not be read.')
        }
      }}
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <textarea className="input" rows={7} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder={'[Event "Casual game"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 ...'} aria-label="PGN" spellCheck={false} />
      {error && <span style={{ color: 'var(--danger)', fontSize: 14.5 }}>{error}</span>}
      <button className="key btn" data-tone="primary" type="submit" disabled={!pgn.trim()} style={{ alignSelf: 'flex-start' }}>
        Review this game
      </button>
    </form>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // short share link: /?username=<name>[&site=lichess] opens that player's games
  const shared = params.get('username')?.trim()
  const sharedSite = params.get('site') === 'lichess' ? 'lichess' : 'chesscom'
  const askWho = useSettings((s) => s.askWho)
  const [recent, setRecent] = useState<GameRecord[]>([])
  const [sums, setSums] = useState<Record<string, AnalysisSummary | undefined>>({})
  useEffect(() => {
    if (shared) navigate(gamesUrl({ site: sharedSite, username: shared }), { replace: true, state: { pick: true } })
  }, [shared, sharedSite, navigate])
  useEffect(() => {
    document.title = `${APP_NAME} – Free Chess Game Review`
    ;(async () => {
      const list = (await recentGames(12)).filter((g) => g.id !== 'board')
      setRecent(list)
      const out: Record<string, AnalysisSummary | undefined> = {}
      for (const g of list) out[g.id] = await analysisSummary(g.id)
      setSums(out)
    })()
  }, [])
  const demo = demoGame()
  if (shared) return null
  if (askWho && !pickedThisSession()) return <Navigate to="/players" replace />
  return (
    <div className="page">
      <div className="page-inner">
        <div className="hero">
          <CoachAvatar size={120} />
          <div>
            <h1 className="hero-title">Free chess game review</h1>
            <p className="hero-sub">Accuracy, brilliant moves, blunders and a coach that explains every move. Stockfish 19 runs right in your browser.</p>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Review your games</div>
          <ConnectForm />
        </div>
        <div className="card">
          <div className="card-title">Or paste a PGN</div>
          <PgnImport />
        </div>
        <div className="card">
          <div className="card-title">{recent.length ? 'Recent reviews' : 'Try it on a sample game'}</div>
          <div className="recent-grid">
            {(recent.length ? recent : [demo]).map((g) => (
              <GameCard key={g.id} g={g} sum={sums[g.id]} />
            ))}
            {recent.length > 0 && !recent.some((g) => g.id === DEMO_ID) && <GameCard g={demo} />}
          </div>
        </div>
      </div>
    </div>
  )
}

export function ImportPage() {
  useEffect(() => {
    document.title = `Import PGN | ${APP_NAME}`
  }, [])
  return (
    <div className="page">
      <div className="page-inner">
        <div className="coach-row" style={{ marginBottom: 18 }}>
          <CoachAvatar size={96} />
          <div className="balloon">
            <span className="balloon-tail" />
            <p>Paste any game in PGN format, from any site or over-the-board, and I will review it.</p>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Import PGN</div>
          <PgnImport />
        </div>
      </div>
    </div>
  )
}

export function AnalysisBoardPage() {
  const navigate = useNavigate()
  useEffect(() => {
    ;(async () => {
      const params = new URLSearchParams(window.location.search)
      const fen = params.get('fen')
      const headers = ['[Event "Analysis board"]', '[White "White"]', '[Black "Black"]', '[Result "*"]']
      if (fen) headers.push('[SetUp "1"]', `[FEN "${fen}"]`)
      const pgn = headers.join('\n') + '\n\n*'
      const g = gameFromPgn(pgn, { id: 'board', source: 'pgn' })
      await saveGame(g)
      navigate('/games/board?move=0', { replace: true })
    })()
  }, [navigate])
  return null
}
