import { PIECE_SETS, useSettings, type Account } from '../lib/store'
import { asset } from '../lib/base'
import { profileOf } from '../lib/players'
import { User } from './Icons'

/** Round badge of a player: their piece on their colour for the two profiles, a plain figure otherwise. */
export function PlayerMedal({ account, size = 32 }: { account?: Account; size?: number }) {
  const pieceFile = useSettings((s) => PIECE_SETS[s.pieceSet].file)
  const p = profileOf(account)
  return (
    <span className="medal" data-tone={p?.tone ?? 'plain'} style={{ width: size, height: size }} aria-hidden>
      {p ? (
        <svg className="medal-piece" viewBox="0 0 40 40">
          <use href={`${asset(`vendor/cm/${pieceFile}`)}#${p.piece}`} />
        </svg>
      ) : (
        <User size={Math.round(size * 0.46)} />
      )}
    </span>
  )
}
