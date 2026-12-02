import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import { TREES, findTree } from '../learn/trees'
import { freqLabel, isMine, pickLeaf, stepsOf, type BuiltTree, type TNode, type TreeStep } from '../learn/tree'
import { SIDE_FR, frSan } from '../learn/fr'
import { useChallenge, type ChallengeSpec } from '../lib/challenge'
import { useMyProgress, type TreeProgress } from '../lib/progress'
import { markStreakToday } from '../lib/store'
import { APP_NAME } from '../components/Shell'
import { MiniBoard } from '../components/MiniBoard'
import { LearnBoard } from '../components/learn/LearnBoard'
import { CoachSays, rich } from '../components/learn/CoachSays'
import { ArrowLeft, Bulb, ChevronLeft, ChevronRight, Eye, JumpFirst, Undo } from '../components/Icons'
import { Check } from './LessonsPage'

/** a tree counts as "to review" when it was mastered but not practised for this long */
const REVIEW_AFTER = 7 * 24 * 3600 * 1000
const START = new Chess().fen()

export function treeState(tree: BuiltTree, p?: TreeProgress) {
  const steps = stepsOf(tree)
  const done = new Set(p?.done ?? [])
  const n = steps.filter((s) => done.has(s.id)).length
  const mastered = n === steps.length
  const stale = mastered && !!p && Date.now() - p.at > REVIEW_AFTER
  const next = steps.find((s) => !done.has(s.id))
  return { steps, done, n, total: steps.length, mastered, stale, next }
}

/** "3...Cf6" style move number */
function moveNo(n: TNode): string {
  const no = Math.ceil(n.ply / 2)
  return n.ply % 2 ? `${no}.${frSan(n.san)}` : `${no}...${frSan(n.san)}`
}

function FreqTag({ n }: { n: TNode }) {
  const label = freqLabel(n)
  if (!label) return null
  return (
    <span className="tr-freq" data-w={n.trap ? 'x' : n.weight}>
      {label}
    </span>
  )
}

/* ------------------------------------------------------------------ cards on the openings page */

export function TreeCards() {
  const { progress } = useMyProgress()
  return (
    <div className="tr-cards">
      {TREES.map((t) => {
        const s = treeState(t, progress.trees?.[t.def.id])
        const end = t.leaves[0].path.at(-1)!.fen
        return (
          <Link key={t.def.id} to={`/openings/parcours/${t.def.id}`} className="op-card tr-card">
            <MiniBoard fen={end} orientation={t.def.side} size={84} />
            <span className="op-card-body">
              <span className="op-side-small">Avec les {SIDE_FR[t.def.side]}</span>
              <b>{t.def.name}</b>
              <span className="op-moves">
                {t.leaves.length} lignes · {s.total} étapes
              </span>
              <span className="op-card-foot">
                {s.mastered ? (
                  <span className="op-state" data-learned="1">
                    <Check size={12} /> {s.stale ? 'Maîtrisée, à réviser' : 'Maîtrisée'}
                  </span>
                ) : (
                  <span className="op-state">
                    {s.n}/{s.total} étapes
                  </span>
                )}
              </span>
              <span className="pbar tr-pbar">
                <i style={{ width: `${(s.n / s.total) * 100}%` }} />
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ page */

export function TreePage() {
  const { id = '' } = useParams()
  const tree = findTree(id)
  const [params, setParams] = useSearchParams()
  const { progress } = useMyProgress()
  useEffect(() => {
    if (tree) document.title = `Parcours : ${tree.def.name} | ${APP_NAME}`
  }, [tree])
  if (!tree) return <Navigate to="/openings?tab=tree" replace />

  const st = treeState(tree, progress.trees?.[tree.def.id])
  const stepId = params.get('step')
  const view = params.get('view')
  const go = (q: Record<string, string> | null) => setParams(q ?? {}, { replace: false })

  if (view === 'tree') return <TreeBrowser tree={tree} onBack={() => go(null)} />
  if (stepId) {
    const idx = st.steps.findIndex((s) => s.id === stepId)
    const free = stepId === 'free'
    if (free || idx >= 0) {
      const step: TreeStep = free
        ? { id: 'free', kind: 'review', title: 'Entraînement libre', sub: 'Des lignes au hasard, sans fin, selon leur fréquence', leaves: tree.leaves.map((l) => l.index), need: Infinity }
        : st.steps[idx]
      const next = free ? undefined : st.steps[idx + 1]
      return <Drill key={step.id} tree={tree} step={step} index={idx} total={st.total} onBack={() => go(null)} onNext={next ? () => go({ step: next.id }) : undefined} />
    }
  }

  const unlocked = (i: number) => st.done.has(st.steps[i].id) || i === 0 || st.done.has(st.steps[i - 1].id)
  return (
    <div className="page learn-page">
      <div className="learn-inner">
        <div className="learn-topline">
          <Link to="/openings?tab=tree" className="learn-back">
            <ArrowLeft size={15} /> Ouvertures
          </Link>
        </div>
        <header className="learn-head">
          <span className="op-side">Tu joues les {SIDE_FR[tree.def.side]}</span>
          <h1>{tree.def.name}</h1>
          <p>{tree.def.blurb}</p>
        </header>

        <div className="card learn-summary">
          <div className="learn-summary-top">
            <span className="learn-count">
              <b>{st.n}</b> / {st.total} étapes validées
            </span>
            {st.next ? (
              <button className="key btn" data-tone="primary" onClick={() => go({ step: st.next!.id })}>
                {st.n ? 'Continuer' : 'Commencer'} : {st.next.title}
                <ChevronRight size={15} />
              </button>
            ) : (
              <span className="chip">{st.stale ? 'Maîtrisée : un petit entraînement pour ne pas oublier ?' : 'Ouverture maîtrisée, bravo !'}</span>
            )}
          </div>
          <div className="pbar">
            <i style={{ width: `${(st.n / st.total) * 100}%` }} />
          </div>
          <div className="learn-actions">
            <button className="key btn" data-size="sm" onClick={() => go({ view: 'tree' })}>
              Voir l’arbre complet
            </button>
            <button className="key btn" data-size="sm" onClick={() => go({ step: 'free' })}>
              Entraînement libre
            </button>
          </div>
        </div>

        <section className="card course">
          <div className="course-head">
            <div>
              <h2>Les étapes</h2>
              <p>
                Pour chaque ligne : tu la découvres avec les explications, puis tu la rejoues seul, sans faute. Des révisions mélangent les lignes déjà vues, comme en partie : ton
                adversaire choisit ses coups selon leur fréquence. L’examen final valide l’ouverture.
              </p>
            </div>
          </div>
          <ol className="lesson-list">
            {st.steps.map((s, i) => {
              const done = st.done.has(s.id)
              const open = unlocked(i)
              return (
                <li key={s.id}>
                  <button className="lesson-row tr-row" data-done={done ? 1 : 0} data-kind={s.kind} disabled={!open} onClick={() => go({ step: s.id })}>
                    <span className="lesson-num">{done ? <Check /> : i + 1}</span>
                    <span className="lesson-text">
                      <b>{s.title}</b>
                      <small>{s.sub}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ one step */

function Drill({ tree, step, index, total, onBack, onNext }: { tree: BuiltTree; step: TreeStep; index: number; total: number; onBack: () => void; onNext?: () => void }) {
  const { update } = useMyProgress()
  const side = tree.def.side
  const free = step.id === 'free'
  const guided = step.kind === 'discover'
  const [leaf, setLeaf] = useState(() => (step.leaves.length === 1 ? step.leaves[0] : pickLeaf(tree, step.leaves)))
  const [run, setRun] = useState(0)
  const [clean, setClean] = useState(0)
  const [played, setPlayed] = useState(0)
  const [last, setLast] = useState<{ clean: boolean } | null>(null)
  const [validated, setValidated] = useState(false)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const path = tree.leaves[leaf].path
  // with Black, the opponent's first move is already on the board
  const offset = side === 'b' ? 1 : 0
  const spec = useMemo<ChallengeSpec>(
    () => ({
      id: `${tree.def.id}:${step.id}:${run}`,
      fen: offset ? path[0].fen : START,
      line: path.slice(offset).map((n) => n.san),
      lastMove: offset ? path[0].from + path[0].to : undefined,
    }),
    [tree, step.id, run, path, offset],
  )

  const validate = () => {
    if (validated || free) return
    setValidated(true)
    markStreakToday()
    update((p) => {
      const old = p.trees?.[tree.def.id] ?? { done: [], at: 0 }
      const done = old.done.includes(step.id) ? old.done : [...old.done, step.id]
      return { ...p, trees: { ...(p.trees ?? {}), [tree.def.id]: { ...old, done, at: Date.now() } } }
    })
  }

  const ch = useChallenge(spec, {
    replyDelay: guided ? 650 : 420,
    onDone: (r) => {
      const ok = r.mistakes === 0 && !r.hinted && !r.revealed
      setLast({ clean: ok })
      setPlayed((n) => n + 1)
      if (free) {
        update((p) => {
          const old = p.trees?.[tree.def.id] ?? { done: [], at: 0 }
          return { ...p, trees: { ...(p.trees ?? {}), [tree.def.id]: { ...old, at: Date.now(), free: (old.free ?? 0) + 1 } } }
        })
        return
      }
      if (guided) return validate()
      if (step.kind === 'replay') return ok ? validate() : undefined
      const c = ok ? clean + 1 : step.kind === 'exam' ? 0 : clean
      setClean(c)
      if (c >= step.need) validate()
    },
  })

  const nextLine = () => {
    setLast(null)
    if (step.leaves.length > 1) setLeaf((cur) => pickLeaf(tree, step.leaves, cur))
    setRun((r) => r + 1)
  }
  // in reviews, a clean line moves on by itself
  useEffect(() => {
    if (!last || guided || step.kind === 'replay' || validated) return
    if (last.clean) timer.current = window.setTimeout(nextLine, 1100)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last])

  const playedNodes = offset + ch.step
  const lastNode: TNode | undefined = path[playedNodes - 1]
  const nextNode: TNode | undefined = ch.status === 'done' ? undefined : path[playedNodes]
  const theirLast = lastNode && !isMine(side, lastNode) ? lastNode : undefined
  const alternatives = theirLast?.parent ? theirLast.parent.children.filter((c) => c !== theirLast) : []

  let say: string
  let mood: 'happy' | 'sad' | 'wow' = 'happy'
  if (ch.status === 'done') {
    const end = path[path.length - 1]
    if (guided) {
      say = `Ligne terminée !${end.note && isMine(side, end) ? ` ${end.note}` : ''} Étape validée.`
      mood = 'wow'
    } else if (last?.clean) {
      say = validated && !free ? (step.kind === 'replay' ? 'Sans faute : **étape validée** !' : `**${step.need}/${step.need}**, étape validée !`) : 'Sans faute !'
      mood = 'wow'
    } else {
      say =
        step.kind === 'exam'
          ? 'Une faute : le compteur repart à zéro. Regarde bien le coup attendu, puis recommence.'
          : step.kind === 'replay'
            ? 'Ligne terminée, mais avec une faute ou une aide. Recommence pour la rejouer sans faute.'
            : 'Une faute ou une aide : cette ligne ne compte pas. Passe à la suivante.'
      mood = 'sad'
    }
  } else if (ch.status === 'wrong') {
    say = guided ? 'Ce n’est pas le coup de la ligne : suis la flèche verte.' : 'Ce n’est pas le coup de ton répertoire. Essaie encore, ou demande un indice.'
    mood = 'sad'
  } else {
    const parts: string[] = []
    if (theirLast) {
      const label = freqLabel(theirLast)
      parts.push(`Il joue **${moveNo(theirLast)}**${label ? ` (${label.toLowerCase()})` : ''}.${guided && theirLast.note ? ` ${theirLast.note}` : ''}`)
    } else if (ch.status === 'reply' && lastNode && guided && lastNode.note) {
      parts.push(lastNode.note)
    }
    if (!guided && nextNode && isMine(side, nextNode)) parts.push(theirLast ? 'Ta réponse ?' : 'À toi de commencer.')
    say = parts.join(' ') || (guided ? 'Suis la flèche verte et lis pourquoi chaque coup est joué.' : 'À toi.')
  }
  const todo = guided && ch.status === 'play' && nextNode && isMine(side, nextNode) ? `À toi : **${frSan(nextNode.san)}**.${nextNode.note ? ` ${nextNode.note}` : ''}` : null

  const arrow =
    guided && ch.status === 'play' && nextNode && isMine(side, nextNode) ? [{ from: nextNode.from, to: nextNode.to, kind: 'best' as const }] : undefined
  const counter = !guided && step.kind !== 'replay'
  const showLine = path.slice(0, playedNodes)

  return (
    <div className="page learn-page">
      <div className="learn-stage">
        <div className="learn-main">
          <div className="learn-topline">
            <button className="learn-back tr-back" onClick={onBack}>
              <ArrowLeft size={15} /> {tree.def.name}
            </button>
            {!free && (
              <span className="chip">
                Étape {index + 1}/{total}
              </span>
            )}
          </div>
          <LearnBoard fen={ch.fen} orientation={side} interactive={ch.status === 'play'} onMove={ch.onMove} last={ch.last} hint={ch.hintSquare} arrows={arrow} />
        </div>

        <aside className="card learn-panel">
          <span className="op-side">
            {step.kind === 'discover' ? 'Découverte' : step.kind === 'replay' ? 'Sans aide' : step.kind === 'exam' ? 'Examen' : free ? 'Libre' : 'Révision'}
          </span>
          <h1 className="learn-title">{step.title}</h1>
          {counter && !free && (
            <div className="tr-counter">
              <div className="step-dots">
                {Array.from({ length: step.need }, (_, i) => (
                  <i key={i} data-state={i < clean ? 'done' : 'todo'} data-kind="ex" />
                ))}
              </div>
              <span>
                {clean}/{step.need} sans faute{step.kind === 'exam' ? ' de suite' : ''}
              </span>
            </div>
          )}
          {free && <p className="learn-muted">{played} ligne{played > 1 ? 's' : ''} jouée{played > 1 ? 's' : ''}</p>}
          {counter && <p className="tr-leafname">Ligne : {ch.status === 'done' ? tree.leaves[leaf].name : '?'}</p>}

          <CoachSays text={say} mood={mood} size={64} />
          {todo && <p className="tr-todo">{rich(todo)}</p>}

          {guided && alternatives.length > 0 && ch.status !== 'done' && (
            <div className="tr-alts">
              <span>Ici, il peut aussi jouer :</span>
              {alternatives.map((a) => (
                <span key={a.san} className="tr-alt">
                  <b>{moveNo(a)}</b> <FreqTag n={a} />
                </span>
              ))}
              <small>Chaque réponse a sa propre étape.</small>
            </div>
          )}

          {(guided || ch.status === 'done') && showLine.length > 0 && (
            <div className="tr-line">
              {showLine.map((n) => (
                <span key={n.ply} className="tr-ply" data-mine={isMine(side, n) ? 1 : 0}>
                  {n.ply % 2 === 1 && <span className="op-num">{Math.ceil(n.ply / 2)}.</span>}
                  {frSan(n.san)}
                </span>
              ))}
            </div>
          )}

          <div className="learn-actions">
            {ch.status !== 'done' ? (
              !guided && (
                <>
                  <button className="key btn" data-size="sm" onClick={ch.hint}>
                    <Bulb size={14} /> Indice
                  </button>
                  <button className="key btn" data-size="sm" onClick={ch.reveal}>
                    <Eye size={14} /> Voir le coup
                  </button>
                </>
              )
            ) : validated && !free ? (
              <>
                <button className="key btn" data-size="sm" onClick={nextLine}>
                  <Undo size={14} /> {step.leaves.length > 1 ? 'Encore une ligne' : 'Rejouer'}
                </button>
                {onNext ? (
                  <button className="key btn learn-next" data-tone="primary" onClick={onNext}>
                    Étape suivante <ChevronRight size={15} />
                  </button>
                ) : (
                  <button className="key btn learn-next" data-tone="primary" onClick={onBack}>
                    Terminer <ChevronRight size={15} />
                  </button>
                )}
              </>
            ) : (
              <button className="key btn learn-next" data-tone="primary" onClick={nextLine}>
                {step.leaves.length > 1 ? 'Ligne suivante' : 'Recommencer'} <ChevronRight size={15} />
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ the whole tree */

function TreeBrowser({ tree, onBack }: { tree: BuiltTree; onBack: () => void }) {
  const side = tree.def.side
  const [node, setNode] = useState<TNode>(tree.root)
  const trail: TNode[] = []
  for (let x: TNode | null = node; x && x.parent; x = x.parent) trail.unshift(x)
  const mine = node.children.filter((c) => isMine(side, c))
  const theirs = [...node.children.filter((c) => !isMine(side, c))].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && node.parent) setNode(node.parent)
      else if (e.key === 'ArrowRight' && node.children.length) setNode(mine[0] ?? theirs[0])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="page learn-page">
      <div className="learn-stage">
        <div className="learn-main">
          <div className="learn-topline">
            <button className="learn-back tr-back" onClick={onBack}>
              <ArrowLeft size={15} /> {tree.def.name}
            </button>
          </div>
          <LearnBoard
            fen={node.fen}
            orientation={side}
            last={node.parent ? { from: node.from, to: node.to } : undefined}
            arrows={mine.length ? [{ from: mine[0].from, to: mine[0].to, kind: 'best' }] : theirs.slice(0, 3).map((c) => ({ from: c.from, to: c.to, kind: 'line' as const }))}
          />
        </div>
        <aside className="card learn-panel">
          <span className="op-side">L’arbre complet</span>
          <h1 className="learn-title">{tree.def.name}</h1>
          <div className="tr-line">
            {trail.length === 0 && <span className="learn-muted">Position de départ</span>}
            {trail.map((n) => (
              <button key={n.ply} className="tr-ply" data-mine={isMine(side, n) ? 1 : 0} data-on={n === node ? 1 : 0} onClick={() => setNode(n)}>
                {n.ply % 2 === 1 && <span className="op-num">{Math.ceil(n.ply / 2)}.</span>}
                {frSan(n.san)}
              </button>
            ))}
          </div>
          {node.note && <p className="op-idea">{rich(node.note)}</p>}

          {mine.length > 0 && (
            <button className="tr-choice" data-mine="1" onClick={() => setNode(mine[0])}>
              <span className="tr-choice-head">Tu joues</span>
              <b>{moveNo(mine[0])}</b>
              {mine[0].note && <small>{mine[0].note}</small>}
            </button>
          )}
          {theirs.length > 0 && (
            <>
              <h3 className="learn-h3">{theirs.length > 1 ? 'Ce qu’il peut répondre' : 'Sa réponse'}</h3>
              {theirs.map((c) => (
                <button key={c.san} className="tr-choice" onClick={() => setNode(c)}>
                  <span className="tr-choice-head">
                    Si <b>{moveNo(c)}</b> <FreqTag n={c} />
                  </span>
                  {c.children[0] && isMine(side, c.children[0]) && (
                    <small>
                      → tu réponds <b>{frSan(c.children[0].san)}</b>
                    </small>
                  )}
                </button>
              ))}
            </>
          )}
          {!node.children.length && <p className="learn-muted">Fin de la ligne : la théorie s’arrête ici, place aux plans.</p>}

          <div className="learn-actions op-nav">
            <button className="key icon-btn" aria-label="Début" onClick={() => setNode(tree.root)}>
              <JumpFirst size={16} />
            </button>
            <button className="key icon-btn" aria-label="Coup précédent" disabled={!node.parent} onClick={() => node.parent && setNode(node.parent)}>
              <ChevronLeft size={16} />
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
