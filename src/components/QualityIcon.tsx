import type { Quality } from '../lib/types'
import { QUALITY_TITLE } from '../lib/store'

export const QUALITY_COLOR: Record<Quality, string> = {
  brilliant: '#26c2a3',
  very_good: '#658ba7',
  best: '#6e8a45',
  excellent: '#7e9a4c',
  good: '#97b06a',
  theoretical: '#ab7a42',
  inaccuracy: '#eac069',
  mistake: '#d88c39',
  miss: '#ef7a6c',
  blunder: '#b8433b',
  forced: '#97b45e',
}

/** Text color used for counts and labels: brighter than the icons, set per theme in base.css. */
export const QUALITY_INK: Record<Quality, string> = {
  brilliant: 'var(--q-brilliant)',
  very_good: 'var(--q-very_good)',
  best: 'var(--q-best)',
  excellent: 'var(--q-excellent)',
  good: 'var(--q-good)',
  theoretical: 'var(--q-theoretical)',
  inaccuracy: 'var(--q-inaccuracy)',
  mistake: 'var(--q-mistake)',
  miss: 'var(--q-miss)',
  blunder: 'var(--q-blunder)',
  forced: 'var(--q-forced)',
}

/* scalloped "wax seal" outline in a 64x64 box */
const SEAL = (() => {
  const n = 15
  const steps = n * 10
  const pts: string[] = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const r = 29 + 1.7 * Math.cos(n * t)
    pts.push(`${(32 + r * Math.cos(t)).toFixed(2)},${(32 + r * Math.sin(t)).toFixed(2)}`)
  }
  return 'M' + pts.join('L') + 'Z'
})()

function mix(hex: string, other: string, amount: number): string {
  const a = parseInt(hex.slice(1), 16)
  const b = parseInt(other.slice(1), 16)
  const ch = (x: number, s: number) => (x >> s) & 255
  const m = (s: number) => Math.round(ch(a, s) * (1 - amount) + ch(b, s) * amount)
  return '#' + ((m(16) << 16) | (m(8) << 8) | m(0)).toString(16).padStart(6, '0')
}

const QUALITIES = Object.keys(QUALITY_COLOR) as Quality[]

/** Gradients shared by every icon; render once near the app root. */
export function QualityDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {QUALITIES.map((q) => {
          const c = QUALITY_COLOR[q]
          return (
            <radialGradient key={q} id={`qg-${q}`} cx="38%" cy="32%" r="75%">
              <stop offset="0%" stopColor={mix(c, '#ffffff', 0.32)} />
              <stop offset="55%" stopColor={c} />
              <stop offset="100%" stopColor={mix(c, '#000000', 0.32)} />
            </radialGradient>
          )
        })}
      </defs>
    </svg>
  )
}

const INK = '#fbf6ea'
const SHADE = 'rgba(0,0,0,0.28)'

function Glyph({ q }: { q: Quality }) {
  const text = (t: string, size = 33, dx = 0) => (
    <>
      <text x={32 + dx + 1.2} y={34.4} fontSize={size} fill={SHADE} textAnchor="middle" dominantBaseline="central" fontWeight={800} fontFamily="Onest, Arial, sans-serif" letterSpacing="-2">
        {t}
      </text>
      <text x={32 + dx} y={33} fontSize={size} fill={INK} textAnchor="middle" dominantBaseline="central" fontWeight={800} fontFamily="Onest, Arial, sans-serif" letterSpacing="-2">
        {t}
      </text>
    </>
  )
  const path = (d: string, extra: Record<string, unknown> = {}) => (
    <>
      <path d={d} transform="translate(1.2 1.4)" fill={SHADE} stroke={SHADE} {...extra} />
      <path d={d} fill={INK} stroke={INK} {...extra} />
    </>
  )
  switch (q) {
    case 'brilliant':
      return text('!!', 32, -1)
    case 'very_good':
      return text('!', 34)
    case 'inaccuracy':
      return text('?!', 30, -1)
    case 'mistake':
      return text('?', 34)
    case 'blunder':
      return text('??', 30, -1)
    case 'best':
      return path('M32 15.5l4.6 10.2 11.1 1.1-8.4 7.4 2.5 10.9L32 39.4l-9.8 5.7 2.5-10.9-8.4-7.4 11.1-1.1z', { strokeWidth: 1.5, strokeLinejoin: 'round' })
    case 'excellent':
      return path('M20 35l12-11 12 11M20 45l12-11 12 11', { fill: 'none', strokeWidth: 5.2, strokeLinecap: 'round', strokeLinejoin: 'round' })
    case 'good':
      return path('M20.5 33.5l8 8 15-16', { fill: 'none', strokeWidth: 5.6, strokeLinecap: 'round', strokeLinejoin: 'round' })
    case 'theoretical':
      return path(
        'M17 22.5c5-2.2 10-2.2 14 .8v20.4c-4-3-9-3-14-.8zM47 22.5c-5-2.2-10-2.2-14 .8v20.4c4-3 9-3 14-.8z',
        { strokeWidth: 1.6, strokeLinejoin: 'round' },
      )
    case 'miss':
      return path('M22.5 22.5l19 19M41.5 22.5l-19 19', { fill: 'none', strokeWidth: 5.6, strokeLinecap: 'round' })
    case 'forced':
      return path('M19 32h22M33.5 23.5L42 32l-8.5 8.5', { fill: 'none', strokeWidth: 5.4, strokeLinecap: 'round', strokeLinejoin: 'round' })
  }
}

export function QualityIcon({ q, size = 16, title }: { q: Quality; size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title ?? QUALITY_TITLE[q]} style={{ flex: '0 0 auto' }}>
      <path d={SEAL} fill={`url(#qg-${q})`} />
      <path d={SEAL} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="21.5" fill="none" stroke="rgba(0,0,0,0.13)" strokeWidth="2.2" />
      <circle cx="32" cy="32" r="22.6" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.9" />
      <Glyph q={q} />
    </svg>
  )
}
