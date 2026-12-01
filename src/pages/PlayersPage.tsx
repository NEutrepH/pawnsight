import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { gamesUrl, playerKey, samePlayer, streakCount, useSettings } from '../lib/store'
import { PROFILES, choosePlayer, markPicked, type Profile } from '../lib/players'
import { APP_NAME, Logo } from '../components/Shell'
import { PlayerMedal } from '../components/PlayerMedal'
import { Fire } from '../components/Icons'

/** "Who's playing?": opens the app on the right player's games. */
export function PlayersPage() {
  const navigate = useNavigate()
  const theme = useSettings((s) => s.theme)
  const account = useSettings((s) => s.account)
  const streaks = useSettings((s) => s.streaks)
  const info = useSettings((s) => s.playerInfo)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.title = `Who's playing? | ${APP_NAME}`
  }, [])

  const pick = (p: Profile) => {
    choosePlayer(p.account)
    navigate(gamesUrl(p.account))
  }

  return (
    <main className="who">
      <div className="who-inner">
        <div className="who-logo">
          <Logo />
        </div>
        <h1 className="who-title">Who's playing?</h1>
        <div className="who-grid">
          {PROFILES.map((p) => {
            const key = playerKey(p.account)
            const seen = info[key]
            const streak = streakCount(streaks[key] ?? [])
            const last = !!account && samePlayer(account, p.account)
            return (
              <button key={key} className="key who-card" data-last={last ? 1 : 0} onClick={() => pick(p)}>
                <PlayerMedal account={p.account} size={96} />
                <span className="who-name">{p.account.username}</span>
                <span className="who-meta">
                  {seen?.elo ? `${seen.speed ?? 'Rating'} ${seen.elo}` : 'chess.com'}
                  {streak > 0 && (
                    <span className="who-streak" title={`${streak} day streak`}>
                      <Fire size={13} />
                      {streak}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
        <button
          className="who-other"
          onClick={() => {
            markPicked()
            navigate('/')
          }}
        >
          Someone else
        </button>
      </div>
    </main>
  )
}
