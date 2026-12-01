import { playerKey, samePlayer, useSettings, type Account } from './store'

export interface Profile {
  account: Account
  /** piece of the board sprite shown on the player's medal */
  piece: 'wk' | 'wn'
  tone: 'gold' | 'teal'
}

/** The two people this site is for, offered on the "Who's playing?" screen. */
export const PROFILES: Profile[] = [
  { account: { site: 'chesscom', username: 'Homere25' }, piece: 'wk', tone: 'gold' },
  { account: { site: 'chesscom', username: 'phneutree' }, piece: 'wn', tone: 'teal' },
]

export function profileOf(a?: Account): Profile | undefined {
  return a ? PROFILES.find((p) => samePlayer(p.account, a)) : undefined
}

const PICKED = 'pawnsight-picked'

/** True once someone said who is playing since the app was opened. */
export function pickedThisSession(): boolean {
  try {
    return sessionStorage.getItem(PICKED) === '1'
  } catch {
    // storage blocked: never trap the visitor on the players screen
    return true
  }
}

export function markPicked(): void {
  try {
    sessionStorage.setItem(PICKED, '1')
  } catch {
    /* storage blocked: the screen just won't be remembered */
  }
}

/** Make a player the active one on this device. */
export function choosePlayer(a: Account): void {
  const s = useSettings.getState()
  s.set({ account: a, recentAccounts: [a, ...s.recentAccounts.filter((x) => !samePlayer(x, a))].slice(0, 5) })
  // the day streak kept before players existed goes to the first player chosen on this device
  if (s.streakDays.length && !Object.keys(s.streaks).length) s.set({ streaks: { [playerKey(a)]: s.streakDays }, streakDays: [] })
  markPicked()
}
