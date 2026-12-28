import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { gamesUrl, samePlayer, streakCount, todayIso, useSettings, useStreakDays, type Account } from '../lib/store'
import { PROFILES, choosePlayer, profileOf } from '../lib/players'
import { PlayerMedal } from './PlayerMedal'
import { TIGHT, useMedia } from '../lib/boardSize'
import { recentGames } from '../lib/db'
import { ChevronRight, ChevronsLeft, Fire, Moon, Sun, User, Users } from './Icons'
import { ObjBoard, ObjHome, ObjLesson, ObjOpening, ObjPuzzle, ObjReport, ObjTools, ObjTrain } from './Icons'
import { QualityDefs } from './QualityIcon'

export const APP_NAME = 'Pawnsight'

export function Logo() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <svg className="nav-logo-mark" width="20" height="28" viewBox="0 0 20 28" aria-hidden>
        <path d="M10 1.5a4.6 4.6 0 0 1 3 8.1l2.1 3.4h-2.4l1.2 8H17l1.6 3.3V27H1.4v-2.7L3 21h3.1l1.2-8H4.9L7 9.6a4.6 4.6 0 0 1 3-8.1z" fill="currentColor" />
      </svg>
      <span className="nav-logo-word">{APP_NAME}</span>
    </span>
  )
}

function StreakWidget() {
  const days = useStreakDays()
  const n = streakCount(days)
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
  const set = new Set(days)
  return (
    <div className="streak" title="Days in a row with a game review, a lesson, a puzzle or an opening run">
      <div className="streak-top">
        <span className="streak-count" data-zero={n === 0 ? 1 : 0}>
          <Fire size={18} />
          {n}
        </span>
        <span className="streak-label">Day streak</span>
      </div>
      <div className="streak-cal">
        {week.map((d, i) => {
          const iso = todayIso(d)
          const future = d > today && iso !== todayIso(today)
          return (
            <span key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span className="streak-day" data-mark={set.has(iso) ? 'trained' : future ? 'future' : 'none'} data-today={iso === todayIso(today) ? 1 : 0}>
                <span className="streak-stud" />
              </span>
              <span className="streak-head">{'MTWTFSS'[i]}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/** Quick switch between the players who used the site on this device (shown from the second one on). */
function PlayerSwitch() {
  const account = useSettings((s) => s.account)
  const recent = useSettings((s) => s.recentAccounts)
  const players = useMemo(() => [...PROFILES.map((p) => p.account), ...recent.filter((a) => !profileOf(a))], [recent])
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
  if (players.length < 2) return null
  const pick = (a: Account) => {
    choosePlayer(a)
    setOpen(false)
    navigate(gamesUrl(a))
  }
  return (
    <div className="player-switch" ref={box}>
      <button
        className="key theme-key"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Switch player"
        title="Switch player"
      >
        <Users size={16} />
      </button>
      {open && (
        <div className="player-menu" role="menu">
          <span className="player-menu-head">Players on this device</span>
          {players.map((a) => {
            const active = !!account && samePlayer(a, account)
            return (
              <button
                key={`${a.site}:${a.username}`}
                className="player-item"
                role="menuitemradio"
                aria-checked={active}
                data-active={active ? 1 : 0}
                onClick={() => pick(a)}
              >
                <PlayerMedal account={a} size={26} />
                <span className="player-name">{a.username}</span>
                <span className="player-site">{a.site === 'lichess' ? 'lichess' : 'chess.com'}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function Shell() {
  const s = useSettings()
  const loc = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState<{ train: boolean; tools: boolean }>({ train: false, tools: false })
  const [mobileOpen, setMobileOpen] = useState(false)
  // pages with a board: in a narrow window the menu folds by itself, so the board gets the room
  const boardPage = /^\/(games\/|lessons\/|openings\/|puzzles)/.test(loc.pathname) || loc.search.includes('tab=explore')
  const autoFold = useMedia(TIGHT) && boardPage
  const [unfolded, setUnfolded] = useState(false)
  const collapsed = autoFold ? !unfolded : s.navCollapsed

  useEffect(() => {
    document.documentElement.dataset.theme = s.theme
  }, [s.theme])
  useEffect(() => {
    setMobileOpen(false)
    setUnfolded(false)
  }, [loc.pathname])

  const inGames = loc.pathname.startsWith('/games')
  const inTools = loc.pathname.startsWith('/analysis') || loc.pathname.startsWith('/import')

  const openReport = async () => {
    const games = await recentGames(1)
    navigate(games[0] ? `/games/${games[0].id}` : '/games')
  }

  const account = s.account
  return (
    <div className="shell" data-collapsed={collapsed ? 1 : 0} data-mobile-open={mobileOpen ? 1 : 0}>
      <QualityDefs />
      <header className="topbar">
        <Link to="/" className="nav-logo" style={{ height: 'auto', padding: 0 }}>
          <Logo />
        </Link>
        <div className="topbar-actions">
          <Link to="/players" className="player-badge" aria-label={account ? `Playing as ${account.username}. Change player` : 'Choose who is playing'}>
            <PlayerMedal account={account} size={36} />
          </Link>
          <button className="key icon-btn" style={{ width: 40, height: 40 }} onClick={() => setMobileOpen(true)} aria-label="Toggle navigation">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
              <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>
      <button
        className="key icon-btn nav-collapse"
        onClick={() => (autoFold ? setUnfolded(!unfolded) : s.set({ navCollapsed: !s.navCollapsed }))}
        aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
      >
        <ChevronsLeft size={18} />
      </button>
      <aside className="nav-rail" aria-label="Primary navigation" onClick={(e) => e.target === e.currentTarget && setMobileOpen(false)}>
        <div className="nav-inner">
          <Link to="/" className="nav-logo">
            <Logo />
          </Link>
          <nav className="nav-list">
            <NavLink to="/" end className="key nav-key" data-in-section={loc.pathname === '/' ? 1 : 0}>
              <ObjHome />
              <span className="nav-key-label">Home</span>
            </NavLink>
            <div className="nav-rule" />
            <button className="key nav-key" onClick={openReport} data-in-section={0}>
              <ObjReport />
              <span className="nav-key-label">Report</span>
            </button>
            <button
              className="key nav-key"
              data-in-section={inGames ? 1 : 0}
              aria-expanded={open.train}
              onClick={() => setOpen((o) => ({ ...o, train: !o.train }))}
            >
              <ObjTrain />
              <span className="nav-key-label">Train</span>
              <ChevronRight className="nav-key-chev" data-open={open.train ? 1 : 0} size={16} />
            </button>
            {open.train && (
              <div className="nav-sub">
                <NavLink to="/games">Game Review</NavLink>
                <NavLink to="/puzzles">Puzzles</NavLink>
                <NavLink to="/openings">Opening Trainer</NavLink>
                <NavLink to="/lessons">Lessons</NavLink>
              </div>
            )}
            <button
              className="key nav-key"
              data-in-section={inTools ? 1 : 0}
              aria-expanded={open.tools}
              onClick={() => setOpen((o) => ({ ...o, tools: !o.tools }))}
            >
              <ObjTools />
              <span className="nav-key-label">Tools</span>
              <ChevronRight className="nav-key-chev" data-open={open.tools ? 1 : 0} size={16} />
            </button>
            {open.tools && (
              <div className="nav-sub">
                <NavLink to="/analysis">Analysis Board</NavLink>
                <NavLink to="/import">Import PGN</NavLink>
              </div>
            )}
            <div className="nav-rule" />
            <NavLink to="/analysis" className="key nav-key" data-in-section={loc.pathname.startsWith('/analysis') ? 1 : 0}>
              <ObjBoard />
              <span className="nav-key-label">Analysis Board</span>
            </NavLink>
            <div className="nav-rule" />
            <NavLink to="/lessons" className="key nav-key" data-in-section={loc.pathname.startsWith('/lessons') ? 1 : 0}>
              <ObjLesson />
              <span className="nav-key-label">Leçons</span>
            </NavLink>
            <NavLink to="/openings" className="key nav-key" data-in-section={loc.pathname.startsWith('/openings') ? 1 : 0}>
              <ObjOpening />
              <span className="nav-key-label">Ouvertures</span>
            </NavLink>
            <NavLink to="/puzzles" className="key nav-key" data-in-section={loc.pathname.startsWith('/puzzles') ? 1 : 0}>
              <ObjPuzzle />
              <span className="nav-key-label">Puzzles</span>
            </NavLink>
          </nav>

          <div className="nav-foot">
            <StreakWidget />
            <Link
              to={account ? gamesUrl(account) : '/'}
              className="key acct-key"
              data-tone="primary"
            >
              <User size={14} />
              <span className="acct-label">{account ? account.username : 'Add your username'}</span>
              <span className="acct-badge">{account ? (account.site === 'lichess' ? 'lichess' : 'chess.com') : 'Free'}</span>
            </Link>
            <div className="foot-row">
              <div className="engine-status" title="Stockfish 19 runs in your browser">
                <span className="live-dot" />
                <span>
                  <b>Stockfish 19</b> local
                </span>
              </div>
              <PlayerSwitch />
              <button
                className="key theme-key"
                onClick={() => s.set({ theme: s.theme === 'dark' ? 'light' : 'dark' })}
                aria-label={s.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {s.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            </div>
          </div>
        </div>
      </aside>
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  )
}

