import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { GROUPS, LINES, findLine, linesOfGroup } from '../learn/openings'
import type { OpeningLine } from '../learn/types'
import { SIDE_FR, fensOf, frLine, frSan } from '../learn/fr'
import { useChallenge, playMove, type ChallengeSpec } from '../lib/challenge'
import { LINE_LEARNED, useMyProgress, type LineProgress } from '../lib/progress'
import { loadBook, openingAt } from '../lib/openings'
import { markStreakToday } from '../lib/store'
import { APP_NAME } from '../components/Shell'
import { MiniBoard } from '../components/MiniBoard'
import { LearnBoard } from '../components/learn/LearnBoard'
import { CoachSays } from '../components/learn/CoachSays'
import { MastersMoves } from '../components/learn/Wdl'
import { ArrowLeft, Bulb, ChevronLeft, ChevronRight, Eye, Flip, JumpFirst, JumpLast, Undo } from '../components/Icons'
import { Check } from './LessonsPage'
import { TreeCards, treeState } from './TreePage'
import { treeOfLine } from '../learn/trees'

type Book = Awaited<ReturnType<typeof loadBook>>

function useBook(): Book | null {
  const [book, setBook] = useState<Book | null>(null)
  useEffect(() => {
    let alive = true
    loadBook().then((b) => alive && setBook(b))
    return () => {
      alive = false
    }
  }, [])
  return book
}

function finalFen(line: OpeningLine): string {
  const f = fensOf(line.moves)
  return f[f.length - 1]
}

function LineState({ p }: { p?: LineProgress }) {
  if (!p?.runs) return null
  if (p.clean >= LINE_LEARNED)
    return (
      <span className="op-state" data-learned="1">
        <Check size={12} /> Maîtrisée
      </span>
    )
  return (
    <span className="op-state">
      {p.clean}/{LINE_LEARNED} sans faute
    </span>
  )
}

function OpeningCard({ line, p }: { line: OpeningLine; p?: LineProgress }) {
  return (
    <Link to={`/openings/${line.id}`} className="op-card" data-pick={line.pick ? 1 : 0}>
      <MiniBoard fen={finalFen(line)} orientation={line.side} size={84} />
      <span className="op-card-body">
        {line.pick && <span className="op-badge">Notre conseil</span>}
        <b>{line.name}</b>
        <span className="op-moves">{frLine(line.moves, 8)}</span>
        <span className="op-card-foot">
          <span className="op-level" data-level={line.level}>
            {line.level}
          </span>
          <LineState p={p} />
        </span>
      </span>
    </Link>
  )
}

function BlackGroup({ id }: { id: string }) {
  const group = GROUPS.find((g) => g.id === id)!
  const lines = linesOfGroup(id)
  const pick = lines.find((l) => l.pick)
  const others = lines.filter((l) => !l.pick)
  const { progress } = useMyProgress()
  const [stats, setStats] = useState(false)
  const fen = useMemo(() => fensOf(group.at).at(-1)!, [group.at])
  return (
    <section className="card op-black">
      <div className="op-black-head">
        <span className="op-if">Si les Blancs jouent</span>
        <h2>{group.title}</h2>
        <span className="op-moves">{frLine(group.at)}</span>
      </div>
      {pick && (
        <Link to={`/openings/${pick.id}`} className="op-pick">
          <MiniBoard fen={finalFen(pick)} orientation="b" size={96} />
          <span className="op-pick-body">
            <span className="op-badge">Notre conseil</span>
            <b>{pick.name}</b>
            <span className="op-pick-idea">{pick.idea}</span>
            <span className="op-card-foot">
              <span className="op-level" data-level={pick.level}>
                {pick.level}
              </span>
              <LineState p={progress.lines[pick.id]} />
            </span>
          </span>
          <ChevronRight size={18} />
        </Link>
      )}
      {others.length > 0 && (
        <div className="op-others">
          <span className="op-others-title">Autres bons choix</span>
          {others.map((l) => (
            <Link key={l.id} to={`/openings/${l.id}`} className="op-other">
              <span>
                <b>{l.name}</b>
                <small>{l.idea}</small>
              </span>
              <span className="op-level" data-level={l.level}>
                {l.level}
              </span>
            </Link>
          ))}
        </div>
      )}
      <button className="op-stats-toggle" onClick={() => setStats(!stats)} aria-expanded={stats}>
        {stats ? 'Masquer' : 'Voir'} ce que jouent les maîtres ici
      </button>
      {stats && <MastersMoves fen={fen} side="b" />}
    </section>
  )
}

function Explorer() {
  const [moves, setMoves] = useState<string[]>([])
  const [flip, setFlip] = useState(false)
  const book = useBook()
  const fens = useMemo(() => fensOf(moves), [moves])
  const fen = fens[fens.length - 1]
  const lastMove = useMemo(() => {
    if (!moves.length) return undefined
    const m = playMove(fens[fens.length - 2], moves[moves.length - 1])
    return m ? { from: m.from, to: m.to } : undefined
  }, [fens, moves])
  let name: string | undefined
  if (book) for (let i = fens.length - 1; i >= 0 && !name; i--) name = openingAt(book, fens[i])?.name
  const onMove = (uci: string) => {
    const m = playMove(fen, uci)
    if (m) setMoves((x) => [...x, m.san])
  }
  return (
    <div className="learn-stage">
      <div className="learn-main">
        <LearnBoard fen={fen} orientation={flip ? 'b' : 'w'} interactive onMove={onMove} last={lastMove} />
      </div>
      <aside className="card learn-panel">
        <h2 className="explorer-name">{moves.length ? (name ?? 'Position hors répertoire') : 'Position de départ'}</h2>
        <p className="op-moves explorer-line">{moves.length ? frLine(moves) : 'Joue un coup sur l’échiquier, ou choisis-en un dans la liste.'}</p>
        <div className="learn-actions">
          <button className="key btn" data-size="sm" disabled={!moves.length} onClick={() => setMoves((x) => x.slice(0, -1))}>
            <Undo size={14} /> Retour
          </button>
          <button className="key btn" data-size="sm" disabled={!moves.length} onClick={() => setMoves([])}>
            <JumpFirst size={14} /> Début
          </button>
          <button className="key btn" data-size="sm" onClick={() => setFlip(!flip)}>
            <Flip size={14} /> Tourner
          </button>
        </div>
        <h3 className="learn-h3">Chez les maîtres</h3>
        <MastersMoves fen={fen} side={fen.split(' ')[1] as 'w' | 'b'} onPick={(san) => setMoves((x) => [...x, san])} max={12} />
      </aside>
    </div>
  )
}

export function OpeningsPage() {
  const [params, setParams] = useSearchParams()
  const t = params.get('tab')
  const tab = t === 'b' || t === 'explore' || t === 'tree' ? t : 'w'
  const { progress } = useMyProgress()
  useEffect(() => {
    document.title = `Ouvertures | ${APP_NAME}`
  }, [])
  const learned = LINES.filter((l) => (progress.lines[l.id]?.clean ?? 0) >= LINE_LEARNED).length

  return (
    <div className="page learn-page">
      <div className="learn-inner learn-wide">
        <header className="learn-head">
          <h1>Ouvertures</h1>
          {/* the explorer keeps this height for its board */}
          {tab !== 'explore' && (
            <p>
              Les ouvertures à connaître avec les Blancs, et pour les Noirs la meilleure réponse à chaque ouverture des Blancs. Étudie une ligne, puis entraîne-toi à la rejouer : {learned} ligne
              {learned > 1 ? 's' : ''} maîtrisée{learned > 1 ? 's' : ''} sur {LINES.length}.
            </p>
          )}
        </header>
        <div className="radio-row learn-tabs" role="tablist">
          {(
            [
              ['w', 'Avec les Blancs'],
              ['b', 'Avec les Noirs'],
              ['tree', 'Parcours'],
              ['explore', 'Explorateur'],
            ] as const
          ).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className="key radio-key" data-state={tab === k ? 'selected' : undefined} onClick={() => setParams({ tab: k }, { replace: true })}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'w' &&
          GROUPS.filter((g) => g.side === 'w').map((g) => (
            <section key={g.id} className="op-group">
              <h2>{g.title}</h2>
              {g.note && <p className="learn-muted">{g.note}</p>}
              <div className="op-grid">
                {linesOfGroup(g.id).map((l) => (
                  <OpeningCard key={l.id} line={l} p={progress.lines[l.id]} />
                ))}
              </div>
            </section>
          ))}

        {tab === 'b' && (
          <>
            <p className="learn-muted learn-intro">
              Pour chaque ouverture des Blancs : notre conseil pour ton niveau (des plans simples et sains), les autres bons choix, et ce que jouent les maîtres dans la position.
            </p>
            {GROUPS.filter((g) => g.side === 'b').map((g) => (
              <BlackGroup key={g.id} id={g.id} />
            ))}
          </>
        )}

        {tab === 'tree' && (
          <>
            <p className="learn-muted learn-intro">
              Apprends toute la théorie jusqu’au 8e coup environ : « s’il joue ça, je joue ça », avec ce que ton adversaire joue le plus souvent. Chaque ouverture est un parcours de 20 à 40
              étapes : découvrir chaque ligne, la rejouer sans aide, des révisions mélangées et un examen final.
            </p>
            <TreeCards />
          </>
        )}

        {tab === 'explore' && <Explorer />}
      </div>
    </div>
  )
}

export function OpeningPage() {
  const { id = '' } = useParams()
  const line = findLine(id)
  const { progress, update } = useMyProgress()
  const [mode, setMode] = useState<'study' | 'train'>('study')
  const [ply, setPly] = useState(0)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ clean: boolean } | null>(null)
  const fens = useMemo(() => (line ? fensOf(line.moves) : []), [line])
  const verbose = useMemo(() => (line ? line.moves.map((san, i) => playMove(fens[i], san)!) : []), [line, fens])

  useEffect(() => {
    setMode('study')
    setPly(line ? line.moves.length : 0)
    setResult(null)
    if (line) document.title = `${line.name} | Ouvertures | ${APP_NAME}`
  }, [line])

  const spec = useMemo<ChallengeSpec | null>(() => {
    if (!line || mode !== 'train') return null
    if (line.side === 'w') return { id: `${line.id}:${run}`, fen: fens[0], line: line.moves }
    const first = verbose[0]
    return { id: `${line.id}:${run}`, fen: fens[1], line: line.moves.slice(1), lastMove: first.from + first.to }
  }, [line, mode, run, fens, verbose])

  const ch = useChallenge(spec, {
    replyDelay: 380,
    onDone: (r) => {
      if (!line) return
      const clean = r.mistakes === 0 && !r.hinted && !r.revealed
      update((p) => {
        const old = p.lines[line.id] ?? { runs: 0, clean: 0, at: 0 }
        return { ...p, lines: { ...p.lines, [line.id]: { runs: old.runs + 1, clean: old.clean + (clean ? 1 : 0), at: Date.now() } } }
      })
      if (clean) markStreakToday()
      setResult({ clean })
    },
  })

  useEffect(() => {
    if (mode !== 'study' || !line) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1))
      else if (e.key === 'ArrowRight') setPly((p) => Math.min(line.moves.length, p + 1))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, line])

  if (!line) return <Navigate to="/openings" replace />

  const p = progress.lines[line.id]
  const tree = treeOfLine(line.id)
  const treeSt = tree ? treeState(tree, progress.trees?.[tree.def.id]) : null
  const studyLast = ply > 0 ? { from: verbose[ply - 1].from, to: verbose[ply - 1].to } : undefined
  const train = mode === 'train'
  const startTraining = () => {
    setResult(null)
    setRun((r) => r + 1)
    setMode('train')
  }
  const backTab = line.side === 'w' ? 'w' : 'b'

  let say = `Rejoue la ligne avec les ${SIDE_FR[line.side]} : je joue l’autre camp. Si tu hésites, demande un indice.`
  let mood: 'happy' | 'sad' | 'wow' = 'happy'
  if (train && ch.status === 'wrong') {
    say = `Ce n’est pas le coup de la ligne. ${ch.expectedSan ? 'Essaie encore, ou demande un indice.' : ''}`
    mood = 'sad'
  } else if (train && result) {
    say = result.clean ? `Ligne rejouée **sans faute** ! (${Math.min((p?.clean ?? 0), LINE_LEARNED)}/${LINE_LEARNED} pour la maîtriser)` : 'Ligne terminée. Recommence pour la rejouer sans faute.'
    mood = result.clean ? 'wow' : 'happy'
  }

  return (
    <div className="page learn-page">
      <div className="learn-stage">
        <div className="learn-main">
          <div className="learn-topline">
            <Link to={`/openings?tab=${backTab}`} className="learn-back">
              <ArrowLeft size={15} /> Ouvertures
            </Link>
            <span className="op-level" data-level={line.level}>
              {line.level}
            </span>
          </div>
          {train ? (
            <LearnBoard fen={ch.fen} orientation={line.side} interactive={ch.status === 'play'} onMove={ch.onMove} last={ch.last} hint={ch.hintSquare} />
          ) : (
            <LearnBoard fen={fens[ply]} orientation={line.side} last={studyLast} />
          )}
        </div>

        <aside className="card learn-panel">
          <span className="op-side">Tu joues les {SIDE_FR[line.side]}</span>
          <h1 className="learn-title">{line.name}</h1>
          <LineState p={p} />

          {train ? (
            <>
              <CoachSays text={say} mood={mood} size={64} />
              <div className="learn-actions">
                {ch.status !== 'done' ? (
                  <>
                    <button className="key btn" data-size="sm" onClick={ch.hint}>
                      <Bulb size={14} /> Indice
                    </button>
                    <button className="key btn" data-size="sm" onClick={ch.reveal}>
                      <Eye size={14} /> Coup suivant
                    </button>
                  </>
                ) : (
                  <button className="key btn" data-tone="primary" onClick={startTraining}>
                    <Undo size={14} /> Encore
                  </button>
                )}
                <button className="key btn" data-size="sm" onClick={() => setMode('study')}>
                  Retour à l’étude
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="op-idea">{line.idea}</p>
              {tree && treeSt && (
                <Link to={`/openings/parcours/${tree.def.id}`} className="tr-promo">
                  <span>
                    <b>Parcours complet : {tree.leaves.length} lignes, {treeSt.total} étapes</b>
                    <small>Toutes les réponses de ton adversaire jusqu’au 8e coup · {treeSt.n}/{treeSt.total} validées</small>
                  </span>
                  <ChevronRight size={16} />
                </Link>
              )}
              <div className="op-movelist" role="list">
                {line.moves.map((san, i) => (
                  <button key={i} role="listitem" className="op-ply" data-on={ply === i + 1 ? 1 : 0} onClick={() => setPly(i + 1)}>
                    {i % 2 === 0 && <span className="op-num">{i / 2 + 1}.</span>}
                    {frSan(san)}
                  </button>
                ))}
              </div>
              <div className="learn-actions op-nav">
                <button className="key icon-btn" aria-label="Début" onClick={() => setPly(0)}>
                  <JumpFirst size={16} />
                </button>
                <button className="key icon-btn" aria-label="Coup précédent" onClick={() => setPly((x) => Math.max(0, x - 1))}>
                  <ChevronLeft size={16} />
                </button>
                <button className="key icon-btn" aria-label="Coup suivant" onClick={() => setPly((x) => Math.min(line.moves.length, x + 1))}>
                  <ChevronRight size={16} />
                </button>
                <button className="key icon-btn" aria-label="Fin" onClick={() => setPly(line.moves.length)}>
                  <JumpLast size={16} />
                </button>
                <button className="key btn learn-next" data-tone="primary" onClick={startTraining}>
                  S’entraîner
                </button>
              </div>
              <h3 className="learn-h3">Les plans</h3>
              <ul className="op-list">
                {line.plans.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
              {line.traps?.length ? (
                <>
                  <h3 className="learn-h3">Attention</h3>
                  <ul className="op-list op-traps">
                    {line.traps.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              <h3 className="learn-h3">Chez les maîtres, dans cette position</h3>
              <MastersMoves fen={fens[ply]} side={line.side} max={6} />
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
