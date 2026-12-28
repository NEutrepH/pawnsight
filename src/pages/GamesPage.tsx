import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { GameRecord } from '../lib/types'
import { fetchGames, outcomeFor } from '../lib/sources'
import { analysisSummary, saveGame, type AnalysisSummary } from '../lib/db'
import { speedLabel, timeControlLabel } from '../lib/chess'
import { gamesUrl, playerKey, samePlayer, useSettings, type Account } from '../lib/store'
import { markPicked, profileOf } from '../lib/players'
import { CoachAvatar } from '../components/CoachAvatar'
import { PlayerMedal } from '../components/PlayerMedal'
import { ChevronDown, Filter, ObjLesson, ObjOpening, ObjPuzzle, Plus, Refresh } from '../components/Icons'
import { LINE_LEARNED, useMyProgress } from '../lib/progress'
import { ALL_LESSONS } from '../learn/lessons'

const cache = new Map<string, { at: number; games: GameRecord[] }>()

export function openingFromPgn(pgn: string): string {
  const op = /\[Opening "([^"]+)"\]/.exec(pgn)
  if (op) return op[1]
  const url = /\[ECOUrl "[^"]*\/openings\/([^"]+)"\]/.exec(pgn)
  if (url) {
    return decodeURIComponent(url[1])
      .replace(/\.{3}.*$/, '')
      .replace(/-\d+\..*$/, '')
      .replace(/-/g, ' ')
      .replace(/\bQueens\b/g, "Queen's")
      .replace(/\bKings\b/g, "King's")
  }
  return ''
}

export function moveCount(pgn: string): number {
  const body = pgn.replace(/\[[^\]]*\]/g, '').replace(/\{[^}]*\}/g, '')
  const nums = body.match(/(\d+)\.(?!\.)/g)
  return nums ? Number(nums[nums.length - 1].replace('.', '')) : 0
}

function dayLabel(t?: number): string {
  if (!t) return 'Earlier'
  const d = new Date(t)
  const today = new Date()
  const y = new Date()
  y.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === y.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function ConnectForm({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate()
  const account = useSettings((s) => s.account)
  const [site, setSite] = useState<Account['site']>(account?.site ?? 'chesscom')
  const [name, setName] = useState(account?.username ?? '')
  return (
    <form
      className="connect"
      onSubmit={(e) => {
        e.preventDefault()
        const u = name.trim()
        if (!u) return
        navigate(gamesUrl({ site, username: u }), { state: { pick: true } })
      }}
    >
      <div className="radio-row">
        <button type="button" className="key radio-key" data-state={site === 'chesscom' ? 'selected' : undefined} onClick={() => setSite('chesscom')}>
          chess.com
        </button>
        <button type="button" className="key radio-key" data-state={site === 'lichess' ? 'selected' : undefined} onClick={() => setSite('lichess')}>
          lichess
        </button>
      </div>
      <div className="connect-row" data-compact={compact ? 1 : 0}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={site === 'lichess' ? 'lichess username' : 'chess.com username'} aria-label="Username" autoComplete="off" spellCheck={false} />
        <button className="key btn" data-tone="primary" type="submit">
          Get my games
        </button>
      </div>
    </form>
  )
}

export function GamesPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const loc = useLocation()
  const settings = useSettings()
  const { progress } = useMyProgress()
  const lessonsDone = ALL_LESSONS.filter((x) => progress.lessons[x.lesson.id]?.done).length
  const linesLearned = Object.values(progress.lines).filter((l) => l.clean >= LINE_LEARNED).length
  const username = params.get('username')?.trim() ?? ''
  const site = (params.get('site') === 'lichess' ? 'lichess' : 'chesscom') as Account['site']
  const [games, setGames] = useState<GameRecord[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [summaries, setSummaries] = useState<Record<string, AnalysisSummary | undefined>>({})
  const [filter, setFilter] = useState<'all' | 'Bullet' | 'Blitz' | 'Rapid' | 'Classical'>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [menu, setMenu] = useState(false)

  const load = async (force = false) => {
    if (!username) return
    const key = `${site}:${username.toLowerCase()}`
    const hit = cache.get(key)
    if (hit && !force && Date.now() - hit.at < 5 * 60_000) {
      setGames(hit.games)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const list = await fetchGames(site, username)
      cache.set(key, { at: Date.now(), games: list })
      setGames(list)
      const first = list[0]
      const mine = first ? (first.white.name.toLowerCase() === username.toLowerCase() ? first.white : first.black) : undefined
      const acc = { site, username: mine?.name ?? username }
      const s = useSettings.getState()
      // once one of the two players is active, opening someone else's games is just browsing
      const pick = (loc.state as { pick?: boolean } | null)?.pick === true
      if (pick || !profileOf(s.account)) {
        s.set({ account: acc, recentAccounts: [acc, ...s.recentAccounts.filter((a) => !samePlayer(a, acc))].slice(0, 5) })
        if (pick) markPicked()
      }
      if (first && mine?.elo) s.set({ playerInfo: { ...s.playerInfo, [playerKey(acc)]: { elo: mine.elo, speed: speedLabel(first.timeControl) } } })
    } catch (e) {
      setError((e as Error).message === 'Player not found' ? `No ${site === 'lichess' ? 'lichess' : 'chess.com'} player called “${username}”.` : `Could not load games: ${(e as Error).message}`)
      setGames([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setGames(null)
    void load()
    document.title = 'My Chess Games – Game Library | Pawnsight'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, site])

  useEffect(() => {
    if (!games) return
    let alive = true
    ;(async () => {
      const out: Record<string, AnalysisSummary | undefined> = {}
      for (const g of games.slice(0, 60)) out[g.id] = await analysisSummary(g.id)
      if (alive) setSummaries(out)
    })()
    return () => {
      alive = false
    }
  }, [games])

  const shown = useMemo(() => (games ?? []).filter((g) => filter === 'all' || speedLabel(g.timeControl) === filter), [games, filter])
  const groups = useMemo(() => {
    const m = new Map<string, GameRecord[]>()
    for (const g of shown) {
      const k = dayLabel(g.endTime)
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(g)
    }
    return [...m.entries()]
  }, [shown])

  const me = games?.[0] ? (games[0].white.name.toLowerCase() === username.toLowerCase() ? games[0].white : games[0].black) : null
  const lastTen = (games ?? []).slice(0, 10)

  const open = async (g: GameRecord) => {
    await saveGame(g)
    navigate(`/games/${g.id}`)
  }

  if (!username) {
    return (
      <div className="page">
        <div className="page-inner">
          <div className="coach-row" style={{ marginBottom: 18 }}>
            <CoachAvatar size={96} />
            <div className="balloon">
              <span className="balloon-tail" />
              <p>Type your username and I will pull your latest games. Pick one and I review it move by move.</p>
            </div>
          </div>
          <div className="card">
            <ConnectForm />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-inner">
        <div className="coach-row" style={{ marginBottom: 18 }}>
          <CoachAvatar size={96} />
          <div className="balloon">
            <span className="balloon-tail" />
            <p>
              {loading
                ? `Fetching the latest games of ${username}…`
                : games?.length
                  ? 'Pick a game. Reviews run on your device with Stockfish 19 and stay saved here.'
                  : 'No games to show yet.'}
            </p>
          </div>
        </div>

        <div className="acct-card-wrap">
          <button className="acct-card" onClick={() => setMenu(!menu)} aria-expanded={menu}>
            {profileOf({ site, username }) ? (
              <PlayerMedal account={{ site, username }} size={36} />
            ) : (
              <span className="rt-ava" style={{ width: 36, height: 36, fontSize: 16, borderRadius: 8 }}>
                {username.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
              <span style={{ fontWeight: 700, fontSize: 16 }}>{me?.name ?? username}</span>
              <span style={{ fontSize: 13.5, color: 'var(--inkMeta)' }}>
                {site === 'lichess' ? 'lichess' : 'chess.com'}
                {games?.[0] ? ` · ${speedLabel(games[0].timeControl)} ${me?.elo ?? ''}` : ''}
              </span>
            </span>
            <ChevronDown size={18} style={{ marginLeft: 'auto', color: 'var(--inkMeta)' }} />
          </button>
          {menu && (
            <div className="acct-menu" role="menu">
              {settings.recentAccounts.map((a) => (
                <Link
                  key={a.site + a.username}
                  role="menuitem"
                  to={gamesUrl(a)}
                  state={{ pick: true }}
                  onClick={() => setMenu(false)}
                >
                  {a.username} <span style={{ color: 'var(--inkDim)', fontSize: 13.5 }}>{a.site === 'lichess' ? 'lichess' : 'chess.com'}</span>
                </Link>
              ))}
              <div className="nav-rule" />
              <div style={{ padding: 8 }}>
                <ConnectForm compact />
              </div>
            </div>
          )}
        </div>

        <nav className="learn-tiles" aria-label="Apprendre">
          <Link to="/lessons" className="learn-tile">
            <ObjLesson size={28} />
            <span>
              <b>Leçons</b>
              <small>
                {lessonsDone}/{ALL_LESSONS.length} faites
              </small>
            </span>
          </Link>
          <Link to="/openings" className="learn-tile">
            <ObjOpening size={28} />
            <span>
              <b>Ouvertures</b>
              <small>{linesLearned ? `${linesLearned} maîtrisée${linesLearned > 1 ? 's' : ''}` : 'Blancs et Noirs'}</small>
            </span>
          </Link>
          <Link to="/puzzles" className="learn-tile">
            <ObjPuzzle size={28} />
            <span>
              <b>Puzzles</b>
              <small>{progress.puzzles.played ? `Classement ${progress.puzzles.rating}` : 'À ton niveau'}</small>
            </span>
          </Link>
        </nav>

        {lastTen.length > 0 && (
          <div className="results-strip" aria-label="Recent results">
            {lastTen.map((g) => (
              <span key={g.id} data-r={outcomeFor(g, username)} title={`${g.white.name} vs ${g.black.name} ${g.result}`} />
            ))}
          </div>
        )}

        <div className="games-actions">
          <button className="key btn" onClick={() => load(true)} disabled={loading}>
            <Refresh size={15} /> Refresh
          </button>
          <Link className="key btn" to="/import">
            <Plus size={15} /> Import more games
          </Link>
          <button className="key btn" onClick={() => setShowFilters(!showFilters)} data-state={showFilters ? 'selected' : undefined}>
            <Filter size={14} /> Filters
          </button>
        </div>
        {showFilters && (
          <div className="radio-row" style={{ margin: '-4px 0 14px' }}>
            {(['all', 'Bullet', 'Blitz', 'Rapid', 'Classical'] as const).map((f) => (
              <button key={f} className="key radio-key" data-state={filter === f ? 'selected' : undefined} onClick={() => setFilter(f)}>
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
        )}

        {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
        {loading && !games?.length && (
          <div className="card" style={{ display: 'flex', justifyContent: 'center', padding: 30 }}>
            <span className="spinner">
              <i />
              <i />
              <i />
            </span>
          </div>
        )}

        {groups.map(([day, list]) => {
          const w = list.filter((g) => outcomeFor(g, username) === 'win').length
          const l = list.filter((g) => outcomeFor(g, username) === 'loss').length
          return (
            <section className="card games-group" key={day}>
              <header className="games-head">
                <span>{day}</span>
                <span className="read num" style={{ marginLeft: 'auto' }}>
                  {w}W | {l}L
                </span>
              </header>
              {list.map((g) => {
                const meWhite = g.white.name.toLowerCase() === username.toLowerCase()
                const opp = meWhite ? g.black : g.white
                const res = outcomeFor(g, username)
                const sum = summaries[g.id]
                const acc = sum ? (meWhite ? sum.accuracy.w : sum.accuracy.b) : undefined
                return (
                  <button key={g.id} className="game-row" data-r={res} onClick={() => open(g)} aria-label={`${res === 'win' ? 'Won' : res === 'loss' ? 'Lost' : 'Drew'} vs ${opp.name}`}>
                    <span className="game-side" title={meWhite ? 'You played white' : 'You played black'} data-color={meWhite ? 'w' : 'b'} />
                    <span className="game-ava">{opp.name.slice(0, 1).toUpperCase()}</span>
                    <span className="game-main">
                      <span className="game-opp">
                        {opp.name} {opp.elo && <span className="num" style={{ color: 'var(--inkMeta)', fontSize: 13.5 }}>{opp.elo}</span>}
                      </span>
                      <span className="game-meta">
                        <span>{timeControlLabel(g.timeControl) || speedLabel(g.timeControl)}</span>
                        {openingFromPgn(g.pgn) && <span className="game-op">{openingFromPgn(g.pgn)}</span>}
                        <span>{moveCount(g.pgn)} moves</span>
                      </span>
                    </span>
                    {acc != null ? (
                      <span className="rt-read" style={{ width: 64, height: 32, fontSize: 15 }}>
                        {acc.toFixed(2)}
                      </span>
                    ) : (
                      <span className="key btn" data-size="sm" data-depth="4">
                        Analyze
                      </span>
                    )}
                  </button>
                )
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}
