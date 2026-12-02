import { useEffect, useState } from 'react'
import { games, mastersStats, pct, scoreFor, total, type ExplorerData } from '../../learn/explorer'
import { frSan } from '../../learn/fr'

/** White / draw / Black bar. */
export function Wdl({ white, draws, black }: { white: number; draws: number; black: number }) {
  const t = white + draws + black
  const cell = (n: number, cls: string) => {
    const p = pct(n, t)
    return (
      <i className={cls} style={{ flexGrow: n || 0.0001 }}>
        {p >= 14 ? `${p}%` : ''}
      </i>
    )
  }
  return (
    <span className="wdl" title={`Blancs ${pct(white, t)}% · nulle ${pct(draws, t)}% · Noirs ${pct(black, t)}%`}>
      {cell(white, 'wdl-w')}
      {cell(draws, 'wdl-d')}
      {cell(black, 'wdl-b')}
    </span>
  )
}

/** Moves played by masters in a position, with results; the best-scoring one for `side` is starred. */
export function MastersMoves({ fen, side, onPick, max = 8 }: { fen: string; side: 'w' | 'b'; onPick?: (san: string) => void; max?: number }) {
  const [data, setData] = useState<ExplorerData | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    setData(null)
    setError(false)
    const t = window.setTimeout(() => {
      mastersStats(fen)
        .then((d) => alive && setData(d))
        .catch(() => alive && setError(true))
    }, 120)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [fen])

  if (error) return <p className="learn-muted">Statistiques indisponibles pour le moment (connexion ou service lichess).</p>
  if (!data)
    return (
      <div className="learn-loading">
        <span className="spinner">
          <i />
          <i />
          <i />
        </span>
      </div>
    )
  const all = total(data)
  if (!all) return <p className="learn-muted">Aucune partie de maître dans cette position.</p>
  const moves = data.moves.slice(0, max)
  const solid = moves.filter((m) => total(m) >= Math.max(30, all * 0.02))
  const best = solid.length ? solid.reduce((a, b) => (scoreFor(b, side) > scoreFor(a, side) ? b : a)) : undefined
  return (
    <div className="mm">
      <div className="mm-total">
        <span>{games(all)} parties de maîtres</span>
        <Wdl {...data} />
      </div>
      <table className="mm-table">
        <tbody>
          {moves.map((m) => (
            <tr key={m.uci} data-best={m === best ? 1 : 0} onClick={onPick ? () => onPick(m.san) : undefined} style={onPick ? { cursor: 'pointer' } : undefined}>
              <td className="mm-san">
                {frSan(m.san)}
                {m === best && <span className="mm-star" title={`Meilleur score pour les ${side === 'w' ? 'Blancs' : 'Noirs'}`}>★</span>}
              </td>
              <td className="mm-n">{games(total(m))}</td>
              <td className="mm-bar">
                <Wdl {...m} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {best && (
        <p className="learn-muted mm-note">
          ★ = meilleur score des {side === 'w' ? 'Blancs' : 'Noirs'} chez les maîtres parmi les coups souvent joués ({Math.round(scoreFor(best, side))}%). Ce n’est pas forcément le plus simple à jouer : notre conseil tient compte de ton niveau.
        </p>
      )}
    </div>
  )
}
