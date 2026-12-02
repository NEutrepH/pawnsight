import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }

const base = (size: number, p: P) => ({
  width: size,
  height: size,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
})

export const ChevronRight = ({ size = 16, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M9 6l6 6-6 6" strokeWidth={2.6} />
  </svg>
)
export const ChevronLeft = ({ size = 16, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M15 6l-6 6 6 6" strokeWidth={2.6} />
  </svg>
)
export const ChevronDown = ({ size = 16, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M6 9l6 6 6-6" strokeWidth={2.4} />
  </svg>
)
export const ChevronsLeft = ({ size = 18, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M12 6l-6 6 6 6M19 6l-6 6 6 6" strokeWidth={2.6} />
  </svg>
)
export const JumpFirst = ({ size = 18, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M12 6l-6 6 6 6M19 6l-6 6 6 6" strokeWidth={2.6} />
  </svg>
)
export const JumpLast = ({ size = 18, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M5 6l6 6-6 6M12 6l6 6-6 6" strokeWidth={2.6} />
  </svg>
)
export const ArrowRight = ({ size = 16, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M4 12h15M13 6l6 6-6 6" strokeWidth={2.6} />
  </svg>
)
export const ArrowLeft = ({ size = 16, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M20 12H5M11 6l-6 6 6 6" strokeWidth={2.6} />
  </svg>
)
export const Close = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M6 6l12 12M18 6L6 18" strokeWidth={3} />
  </svg>
)
export const Bolt = ({ size = 17, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M13.5 2L4 13.5h6.5L9.5 22 20 9.5h-6.6z" fill="currentColor" />
  </svg>
)
export const Crown = ({ size = 16, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M3 8l4.5 4L12 4l4.5 8L21 8l-2 11H5z" fill="currentColor" />
  </svg>
)
export const Flag = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M5 21V4h11l-1.5 4L16 12H7v9z" fill="currentColor" />
  </svg>
)
export const Search = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <circle cx="10.5" cy="10.5" r="6" strokeWidth={3} />
    <path d="M15 15l5 5" strokeWidth={3.2} />
  </svg>
)
export const Pencil = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M4 20l1-4.5L15.5 5 19 8.5 8.5 19zM16.8 3.7l1.4-1.4 3.5 3.5-1.4 1.4z" fill="currentColor" />
  </svg>
)
export const Flip = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" strokeWidth={2.4} />
  </svg>
)
export const Volume = ({ size = 15, muted, ...p }: P & { muted?: boolean }) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none" />
    {muted ? <path d="M16 9l5 6M21 9l-5 6" strokeWidth={2.4} /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" strokeWidth={2.2} />}
  </svg>
)
export const Refresh = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M20 11a8 8 0 1 0-2.3 6.3" strokeWidth={2.6} />
    <path d="M20 4v7h-7" strokeWidth={2.6} />
  </svg>
)
export const Share = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <circle cx="18" cy="5.5" r="2.6" fill="currentColor" />
    <circle cx="6" cy="12" r="2.6" fill="currentColor" />
    <circle cx="18" cy="18.5" r="2.6" fill="currentColor" />
    <path d="M8.3 10.8l7.4-4M8.3 13.2l7.4 4" strokeWidth={2.2} />
  </svg>
)
export const Help = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <circle cx="12" cy="12" r="9.5" strokeWidth={2} />
    <path d="M9.5 9.5a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.2-2.5 3.9" strokeWidth={2.2} />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" strokeWidth={1.4} />
  </svg>
)
export const Lock = ({ size = 12, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z" fill="currentColor" />
  </svg>
)
export const Moon = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor" />
  </svg>
)
export const Sun = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" />
    <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" strokeWidth={2.2} />
  </svg>
)
export const Plus = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M12 5v14M5 12h14" strokeWidth={3} />
  </svg>
)
export const Filter = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M3 5h18l-7 8v6l-4 2v-8z" fill="currentColor" />
  </svg>
)
export const User = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <circle cx="12" cy="8" r="4.5" fill="currentColor" />
    <path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z" fill="currentColor" />
  </svg>
)
export const Users = ({ size = 15, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, { strokeWidth: 2.2, ...p })}>
    <circle cx="9" cy="8.2" r="3.4" />
    <path d="M2.9 19.6c.6-3.5 3-5.5 6.1-5.5s5.5 2 6.1 5.5" />
    <path d="M15.8 5a3.3 3.3 0 0 1 0 6.4M17.4 14.4c2 .6 3.3 2.4 3.7 5.2" />
  </svg>
)
export const Fire = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 0 2 1 3 2 3 0-3-1-5 1-9z" fill="currentColor" />
  </svg>
)
export const Undo = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M9 14L4 9l5-5" strokeWidth={2.6} />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" strokeWidth={2.6} />
  </svg>
)
export const Bulb = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden {...p}>
    <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM9 19h6v1.5a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 20.5z" fill="currentColor" />
  </svg>
)
export const Eye = ({ size = 14, ...p }: P) => (
  <svg viewBox="0 0 24 24" {...base(size, p)}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" strokeWidth={2.2} />
    <circle cx="12" cy="12" r="3" fill="currentColor" />
  </svg>
)

/* ------------------------------------------------------------------
   Colourful "clay" style object icons (navigation, tabs)
   ------------------------------------------------------------------ */

export const ObjHome = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path d="M5 15.5L16 6l11 9.5v10.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#f3e6cf" />
    <path d="M5 26h22v.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#d9c7a6" />
    <path d="M3 16.2L16 5l13 11.2-1.8 2.1L16 8.6 4.8 18.3z" fill="#5b8def" />
    <path d="M3 16.2L16 5l13 11.2-1 1.2L16 7.1 4 17.4z" fill="#7aa6ff" />
    <rect x="13" y="18.5" width="6" height="9.5" rx="1.2" fill="#c77a3c" />
    <circle cx="17.4" cy="23.5" r="0.7" fill="#f3e6cf" />
  </svg>
)

export const ObjReport = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <rect x="4" y="25" width="24" height="3.5" rx="1.5" fill="#5a5a5a" />
    <rect x="6" y="16" width="5.5" height="10" rx="1.5" fill="#f59e0b" />
    <rect x="6" y="16" width="2.4" height="10" rx="1.2" fill="#fbbf24" />
    <rect x="13.3" y="10" width="5.5" height="16" rx="1.5" fill="#2e9e8f" />
    <rect x="13.3" y="10" width="2.4" height="16" rx="1.2" fill="#3fc1ae" />
    <rect x="20.6" y="5" width="5.5" height="21" rx="1.5" fill="#5f8f3e" />
    <rect x="20.6" y="5" width="2.4" height="21" rx="1.2" fill="#7db356" />
  </svg>
)

export const ObjTrain = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <rect x="9" y="14.5" width="14" height="3" rx="1.5" fill="#b8b8b8" />
    <rect x="4" y="10" width="4.5" height="12" rx="1.8" fill="#e25b4f" />
    <rect x="23.5" y="10" width="4.5" height="12" rx="1.8" fill="#e25b4f" />
    <rect x="1.8" y="12.5" width="3" height="7" rx="1.2" fill="#b13f36" />
    <rect x="27.2" y="12.5" width="3" height="7" rx="1.2" fill="#b13f36" />
    <rect x="5" y="10.8" width="1.5" height="10.4" rx="0.75" fill="#f28b80" />
    <rect x="24.5" y="10.8" width="1.5" height="10.4" rx="0.75" fill="#f28b80" />
  </svg>
)

export const ObjTools = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path d="M20.5 4.5a6.5 6.5 0 0 0-6.2 8.4L5 22.2a2.6 2.6 0 0 0 3.7 3.7l9.3-9.3A6.5 6.5 0 0 0 27 10.7l-3.8 3.8-4.3-1.1-1.1-4.3L21.6 5.3a6.6 6.6 0 0 0-1.1-.8z" fill="#3fb8a6" />
    <path d="M14.3 12.9L5 22.2a2.6 2.6 0 0 0 .6 4.1l10.6-10.6z" fill="#2a8f81" />
    <circle cx="7.1" cy="24.1" r="1.1" fill="#d7f3ee" />
  </svg>
)

export const ObjPuzzle = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path d="M6 9h6a3 3 0 1 1 6 0h6v6a3 3 0 1 1 0 6v6h-6a3 3 0 1 0-6 0H6v-6a3 3 0 1 0 0-6z" fill="#e47fae" />
    <path d="M6 9h6a3 3 0 0 1 .3-1.3A3 3 0 0 0 9 9H6v6l1-.2z" fill="#f4a6c9" />
    <path d="M24 21v6h-6a3 3 0 0 0-6 0H6v-1.5h5.6a3.2 3.2 0 0 1 6.8 0H22.5V21z" fill="#c45d8d" />
  </svg>
)

export const ObjLesson = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path d="M3.5 8.2c4.3-1.9 8.4-1.6 12.5 1.2v16.4c-4.1-2.6-8.2-2.9-12.5-1.1z" fill="#6cb4ee" />
    <path d="M28.5 8.2c-4.3-1.9-8.4-1.6-12.5 1.2v16.4c4.1-2.6 8.2-2.9 12.5-1.1z" fill="#3d8bd0" />
    <path d="M16 9.4v16.4" stroke="#245f94" strokeWidth="1.3" />
    <path d="M20.5 8.6v7.6l2.1-1.5 2.1 1.5V8.2c-1.4-.2-2.8 0-4.2.4z" fill="#fbbf24" />
  </svg>
)

export const ObjOpening = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path d="M16 27V16M16 16 9 9.5M16 16l7-6.5M16 16V7.5" stroke="#6e8a45" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <circle cx="16" cy="27" r="3" fill="#86a95a" />
    <circle cx="9" cy="8.5" r="3.2" fill="#9fc06a" />
    <circle cx="23" cy="8.5" r="3.2" fill="#9fc06a" />
    <circle cx="16" cy="6" r="3.2" fill="#c3e08f" />
  </svg>
)

export const ObjBoard = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <rect x="4" y="5" width="24" height="22" rx="3" fill="#2a8f81" />
    <rect x="5.5" y="6.5" width="21" height="19" rx="2" fill="#e8f5f2" />
    <path d="M5.5 6.5h5.25v4.75H5.5zM16 6.5h5.25v4.75H16zM10.75 11.25H16V16h-5.25zM21.25 11.25h5.25V16h-5.25zM5.5 16h5.25v4.75H5.5zM16 16h5.25v4.75H16zM10.75 20.75H16v4.75h-5.25zM21.25 20.75h5.25v4.75h-5.25z" fill="#3fb8a6" />
  </svg>
)

export const ObjBulb = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path d="M16 3a9 9 0 0 0-5.2 16.4c.9.7 1.4 1.7 1.4 2.8V23h7.6v-.8c0-1.1.5-2.1 1.4-2.8A9 9 0 0 0 16 3z" fill="#fbbf24" />
    <path d="M12 7.5a6 6 0 0 1 4-1.6" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" fill="none" />
    <rect x="12" y="23" width="8" height="2.5" rx="1" fill="#9ca3af" />
    <rect x="12.5" y="25.5" width="7" height="2.5" rx="1" fill="#6b7280" />
    <rect x="14" y="28" width="4" height="1.8" rx="0.9" fill="#4b5563" />
  </svg>
)

export const ObjGear = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <path
      d="M14 3h4l.7 3.4a10 10 0 0 1 2.6 1.1l2.9-1.9 2.8 2.8-1.9 2.9a10 10 0 0 1 1.1 2.6L29 14v4l-3.4.7a10 10 0 0 1-1.1 2.6l1.9 2.9-2.8 2.8-2.9-1.9a10 10 0 0 1-2.6 1.1L18 29h-4l-.7-3.4a10 10 0 0 1-2.6-1.1l-2.9 1.9-2.8-2.8 1.9-2.9a10 10 0 0 1-1.1-2.6L3 18v-4l3.4-.7a10 10 0 0 1 1.1-2.6L5.6 7.8l2.8-2.8 2.9 1.9a10 10 0 0 1 2.6-1.1z"
      fill="#5b8def"
    />
    <circle cx="16" cy="16" r="5" fill="#dbe7ff" />
    <circle cx="16" cy="16" r="2.6" fill="#3d6fd6" />
  </svg>
)

export const ObjShare = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
    <circle cx="23" cy="8" r="4.5" fill="#fff7e0" />
    <circle cx="9" cy="16" r="4.5" fill="#fff7e0" />
    <circle cx="23" cy="24" r="4.5" fill="#fff7e0" />
    <path d="M12.5 14l7-4M12.5 18l7 4" stroke="#fff7e0" strokeWidth="2.6" />
  </svg>
)

export function PrincipleIcon({ id, size = 32 }: { id: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true }
  switch (id) {
    case 'develop':
      return (
        <svg {...common}>
          <path d="M11 26h12l-1.5-3H12.5z" fill="#8a6d4a" />
          <path d="M13 23c-1-4 0-6.5 2-8.5-2.5.2-4.5-1-4.5-3.5 2 .5 3.5 0 4.5-1.5 2-3 6.5-3 8 1 1.5 4-1 7.5-2 9.5l1 3z" fill="#c9a77c" />
          <circle cx="18" cy="11" r="1" fill="#3b2f22" />
        </svg>
      )
    case 'center':
      return (
        <svg {...common}>
          <rect x="5" y="5" width="22" height="22" rx="3" fill="#3a5a8f" />
          <rect x="11" y="11" width="10" height="10" rx="1.5" fill="#fbbf24" />
          <path d="M16 3v6M16 23v6M3 16h6M23 16h6" stroke="#9ec1ff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'castle':
      return (
        <svg {...common}>
          <path d="M8 27V13h3V9h3v4h4V9h3v4h3v14z" fill="#9aa3ad" />
          <path d="M8 13h16v2H8z" fill="#7b838c" />
          <path d="M14 27v-6a2 2 0 0 1 4 0v6z" fill="#5a3b25" />
        </svg>
      )
    case 'active':
      return (
        <svg {...common}>
          <path d="M5 23l8-8 4 4 10-10" stroke="#10b981" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 8h7v7" stroke="#10b981" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'king':
      return (
        <svg {...common}>
          <path d="M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" fill="#5b8def" />
          <path d="M16 9v12M12 13h8" stroke="#eaf1ff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )
    case 'trade':
      return (
        <svg {...common}>
          <path d="M6 11h17l-4-4M26 21H9l4 4" stroke="#fbbf24" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'file':
      return (
        <svg {...common}>
          <rect x="13" y="3" width="6" height="26" rx="2" fill="#3a3a3a" />
          <path d="M10 26V16h2v-3h2v3h4v-3h2v3h2v10z" fill="#d6d3cc" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="10" cy="12" r="3.5" fill="#cfcfcf" />
          <path d="M6.5 24c0-4 1.5-7 3.5-8 2 1 3.5 4 3.5 8z" fill="#cfcfcf" />
          <circle cx="22" cy="12" r="3.5" fill="#cfcfcf" />
          <path d="M18.5 24c0-4 1.5-7 3.5-8 2 1 3.5 4 3.5 8z" fill="#cfcfcf" />
          <path d="M13 21h6" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
  }
}
