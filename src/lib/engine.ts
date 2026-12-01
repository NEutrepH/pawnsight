import type { EngineLine } from './types'
import { sideToMove } from './chess'
import { asset } from './base'

const ENGINE_URL = asset('vendor/stockfish/stockfish-19-lite-single.js')

export interface AnalyzeOptions {
  depth?: number
  multipv?: number
  /** hard cap in milliseconds */
  movetime?: number
}

export interface AnalyzeResult {
  depth: number
  lines: EngineLine[]
  bestmove?: string
  cancelled?: boolean
}

type Listener = (line: string) => void

/**
 * Thin UCI wrapper around the Stockfish WASM web worker.
 * One search at a time; starting a new search stops the one in flight.
 */
export class Engine {
  private worker: Worker
  private listeners = new Set<Listener>()
  private ready: Promise<void>
  private chain: Promise<unknown> = Promise.resolve()
  private stopCurrent: (() => void) | null = null
  private multipv = 1
  private disposed = false

  constructor() {
    this.worker = new Worker(ENGINE_URL)
    this.worker.onmessage = (e: MessageEvent) => {
      const line = typeof e.data === 'string' ? e.data : String(e.data)
      for (const l of [...this.listeners]) l(line)
    }
    this.ready = (async () => {
      await this.request('uci', 'uciok')
      this.send('setoption name Hash value 32')
      await this.request('isready', 'readyok')
    })()
  }

  private send(cmd: string) {
    if (!this.disposed) this.worker.postMessage(cmd)
  }

  private request(cmd: string, until: string): Promise<void> {
    return new Promise((resolve) => {
      const l: Listener = (line) => {
        if (line.startsWith(until)) {
          this.listeners.delete(l)
          resolve()
        }
      }
      this.listeners.add(l)
      this.send(cmd)
    })
  }

  /** Stop the search in flight (its promise resolves with partial results, flagged cancelled). */
  stop() {
    this.stopCurrent?.()
  }

  newGame() {
    this.chain = this.chain.then(async () => {
      await this.ready
      this.send('ucinewgame')
      await this.request('isready', 'readyok')
    })
  }

  private gen = 0

  analyze(fen: string, opts: AnalyzeOptions = {}, onUpdate?: (r: AnalyzeResult) => void): Promise<AnalyzeResult> {
    this.stop()
    const gen = ++this.gen
    const run = this.chain.then(() =>
      // a newer request arrived while this one was queued: skip it
      gen !== this.gen ? { depth: 0, lines: [], cancelled: true } : this.search(fen, opts, onUpdate),
    )
    this.chain = run.catch(() => undefined)
    return run
  }

  private async search(fen: string, opts: AnalyzeOptions, onUpdate?: (r: AnalyzeResult) => void): Promise<AnalyzeResult> {
    await this.ready
    const multipv = Math.max(1, opts.multipv ?? 1)
    if (multipv !== this.multipv) {
      this.send(`setoption name MultiPV value ${multipv}`)
      this.multipv = multipv
    }
    const white = sideToMove(fen) === 'w'
    const lines = new Map<number, EngineLine>()
    let maxDepth = 0
    let cancelled = false

    return new Promise<AnalyzeResult>((resolve) => {
      const snapshot = (): AnalyzeResult => ({
        depth: maxDepth,
        lines: [...lines.values()].sort((a, b) => a.multipv - b.multipv),
        cancelled,
      })
      const l: Listener = (line) => {
        if (line.startsWith('info') && line.includes(' pv ') && line.includes(' score ')) {
          if (line.includes('lowerbound') || line.includes('upperbound')) return
          const tok = line.split(' ')
          const get = (k: string) => {
            const i = tok.indexOf(k)
            return i >= 0 ? tok[i + 1] : undefined
          }
          const depth = Number(get('depth'))
          const mpv = Number(get('multipv') ?? 1)
          const si = tok.indexOf('score')
          const kind = tok[si + 1]
          const val = Number(tok[si + 2])
          const pv = tok.slice(tok.indexOf('pv') + 1).filter(Boolean)
          const sign = white ? 1 : -1
          const score = kind === 'mate' ? { mate: val * sign } : { cp: val * sign }
          lines.set(mpv, { multipv: mpv, depth, score, pv })
          if (mpv === 1 && depth > maxDepth) maxDepth = depth
          if (onUpdate && mpv === Math.min(multipv, lines.size)) onUpdate(snapshot())
        } else if (line.startsWith('bestmove')) {
          this.listeners.delete(l)
          if (this.stopCurrent === stop) this.stopCurrent = null
          const best = line.split(' ')[1]
          const res = snapshot()
          res.bestmove = best && best !== '(none)' ? best : undefined
          resolve(res)
        }
      }
      const stop = () => {
        cancelled = true
        this.send('stop')
      }
      this.stopCurrent = stop
      this.listeners.add(l)
      this.send(`position fen ${fen}`)
      const parts = ['go']
      if (opts.depth) parts.push('depth', String(opts.depth))
      if (opts.movetime) parts.push('movetime', String(opts.movetime))
      if (!opts.depth && !opts.movetime) parts.push('infinite')
      this.send(parts.join(' '))
    })
  }

  dispose() {
    this.stop()
    this.disposed = true
    this.worker.terminate()
    this.listeners.clear()
  }
}

let shared: Engine | null = null
/** Engine used for whole-game analysis. */
export function batchEngine(): Engine {
  if (!shared) shared = new Engine()
  return shared
}

let live: Engine | null = null
/** Engine used for the live analysis of the current position. */
export function liveEngine(): Engine {
  if (!live) live = new Engine()
  return live
}
