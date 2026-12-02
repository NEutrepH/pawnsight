import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useChallenge, type ChallengeSpec } from '../lib/challenge'
import { puzzleDelta, useMyProgress } from '../lib/progress'
import { markStreakToday, useSettings } from '../lib/store'
import { SIDE_FR, THEME_FR, turnOf } from '../learn/fr'
import { APP_NAME } from '../components/Shell'
import { LearnBoard } from '../components/learn/LearnBoard'
import { CoachSays } from '../components/learn/CoachSays'
import { Bulb, ChevronRight, Eye, Fire } from '../components/Icons'

/** Puzzles come one at a time from lichess (free puzzle database, CC0). */
interface ApiPuzzle {
  game: { id: string }
  puzzle: { id: string; rating: number; plays: number; solution: string[]; themes: string[]; fen: string; lastMove: string; initialPly: number }
}

const THEMES = [
  'mix',
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'doubleCheck',
  'hangingPiece',
  'capturingDefender',
  'deflection',
  'attraction',
  'trappedPiece',
  'defensiveMove',
  'backRankMate',
  'smotheredMate',
  'kingsideAttack',
  'sacrifice',
  'opening',
  'endgame',
  'pawnEndgame',
  'rookEndgame',
] as const
type Theme = (typeof THEMES)[number]
const LEVELS = ['auto', 'easiest', 'easier', 'normal', 'harder'] as const
type Level = (typeof LEVELS)[number]
const LEVEL_FR: Record<Level, string> = { auto: 'À mon niveau', easiest: 'Très facile', easier: 'Facile', normal: 'Normal', harder: 'Difficile' }
const SKIP_THEMES = new Set(['short', 'long', 'veryLong', 'oneMove', 'master', 'masterVsMaster', 'superGM', 'advantage', 'crushing', 'equality', 'middlegame'])

function autoLevel(rating: number): Exclude<Level, 'auto'> {
  if (rating < 1150) return 'easiest'
  if (rating < 1400) return 'easier'
  if (rating < 1700) return 'normal'
  return 'harder'
}

async function fetchPuzzle(theme: Theme, level: Exclude<Level, 'auto'>): Promise<ApiPuzzle> {
  const q = new URLSearchParams({ difficulty: level })
  if (theme !== 'mix') q.set('angle', theme)
  const r = await fetch(`https://lichess.org/api/puzzle/next?${q}`, { headers: { Accept: 'application/json' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return (await r.json()) as ApiPuzzle
}

function readPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null
    return v && allowed.includes(v) ? v : fallback
  } catch {
    return fallback
  }
}
function writePref(key: string, v: string) {
  try {
    localStorage.setItem(key, v)
  } catch {
    /* storage blocked: the choice simply isn't remembered */
  }
}

export function PuzzlesPage() {
  const { progress, update } = useMyProgress()
  const account = useSettings((s) => s.account)
  const stats = progress.puzzles
  const [params] = useSearchParams()
  const asked = params.get('theme') as Theme | null
  const [theme, setTheme] = useState<Theme>(() => (asked && THEMES.includes(asked) ? asked : readPref('pawnsight-puzzle-theme', THEMES, 'mix')))
  const [level, setLevel] = useState<Level>(() => readPref('pawnsight-puzzle-level', LEVELS, 'auto'))
  const [cur, setCur] = useState<ApiPuzzle | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [outcome, setOutcome] = useState<{ ok: boolean; delta: number } | null>(null)
  const recorded = useRef(false)
  const prefetch = useRef<{ key: string; promise: Promise<ApiPuzzle> } | null>(null)

  const effLevel = level === 'auto' ? autoLevel(stats.rating) : level
  const filterKey = `${theme}:${effLevel}`

  useEffect(() => {
    document.title = `Puzzles | ${APP_NAME}`
  }, [])

  const load = useCallback(
    async (fresh: boolean) => {
      setLoading(true)
      setError(false)
      setOutcome(null)
      recorded.current = false
      try {
        const pre = prefetch.current
        const p = !fresh && pre && pre.key === filterKey ? await pre.promise : await fetchPuzzle(theme, effLevel)
        setCur(p)
        const next = fetchPuzzle(theme, effLevel)
        next.catch(() => {
          if (prefetch.current?.promise === next) prefetch.current = null
        })
        prefetch.current = { key: filterKey, promise: next }
      } catch {
        prefetch.current = null
        setError(true)
      } finally {
        setLoading(false)
      }
    },
    [theme, effLevel, filterKey],
  )

  // new filters: a new puzzle
  const lastFilters = useRef('')
  useEffect(() => {
    if (lastFilters.current === `${theme}:${level}`) return
    lastFilters.current = `${theme}:${level}`
    void load(true)
  }, [theme, level, load])

  const spec = useMemo<ChallengeSpec | null>(
    () => (cur ? { id: cur.puzzle.id, fen: cur.puzzle.fen, line: cur.puzzle.solution, mateOk: true, lastMove: cur.puzzle.lastMove } : null),
    [cur],
  )

  const record = (ok: boolean) => {
    if (recorded.current || !cur) return
    recorded.current = true
    const delta = puzzleDelta(stats, cur.puzzle.rating, ok)
    update((p) => {
      const s = p.puzzles
      const streak = ok ? s.streak + 1 : 0
      return {
        ...p,
        puzzles: {
          rating: s.rating + delta,
          played: s.played + 1,
          solved: s.solved + (ok ? 1 : 0),
          streak,
          best: Math.max(s.best, streak),
          recent: [{ id: cur.puzzle.id, rating: cur.puzzle.rating, ok, delta, at: Date.now() }, ...s.recent].slice(0, 30),
        },
      }
    })
    if (ok) markStreakToday()
    setOutcome({ ok, delta })
  }

  const ch = useChallenge(spec, { onDone: (r) => record(r.mistakes === 0 && !r.hinted && !r.revealed), replyDelay: 420 })

  // first mistake, hint or solution: the puzzle counts as failed (you can keep looking)
  useEffect(() => {
    if (ch.mistakes > 0 || ch.hinted || ch.revealed) record(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch.mistakes, ch.hinted, ch.revealed])

  const side = cur ? turnOf(cur.puzzle.fen) : 'w'
  const done = ch.status === 'done'
  let say = 'Je cherche un puzzle…'
  let mood: 'happy' | 'sad' | 'wow' = 'happy'
  if (error) {
    say = 'Impossible de charger un puzzle. Vérifie ta connexion, puis réessaie.'
    mood = 'sad'
  } else if (cur && !loading) {
    if (done && outcome?.ok) {
      say = `Résolu ! **+${outcome.delta}** points.`
      mood = 'wow'
    } else if (done) {
      say = ch.revealed ? 'Voilà la solution. Regarde bien le motif, puis passe au suivant.' : 'Trouvé ! Il ne compte pas cette fois, mais le motif est dans ta tête.'
    } else if (ch.status === 'wrong') {
      say = 'Ce n’est pas ça. Le puzzle compte comme raté, mais tu peux continuer à chercher.'
      mood = 'sad'
    } else if (ch.step > 0) {
      say = 'Bien ! Continue, il reste un coup à trouver.'
    } else {
      say = `Trouve le meilleur coup pour les **${SIDE_FR[side]}**.${cur.puzzle.solution.length > 2 ? ' Il y a une suite de coups à trouver.' : ''}`
    }
  }

  const themes = cur?.puzzle.themes.filter((t) => !SKIP_THEMES.has(t)).map((t) => THEME_FR[t] ?? t) ?? []

  return (
    <div className="page learn-page">
      <div className="learn-stage">
        <div className="learn-main">
          <div className="learn-topline">
            <span className="pz-title">Puzzles</span>
            {cur && !loading && <span className="learn-muted">À toi : {SIDE_FR[side]}</span>}
          </div>
          {cur ? (
            <LearnBoard fen={ch.fen} orientation={side} interactive={!loading && ch.status === 'play'} onMove={ch.onMove} last={ch.last} hint={ch.hintSquare} />
          ) : (
            <div className="learn-board pz-empty">
              {error ? (
                <button className="key btn" onClick={() => void load(true)}>
                  Réessayer
                </button>
              ) : (
                <span className="spinner">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
          )}
        </div>

        <aside className="card learn-panel">
          <div className="pz-stats">
            <div className="pz-rating">
              <small>Classement puzzles{account ? ` de ${account.username}` : ''}</small>
              <b>{stats.rating}</b>
              {outcome && (
                <span className="pz-delta" data-sign={outcome.delta >= 0 ? '+' : '-'}>
                  {outcome.delta >= 0 ? `+${outcome.delta}` : outcome.delta}
                </span>
              )}
            </div>
            <div className="pz-mini">
              <span title="Puzzles réussis d’affilée">
                <Fire size={14} /> {stats.streak}
              </span>
              <span>
                {stats.solved}/{stats.played} réussis
              </span>
            </div>
            {stats.recent.length > 0 && (
              <div className="pz-recent" aria-label="Derniers puzzles">
                {stats.recent.slice(0, 12).map((r) => (
                  <i key={r.id + r.at} data-ok={r.ok ? 1 : 0} title={`${r.rating} · ${r.ok ? 'réussi' : 'raté'} (${r.delta >= 0 ? '+' : ''}${r.delta})`} />
                ))}
              </div>
            )}
          </div>

          <CoachSays text={say} mood={mood} size={64} />

          <div className="learn-actions">
            {cur && !loading && !done && (
              <>
                <button className="key btn" data-size="sm" onClick={ch.hint} disabled={ch.status !== 'play'}>
                  <Bulb size={14} /> Indice
                </button>
                <button className="key btn" data-size="sm" onClick={ch.reveal} disabled={ch.status !== 'play'}>
                  <Eye size={14} /> Solution
                </button>
              </>
            )}
            {(done || outcome || error) && (
              <button className="key btn learn-next" data-tone="primary" onClick={() => void load(false)} disabled={loading}>
                Puzzle suivant <ChevronRight size={15} />
              </button>
            )}
          </div>

          {cur && (done || outcome) && (
            <p className="pz-meta">
              Puzzle classé {cur.puzzle.rating}
              {themes.length ? ` · ${themes.join(', ')}` : ''} ·{' '}
              <a href={`https://lichess.org/training/${cur.puzzle.id}`} target="_blank" rel="noreferrer">
                voir sur lichess
              </a>
            </p>
          )}

          <h3 className="learn-h3">Thème</h3>
          <div className="pz-chips">
            {THEMES.map((t) => (
              <button
                key={t}
                className="key radio-key"
                data-state={theme === t ? 'selected' : undefined}
                onClick={() => {
                  setTheme(t)
                  writePref('pawnsight-puzzle-theme', t)
                }}
              >
                {THEME_FR[t]}
              </button>
            ))}
          </div>
          <h3 className="learn-h3">Difficulté</h3>
          <div className="pz-chips">
            {LEVELS.map((l) => (
              <button
                key={l}
                className="key radio-key"
                data-state={level === l ? 'selected' : undefined}
                onClick={() => {
                  setLevel(l)
                  writePref('pawnsight-puzzle-level', l)
                }}
              >
                {LEVEL_FR[l]}
              </button>
            ))}
          </div>
          <p className="learn-muted pz-credit">Puzzles tirés de la base libre de lichess.org. Ton classement reste sur cet appareil.</p>
        </aside>
      </div>
    </div>
  )
}
