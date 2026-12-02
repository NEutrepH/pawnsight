import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import type { Quality } from './types'
import { playSound } from './sound'

/**
 * A position to solve: the player must find the expected moves, the opponent's
 * replies are played automatically. Shared by lessons, puzzles and the opening trainer.
 */
export interface ChallengeSpec {
  /** a key that changes when the challenge changes */
  id: string
  fen: string
  /** expected moves (SAN or UCI), alternating player / opponent, starting with the player */
  line: string[]
  /** other first moves that are also right (SAN) */
  alt?: string[]
  /** any checkmating move counts as right */
  mateOk?: boolean
  /** move that led to the position, highlighted at the start (UCI) */
  lastMove?: string
}

export type ChallengeStatus = 'play' | 'reply' | 'wrong' | 'done'

export interface ChallengeResult {
  mistakes: number
  hinted: boolean
  revealed: boolean
}

const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/

/** Plays a SAN or UCI move on a position; null when it is not legal there. */
export function playMove(fen: string, m: string): Move | null {
  try {
    const chess = new Chess(fen)
    return UCI.test(m) ? chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }) : chess.move(m)
  } catch {
    return null
  }
}

const bare = (san: string) => san.replace(/[+#!?]/g, '')

function soundFor(m: Move) {
  if (m.san.includes('#')) playSound('end')
  else if (m.san.includes('+')) playSound('check')
  else if (m.isKingsideCastle() || m.isQueensideCastle()) playSound('castle')
  else if (m.captured) playSound('capture')
  else playSound('move')
}

export function useChallenge(spec: ChallengeSpec | null, opts: { onDone?: (r: ChallengeResult) => void; replyDelay?: number } = {}) {
  const [pos, setPos] = useState(spec?.fen ?? '')
  const [display, setDisplay] = useState(spec?.fen ?? '')
  const [idx, setIdx] = useState(0)
  const [status, setStatus] = useState<ChallengeStatus>('play')
  const [last, setLast] = useState<{ from: string; to: string; quality?: Quality } | undefined>()
  const [mistakes, setMistakes] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [hintSquare, setHintSquare] = useState<string | undefined>()
  const timers = useRef<number[]>([])
  const doneRef = useRef(opts.onDone)
  doneRef.current = opts.onDone
  const result = useRef<ChallengeResult>({ mistakes: 0, hinted: false, revealed: false })

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const reset = useCallback(() => {
    clearTimers()
    if (!spec) return
    const lm = spec.lastMove
    setPos(spec.fen)
    setDisplay(spec.fen)
    setIdx(0)
    setStatus('play')
    setLast(lm ? { from: lm.slice(0, 2), to: lm.slice(2, 4) } : undefined)
    setMistakes(0)
    setHinted(false)
    setRevealed(false)
    setHintSquare(undefined)
    result.current = { mistakes: 0, hinted: false, revealed: false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec?.id])

  // reset before paint, so a new challenge never shows the previous position
  useLayoutEffect(() => {
    reset()
    return clearTimers
  }, [reset])

  const finish = (chime = true) => {
    setStatus('done')
    setHintSquare(undefined)
    if (chime && !result.current.revealed) playSound('success')
    doneRef.current?.({ ...result.current })
  }

  /** after a right move at `next`, plays the opponent's reply if the line has one */
  const advance = (fenAfter: string, next: number) => {
    if (!spec) return
    const chess = new Chess(fenAfter)
    if (next >= spec.line.length || chess.isGameOver()) return finish()
    const reply = playMove(fenAfter, spec.line[next])
    if (!reply) return finish()
    setStatus('reply')
    later(() => {
      setPos(reply.after)
      setDisplay(reply.after)
      setLast({ from: reply.from, to: reply.to })
      soundFor(reply)
      const after = next + 1
      setIdx(after)
      if (after >= spec.line.length || new Chess(reply.after).isGameOver()) finish()
      else setStatus('play')
    }, opts.replyDelay ?? 450)
  }

  const accept = (m: Move, byReveal = false) => {
    setPos(m.after)
    setDisplay(m.after)
    setLast({ from: m.from, to: m.to, quality: byReveal ? undefined : 'best' })
    setHintSquare(undefined)
    soundFor(m)
    const next = idx + 1
    setIdx(next)
    advance(m.after, next)
  }

  const onMove = (uci: string) => {
    if (!spec || status !== 'play') return
    const m = playMove(pos, uci)
    if (!m) return
    const expected = spec.line[idx]
    const want = expected ? playMove(pos, expected) : null
    const right =
      (want && bare(want.san) === bare(m.san)) ||
      (idx === 0 && (spec.alt ?? []).some((a) => bare(a) === bare(m.san))) ||
      (!!spec.mateOk && new Chess(m.after).isCheckmate())
    if (right) {
      if (new Chess(m.after).isCheckmate()) {
        setPos(m.after)
        setDisplay(m.after)
        setLast({ from: m.from, to: m.to, quality: 'best' })
        soundFor(m)
        setIdx(spec.line.length)
        return finish(false)
      }
      return accept(m)
    }
    // wrong: show it for a moment, then put the piece back
    result.current.mistakes += 1
    setMistakes((n) => n + 1)
    setDisplay(m.after)
    setLast({ from: m.from, to: m.to, quality: 'blunder' })
    setStatus('wrong')
    playSound('wrong')
    later(() => {
      setDisplay(pos)
      setLast(undefined)
      setStatus('play')
    }, 750)
  }

  const hint = () => {
    if (!spec || status !== 'play') return
    const want = spec.line[idx] ? playMove(pos, spec.line[idx]) : null
    if (!want) return
    result.current.hinted = true
    setHinted(true)
    setHintSquare(want.from)
  }

  const reveal = () => {
    if (!spec || status !== 'play') return
    const want = spec.line[idx] ? playMove(pos, spec.line[idx]) : null
    if (!want) return
    result.current.revealed = true
    setRevealed(true)
    accept(want, true)
  }

  const shown = display || spec?.fen || ''
  const turn = (shown.split(' ')[1] ?? 'w') as 'w' | 'b'
  const expectedSan = spec && status !== 'done' && spec.line[idx] ? playMove(pos, spec.line[idx])?.san : undefined

  return {
    fen: shown,
    position: pos,
    status,
    last,
    mistakes,
    hinted,
    revealed,
    hintSquare,
    turn,
    step: idx,
    expectedSan,
    onMove,
    hint,
    reveal,
    restart: reset,
  }
}
