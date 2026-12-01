import { useEffect, useState } from 'react'
import { Chess } from 'chess.js'
import type { EngineLine } from './types'
import { liveEngine } from './engine'

export interface LiveState {
  fen: string
  depth: number
  lines: EngineLine[]
  threat?: string
  over?: boolean
}

/** Streams engine lines for `fen` while `enabled`, up to `depth`. */
export function useLiveEngine(fen: string, enabled: boolean, depth: number, multipv = 3, threat = false): LiveState {
  const [state, setState] = useState<LiveState>({ fen, depth: 0, lines: [] })

  useEffect(() => {
    if (!enabled) {
      liveEngine().stop()
      return
    }
    let alive = true
    const eng = liveEngine()
    let chess: Chess
    try {
      chess = new Chess(fen)
    } catch {
      return
    }
    if (chess.isGameOver()) {
      setState({ fen, depth: 0, lines: [], over: true })
      return
    }
    setState({ fen, depth: 0, lines: [] })
    const timer = setTimeout(async () => {
      let threatMove: string | undefined
      if (threat && !chess.inCheck()) {
        const parts = fen.split(' ')
        parts[1] = parts[1] === 'w' ? 'b' : 'w'
        parts[3] = '-'
        try {
          const nullFen = parts.join(' ')
          new Chess(nullFen)
          const r = await eng.analyze(nullFen, { depth: 10, multipv: 1 })
          if (!alive) return
          threatMove = r.lines[0]?.pv[0]
        } catch {
          /* illegal null-move position (e.g. opponent in check) */
        }
      }
      if (!alive) return
      await eng.analyze(fen, { depth, multipv }, (r) => {
        if (alive) setState({ fen, depth: r.depth, lines: r.lines, threat: threatMove })
      })
    }, 60)
    return () => {
      alive = false
      clearTimeout(timer)
      eng.stop()
    }
  }, [fen, enabled, depth, multipv, threat])

  return state.fen === fen ? state : { fen, depth: 0, lines: [] }
}
