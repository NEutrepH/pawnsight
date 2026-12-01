/** The coach: a frog with a headband and a whistle (original artwork for this app). */
export function CoachAvatar({ size = 96, mood = 'happy' }: { size?: number; mood?: 'happy' | 'sad' | 'wow' }) {
  return (
    <svg className="coach-svg" width={size} height={size} viewBox="0 0 96 96" aria-label="Coach" role="img">
      <style>{`
        .coach-svg .blink { transform-origin: 0 31px; animation: coach-blink 5.2s infinite; }
        .coach-svg .bob { animation: coach-bob 3.6s ease-in-out infinite; transform-origin: 48px 80px; }
        @keyframes coach-blink { 0%, 92%, 100% { transform: scaleY(1) } 95% { transform: scaleY(0.1) } }
        @keyframes coach-bob { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-1.5px) } }
        @media (prefers-reduced-motion: reduce) { .coach-svg .blink, .coach-svg .bob { animation: none } }
      `}</style>
      {/* body */}
      <path d="M18 96c1-14 13-23 30-23s29 9 30 23z" fill="#3f8f2c" />
      <path d="M24 96c1.5-10 11-16.5 24-16.5S70.5 86 72 96z" fill="#57ad3b" />
      {/* lanyard + whistle */}
      <path d="M36 76c3 7 7 11 12 13M60 76c-3 7-7 11-12 13" stroke="#fbbf24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="42" y="87" width="12" height="7" rx="3.5" fill="#c9ced6" />
      <rect x="51" y="88.5" width="6" height="4" rx="1.5" fill="#9aa1ab" />
      <circle cx="46" cy="90.5" r="1.6" fill="#6b7280" />
      <g className="bob">
        {/* head */}
        <ellipse cx="48" cy="54" rx="33" ry="23" fill="#3f8f2c" />
        <ellipse cx="48" cy="52.5" rx="31.5" ry="21.5" fill="#6cc04a" />
        <ellipse cx="40" cy="44" rx="16" ry="6" fill="#86d464" opacity="0.6" />
        {/* eyes */}
        <circle cx="31" cy="31" r="13" fill="#3f8f2c" />
        <circle cx="65" cy="31" r="13" fill="#3f8f2c" />
        <circle cx="31" cy="30" r="11.8" fill="#6cc04a" />
        <circle cx="65" cy="30" r="11.8" fill="#6cc04a" />
        <g className="blink">
          <circle cx="31" cy="31" r="8.6" fill="#fff" />
          <circle cx="65" cy="31" r="8.6" fill="#fff" />
          <circle cx={mood === 'wow' ? 31 : 33} cy="32" r={mood === 'wow' ? 5 : 4.4} fill="#1f2328" />
          <circle cx={mood === 'wow' ? 65 : 63} cy="32" r={mood === 'wow' ? 5 : 4.4} fill="#1f2328" />
          <circle cx="34.6" cy="29.6" r="1.5" fill="#fff" />
          <circle cx="64.6" cy="29.6" r="1.5" fill="#fff" />
        </g>
        {/* headband */}
        <path d="M16.5 44.5c19-6.5 44-6.5 63 0l-1.2 5.2c-18.5-5.8-42.1-5.8-60.6 0z" fill="#fbbf24" />
        <path d="M17.2 47.6c18.8-6 42.8-6 61.6 0l-.5 2.1c-18.5-5.8-42.1-5.8-60.6 0z" fill="#d99a0e" />
        <circle cx="76" cy="46.5" r="2.6" fill="#f59e0b" />
        {/* cheeks */}
        <ellipse cx="26" cy="60" rx="5.2" ry="3.2" fill="#f2a0a0" opacity="0.75" />
        <ellipse cx="70" cy="60" rx="5.2" ry="3.2" fill="#f2a0a0" opacity="0.75" />
        {/* nostrils */}
        <circle cx="44" cy="54" r="1.1" fill="#2f6d20" />
        <circle cx="52" cy="54" r="1.1" fill="#2f6d20" />
        {/* mouth */}
        {mood === 'sad' ? (
          <path d="M37 67c7-5 15-5 22 0" stroke="#2f6d20" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        ) : mood === 'wow' ? (
          <ellipse cx="48" cy="64" rx="4.5" ry="5" fill="#2f6d20" />
        ) : (
          <>
            <path d="M34 60.5c8 8 20 8 28 0" stroke="#2f6d20" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M40 64.5c5 2.6 11 2.6 16 0-2 3.5-5 5-8 5s-6-1.5-8-5z" fill="#e5736f" />
          </>
        )}
      </g>
    </svg>
  )
}
