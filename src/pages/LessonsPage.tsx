import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ALL_LESSONS, COURSES, findLesson, stepStarts } from '../learn/lessons'
import type { Lesson } from '../learn/types'
import { SIDE_FR, turnOf } from '../learn/fr'
import { useChallenge, type ChallengeSpec } from '../lib/challenge'
import { useMyProgress } from '../lib/progress'
import { markStreakToday, useSettings } from '../lib/store'
import { APP_NAME } from '../components/Shell'
import { LearnBoard } from '../components/learn/LearnBoard'
import { CoachSays, rich } from '../components/learn/CoachSays'
import { ArrowLeft, Bulb, ChevronRight, Eye, Undo } from '../components/Icons'

export const Check = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function exercises(l: Lesson): string {
  const n = l.steps.filter((s) => s.line).length
  return `${n} exercice${n > 1 ? 's' : ''}`
}

export function LessonsPage() {
  const { progress } = useMyProgress()
  const account = useSettings((s) => s.account)
  const done = (id: string) => !!progress.lessons[id]?.done
  const total = ALL_LESSONS.length
  const doneCount = ALL_LESSONS.filter((x) => done(x.lesson.id)).length
  const next = ALL_LESSONS.find((x) => !done(x.lesson.id))
  useEffect(() => {
    document.title = `Leçons | ${APP_NAME}`
  }, [])

  return (
    <div className="page learn-page">
      <div className="learn-inner">
        <header className="learn-head">
          <h1>Leçons</h1>
          <p>
            <b>Objectif 1500.</b> Méthode anti-gaffes, tactique, attaque, pièges d’ouverture, finales et stratégie, avec des exercices sur l’échiquier vérifiés par Stockfish. Ta progression est
            enregistrée {account ? <>pour <b>{account.username}</b></> : 'sur cet appareil'}.
          </p>
        </header>

        <div className="card learn-summary">
          <div className="learn-summary-top">
            <span className="learn-count">
              <b>{doneCount}</b> / {total} leçons terminées
            </span>
            {next ? (
              <Link className="key btn" data-tone="primary" to={`/lessons/${next.lesson.id}`}>
                {doneCount ? 'Continuer' : 'Commencer'} : {next.lesson.title}
                <ChevronRight size={15} />
              </Link>
            ) : (
              <span className="chip">Tout est terminé, bravo !</span>
            )}
          </div>
          <div className="pbar">
            <i style={{ width: `${(doneCount / total) * 100}%` }} />
          </div>
        </div>

        {COURSES.map((course) => {
          const n = course.lessons.filter((l) => done(l.id)).length
          return (
            <section key={course.id} className="card course" data-tone={course.tone}>
              <div className="course-head">
                <div>
                  <span className="course-level">{course.level}</span>
                  <h2>{course.title}</h2>
                  <p>{course.blurb}</p>
                </div>
                <span className="course-count">
                  {n}/{course.lessons.length}
                </span>
              </div>
              <div className="pbar">
                <i style={{ width: `${(n / course.lessons.length) * 100}%` }} />
              </div>
              <ol className="lesson-list">
                {course.lessons.map((l, i) => (
                  <li key={l.id}>
                    <Link className="lesson-row" to={`/lessons/${l.id}`} data-done={done(l.id) ? 1 : 0}>
                      <span className="lesson-num">{done(l.id) ? <Check /> : i + 1}</span>
                      <span className="lesson-text">
                        <b>{l.title}</b>
                        <small>
                          {l.summary} · {exercises(l)}
                        </small>
                      </span>
                      <ChevronRight size={16} />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
      </div>
    </div>
  )
}

export function LessonPage() {
  const { id = '' } = useParams()
  const found = findLesson(id)
  const lesson = found?.lesson
  const { update } = useMyProgress()
  const [stepIdx, setStepIdx] = useState(0)
  const [finished, setFinished] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const mistakes = useRef(0)
  const helped = useRef(false)

  useEffect(() => {
    setStepIdx(0)
    setFinished(false)
    mistakes.current = 0
    helped.current = false
    if (lesson) document.title = `${lesson.title} | Leçons | ${APP_NAME}`
  }, [id, lesson])
  useEffect(() => setShowHint(false), [stepIdx, id])

  const starts = useMemo(() => (lesson ? stepStarts(lesson) : []), [lesson])
  const step = lesson?.steps[stepIdx]
  const startFen = starts[stepIdx] ?? ''
  const isChallenge = !!step?.line?.length
  const spec = useMemo<ChallengeSpec | null>(
    () => (lesson && step?.line?.length ? { id: `${lesson.id}:${stepIdx}`, fen: startFen, line: step.line, alt: step.alt, mateOk: step.mate } : null),
    [lesson, step, stepIdx, startFen],
  )
  const ch = useChallenge(spec, {
    onDone: (r) => {
      mistakes.current += r.mistakes
      if (r.hinted || r.revealed) helped.current = true
    },
  })

  if (!found || !lesson || !step) return <Navigate to="/lessons" replace />

  const { course, next } = found
  const nSteps = lesson.steps.length
  const solved = isChallenge && ch.status === 'done'
  const orientation = step.side ?? (isChallenge ? turnOf(startFen) : (lesson.side ?? 'w'))
  const fen = isChallenge ? ch.fen : startFen

  const goNext = () => {
    if (stepIdx + 1 < nSteps) {
      setStepIdx(stepIdx + 1)
      return
    }
    update((p) => ({ ...p, lessons: { ...p.lessons, [lesson.id]: { done: true, mistakes: mistakes.current, at: Date.now() } } }))
    markStreakToday()
    setFinished(true)
  }

  let say = step.say
  let mood: 'happy' | 'sad' | 'wow' = 'happy'
  if (finished) {
    say =
      mistakes.current === 0 && !helped.current
        ? 'Leçon terminée **sans une seule erreur**. Bravo !'
        : helped.current
          ? 'Leçon terminée ! Tu as utilisé un indice ou la solution : refais-la dans quelques jours, sans aide, pour bien l’ancrer.'
          : `Leçon terminée ! ${mistakes.current} erreur${mistakes.current > 1 ? 's' : ''} en route : c’est comme ça qu’on apprend.`
    mood = 'wow'
  } else if (solved) {
    say = ch.revealed ? `Voilà la solution. ${step.win ?? ''}` : (step.win ?? 'Bravo !')
    mood = ch.revealed ? 'happy' : 'wow'
  } else if (ch.status === 'wrong') {
    mood = 'sad'
  }

  return (
    <div className="page learn-page">
      <div className="learn-stage">
        <div className="learn-main">
          <div className="learn-topline">
            <Link to="/lessons" className="learn-back">
              <ArrowLeft size={15} /> Leçons
            </Link>
            <span className="course-level" data-tone={course.tone}>
              {course.title}
            </span>
          </div>
          <LearnBoard
            fen={fen}
            orientation={orientation}
            interactive={isChallenge && ch.status === 'play' && !finished}
            onMove={ch.onMove}
            last={isChallenge ? ch.last : undefined}
            hint={isChallenge ? ch.hintSquare : undefined}
            arrows={!isChallenge ? step.arrows?.map(([from, to, kind]) => ({ from, to, kind: kind ?? 'line' })) : undefined}
            squares={!isChallenge ? step.squares : undefined}
          />
        </div>

        <aside className="card learn-panel" data-tone={course.tone}>
          <h1 className="learn-title">{lesson.title}</h1>
          <div className="step-dots" aria-label={`Étape ${stepIdx + 1} sur ${nSteps}`}>
            {lesson.steps.map((s, i) => (
              <i key={i} data-state={finished || i < stepIdx ? 'done' : i === stepIdx ? 'now' : 'todo'} data-kind={s.line ? 'ex' : 'txt'} />
            ))}
          </div>

          <CoachSays text={say} mood={mood} />

          {!finished && isChallenge && !solved && (
            <p className="learn-turn" data-wrong={ch.status === 'wrong' ? 1 : 0}>
              {ch.status === 'wrong' ? 'Pas tout à fait… essaie encore.' : ch.status === 'reply' ? 'Ton adversaire répond…' : `À toi de jouer, avec les ${SIDE_FR[turnOf(ch.fen)]}.`}
            </p>
          )}
          {!finished && showHint && step.hint && !solved && <p className="learn-hint">{rich(step.hint)}</p>}

          <div className="learn-actions">
            {finished ? (
              <>
                {next ? (
                  <Link className="key btn" data-tone="primary" to={`/lessons/${next.lesson.id}`}>
                    Leçon suivante : {next.lesson.title}
                  </Link>
                ) : null}
                {lesson.practice && (
                  <Link className="key btn" to={`/puzzles?theme=${lesson.practice}`}>
                    Puzzles sur ce thème
                  </Link>
                )}
                <Link className="key btn" to="/lessons">
                  Toutes les leçons
                </Link>
              </>
            ) : (
              <>
                {isChallenge && !solved && (
                  <>
                    <button
                      className="key btn"
                      data-size="sm"
                      onClick={() => {
                        setShowHint(true)
                        ch.hint()
                      }}
                    >
                      <Bulb size={14} /> Indice
                    </button>
                    <button className="key btn" data-size="sm" onClick={ch.reveal}>
                      <Eye size={14} /> Solution
                    </button>
                  </>
                )}
                {isChallenge && solved && (
                  <button className="key btn" data-size="sm" onClick={ch.restart}>
                    <Undo size={14} /> Rejouer
                  </button>
                )}
                <button className="key btn learn-next" data-tone="primary" disabled={isChallenge && !solved} onClick={goNext}>
                  {stepIdx + 1 < nSteps ? 'Suivant' : 'Terminer la leçon'}
                  <ChevronRight size={15} />
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
