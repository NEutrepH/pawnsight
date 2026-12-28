import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Quality } from './types'

export type BoardTheme = 'brightblue' | 'green' | 'grey' | 'blue' | 'lightwood' | 'darkwood' | 'darkblue'
export type PieceSet = 'staunty' | 'standard'
export type NamePreset = 'fun' | 'common' | 'custom'

export const BOARD_THEMES: Record<BoardTheme, { name: string; light: string; dark: string }> = {
  // the default: mid-tone squares, so that both colours of pieces stand out
  brightblue: { name: 'Bright Blue', light: '#e9eef7', dark: '#6c8dbd' },
  green: { name: 'Green', light: '#eeeed2', dark: '#769656' },
  grey: { name: 'Grey', light: '#efefef', dark: '#b0b0b0' },
  blue: { name: 'Blue', light: '#e8ebef', dark: '#4b7399' },
  lightwood: { name: 'Light Wood', light: '#e9c18a', dark: '#b38b5d' },
  darkwood: { name: 'Dark Wood', light: '#d9b38c', dark: '#7d512e' },
  darkblue: { name: 'Dark Blue', light: '#e0e0e8', dark: '#3c465a' },
}

/** Outlined sprites made by tools/outline-pieces.mjs (paths inside public/). */
export const PIECE_SETS: Record<PieceSet, { name: string; file: string }> = {
  staunty: { name: 'Staunty', file: 'pieces/staunty.svg' },
  standard: { name: 'Standard', file: 'pieces/standard.svg' },
}

export const QUALITY_ORDER: Quality[] = [
  'brilliant',
  'very_good',
  'best',
  'excellent',
  'good',
  'theoretical',
  'inaccuracy',
  'mistake',
  'miss',
  'blunder',
]

export const NAME_PRESETS: Record<Exclude<NamePreset, 'custom'>, Record<Quality, string>> = {
  fun: {
    brilliant: 'Sigma',
    very_good: 'Awesome',
    best: 'Best',
    excellent: 'Nice',
    good: 'Ok',
    theoretical: 'Theoretical',
    inaccuracy: 'Strange',
    mistake: 'Bad',
    miss: 'Miss',
    blunder: 'Clown',
    forced: 'Forced',
  },
  common: {
    brilliant: 'Brilliant',
    very_good: 'Great',
    best: 'Best',
    excellent: 'Excellent',
    good: 'Good',
    theoretical: 'Book',
    inaccuracy: 'Inaccuracy',
    mistake: 'Mistake',
    miss: 'Miss',
    blunder: 'Blunder',
    forced: 'Forced',
  },
}

/** Accessible full names (used for alt text), whatever the preset. */
export const QUALITY_TITLE: Record<Quality, string> = {
  brilliant: 'Brilliant Move',
  very_good: 'Very Good Move',
  best: 'Best Move',
  excellent: 'Excellent Move',
  good: 'Good Move',
  theoretical: 'Theoretical Move',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  miss: 'Miss',
  blunder: 'Blunder',
  forced: 'Forced Move',
}

export interface Account {
  site: 'chesscom' | 'lichess'
  username: string
}

/** Games page of a player. */
export function gamesUrl(a: Account): string {
  return `/games?username=${encodeURIComponent(a.username)}${a.site === 'lichess' ? '&site=lichess' : ''}`
}

export function samePlayer(a: Account, b: Account): boolean {
  return a.site === b.site && a.username.toLowerCase() === b.username.toLowerCase()
}

/** Storage key for whatever belongs to one player (day streak, lessons…). */
export function playerKey(a?: Account): string {
  return a ? `${a.site}:${a.username.toLowerCase()}` : 'guest'
}

export interface PlayerInfo {
  elo?: number
  speed?: string
}

export interface Settings {
  theme: 'dark' | 'light'
  navCollapsed: boolean
  boardTheme: BoardTheme
  pieceSet: PieceSet
  namePreset: NamePreset
  customNames: Partial<Record<Quality, string>>
  liveEngine: boolean
  showBest: boolean
  engineDepth: 20 | 25 | 30
  animations: boolean
  threatArrows: boolean
  muted: boolean
  account?: Account
  recentAccounts: Account[]
  /** show the "Who's playing?" screen when the app is opened */
  askWho: boolean
  /** ISO dates (YYYY-MM-DD) on which a game was reviewed, per player (see playerKey) */
  streaks: Record<string, string[]>
  /** last rating seen for a player, shown on the "Who's playing?" screen */
  playerInfo: Record<string, PlayerInfo>
  /** streak kept before players existed; it goes to the first player who uses the site */
  streakDays: string[]
  set: (patch: Partial<Omit<Settings, 'set'>>) => void
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      theme: 'dark',
      navCollapsed: false,
      boardTheme: 'brightblue',
      pieceSet: 'staunty',
      namePreset: 'fun',
      customNames: {},
      liveEngine: true,
      showBest: true,
      engineDepth: 20,
      animations: true,
      threatArrows: false,
      muted: false,
      account: undefined,
      recentAccounts: [],
      askWho: true,
      streaks: {},
      playerInfo: {},
      streakDays: [],
      set: (patch) => set(patch),
    }),
    {
      name: 'pawnsight-settings',
      version: 2,
      // version 2 made the default board brighter: devices still on the old default follow
      migrate: (saved, version) => {
        const s = saved as Settings
        return version < 2 && s.boardTheme === 'darkblue' ? { ...s, boardTheme: 'brightblue' } : s
      },
    },
  ),
)

export function qualityNames(s: Pick<Settings, 'namePreset' | 'customNames'>): Record<Quality, string> {
  if (s.namePreset === 'custom') return { ...NAME_PRESETS.fun, ...s.customNames }
  return NAME_PRESETS[s.namePreset] ?? NAME_PRESETS.fun
}

export function useQualityNames(): Record<Quality, string> {
  const namePreset = useSettings((s) => s.namePreset)
  const customNames = useSettings((s) => s.customNames)
  return qualityNames({ namePreset, customNames })
}

export function todayIso(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const NO_DAYS: string[] = []

/** Days on which the active player (or a guest) reviewed a game. */
export function daysFor(s: Pick<Settings, 'account' | 'streaks' | 'streakDays'>): string[] {
  if (!s.account) return s.streakDays
  const own = s.streaks[playerKey(s.account)]
  if (own) return own
  // the streak kept before players existed belongs to the first player who uses the site
  return Object.keys(s.streaks).length ? NO_DAYS : s.streakDays
}

export function useStreakDays(): string[] {
  return useSettings(daysFor)
}

export function markStreakToday() {
  const s = useSettings.getState()
  const t = todayIso()
  const days = daysFor(s)
  if (days.includes(t)) return
  const next = [...days, t].slice(-400)
  if (!s.account) s.set({ streakDays: next })
  else s.set({ streaks: { ...s.streaks, [playerKey(s.account)]: next }, ...(days === s.streakDays ? { streakDays: [] } : {}) })
}

export function streakCount(days: string[]): number {
  const set = new Set(days)
  let n = 0
  const d = new Date()
  // today not done yet doesn't break the streak
  if (!set.has(todayIso(d))) d.setDate(d.getDate() - 1)
  while (set.has(todayIso(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
