import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { COURSES } from './lessons'
import { GROUPS, LINES } from './openings'
import { TREES } from './trees'
import { MIN_STEPS, isMine, stepsOf, type TNode } from './tree'

/** Position each lesson step starts from. */
function stepStarts() {
  const out: { id: string; fen: string; step: (typeof COURSES)[number]['lessons'][number]['steps'][number] }[] = []
  for (const course of COURSES)
    for (const lesson of course.lessons) {
      let fen = ''
      lesson.steps.forEach((step, i) => {
        if (step.fen) fen = step.fen
        out.push({ id: `${lesson.id}#${i + 1}`, fen, step })
        if (step.line) {
          const c = new Chess(fen)
          for (const san of step.line) c.move(san)
          fen = c.fen()
        }
      })
    }
  return out
}

describe('lessons are legal', () => {
  for (const course of COURSES)
    for (const lesson of course.lessons)
      it(lesson.id, () => {
        let fen = ''
        lesson.steps.forEach((step, i) => {
          const where = `${lesson.id} step ${i + 1}`
          if (step.fen) expect(() => new Chess(step.fen), where).not.toThrow()
          if (step.fen) fen = step.fen
          expect(fen, `${where} has no position`).toBeTruthy()
          if (!step.line) return
          for (const a of step.alt ?? []) expect(() => new Chess(fen).move(a), `${where} alt ${a}`).not.toThrow()
          const c = new Chess(fen)
          for (const san of step.line) expect(() => c.move(san), `${where} ${san}`).not.toThrow()
          if (step.mate) expect(c.isCheckmate(), `${where} should end in mate`).toBe(true)
          fen = c.fen()
        })
      })
  it('ids are unique', () => {
    const ids = COURSES.flatMap((c) => c.lessons.map((l) => l.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('openings are legal', () => {
  for (const line of LINES)
    it(line.id, () => {
      const c = new Chess()
      for (const san of line.moves) expect(() => c.move(san), `${line.id} ${san}`).not.toThrow()
      const g = GROUPS.find((x) => x.id === line.group)
      expect(g, `${line.id} group`).toBeTruthy()
      expect(g!.side).toBe(line.side)
      expect(line.moves.slice(0, g!.at.length)).toEqual(g!.at)
    })
  it('every group has exactly one pick (Black) and some lines', () => {
    for (const g of GROUPS) {
      const ls = LINES.filter((l) => l.group === g.id)
      expect(ls.length, g.id).toBeGreaterThan(0)
      if (g.side === 'b') expect(ls.filter((l) => l.pick).length, g.id).toBe(1)
    }
  })
})

describe('opening trees', () => {
  for (const t of TREES)
    it(t.def.id, () => {
      expect(t.errors).toEqual([])
      expect(stepsOf(t).length).toBeGreaterThanOrEqual(MIN_STEPS)
      if (t.def.lineId) expect(LINES.some((l) => l.id === t.def.lineId && l.side === t.def.side)).toBe(true)
    })
})

/** your moves in every tree, once each, with the position before them */
export function treeAnswers() {
  const out: { id: string; fen: string; san: string }[] = []
  for (const t of TREES) {
    const walk = (n: TNode, path: string[]) => {
      for (const c of n.children) {
        const p = [...path, c.san]
        if (isMine(t.def.side, c)) out.push({ id: `${t.def.id}: ${p.join(' ')}`, fen: n.fen, san: c.san })
        walk(c, p)
      }
    }
    walk(t.root, [])
  }
  return out
}

/* ------------------------------------------------------------------
   ENGINE=1 npx vitest run src/learn: Stockfish checks every answer
   ------------------------------------------------------------------ */

class Uci {
  proc: ChildProcessWithoutNullStreams
  private buf = ''
  private waiter: { test: (l: string) => boolean; lines: string[]; done: (lines: string[]) => void } | null = null
  constructor() {
    this.proc = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js'])
    this.proc.stdout.on('data', (d: Buffer) => {
      this.buf += d.toString()
      let i: number
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i).trim()
        this.buf = this.buf.slice(i + 1)
        const w = this.waiter
        if (!w) continue
        w.lines.push(line)
        if (w.test(line)) {
          this.waiter = null
          w.done(w.lines)
        }
      }
    })
  }
  private until(test: (l: string) => boolean) {
    return new Promise<string[]>((done) => (this.waiter = { test, lines: [], done }))
  }
  async cmd(c: string, until: string, ms = 90_000) {
    const p = this.until((l) => l.startsWith(until))
    this.proc.stdin.write(c + '\n')
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error(`no ${until} after "${c}"`)), ms)))
    try {
      return await Promise.race([p, timeout])
    } finally {
      clearTimeout(timer)
    }
  }
  /** scores from the side to move, mates as ±(100000 - n) */
  async analyse(fen: string, depth: number, multipv: number, searchmoves?: string) {
    this.proc.stdin.write(`setoption name MultiPV value ${multipv}\n`)
    await this.cmd('isready', 'readyok')
    this.proc.stdin.write(`position fen ${fen}\n`)
    const lines = await this.cmd(`go depth ${depth}${searchmoves ? ' searchmoves ' + searchmoves : ''}`, 'bestmove')
    const by = new Map<number, { move: string; value: number; text: string }>()
    for (const l of lines) {
      const m = / multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/.exec(l)
      if (!m) continue
      const v = Number(m[3])
      const value = m[2] === 'mate' ? (v > 0 ? 100000 - v : -100000 - v) : v
      by.set(Number(m[1]), { move: m[4], value, text: m[2] === 'mate' ? `mate ${v}` : `${v}cp` })
    }
    return [...by.values()].sort((a, b) => b.value - a.value)
  }
  quit() {
    this.proc.kill()
  }
}

const uciOf = (fen: string, san: string) => {
  const m = new Chess(fen).move(san)
  return m.from + m.to + (m.promotion ?? '')
}

describe.runIf(process.env.ENGINE)('engine agrees with the lessons', () => {
  it(
    'checks every challenge',
    async () => {
      let sf = new Uci()
      const problems: string[] = []
      const notes: string[] = []
      try {
        await sf.cmd('uci', 'uciok')
        for (const { id, fen, step } of stepStarts()) {
          if (!step.line) continue
          // a mate in one is proven by chess.js above (any mate is accepted)
          if (step.mate && step.line.length === 1) continue
          process.stderr.write(`engine: ${id}\n`)
          try {
            const top = await sf.analyse(fen, 20, 5)
            const want = uciOf(fen, step.line[0])
            let mine = top.find((t) => t.move === want)
            if (!mine) mine = (await sf.analyse(fen, 20, 1, want))[0]
            if (!mine || !top.length) {
              problems.push(`${id}: no score for ${step.line[0]}`)
              continue
            }
            const best = top[0]
            // a "free" step demonstrates an idea: it only has to be a sound move
            const margin = step.free ? 100 : 40
            // two clearly winning moves (4 pawns or more, or mates) are both right
            const decisive = (v: number) => v >= 400
            const ok = mine.value >= best.value - margin || (decisive(best.value) && decisive(mine.value))
            if (!ok) problems.push(`${id}: ${step.line[0]} = ${mine.text}, best ${best.move} = ${best.text}`)
            if (step.free) continue
            const alts = new Set((step.alt ?? []).map((a) => uciOf(fen, a)))
            const rivals = top.filter((t) => t.move !== want && !alts.has(t.move) && (t.value >= mine!.value - 40 || (mine!.value > 90000 && t.value > 90000)))
            if (rivals.length && !step.mate) notes.push(`${id}: ${step.line[0]} (${mine.text}) — also good: ${rivals.map((r) => `${r.move} ${r.text}`).join(', ')}`)
          } catch (e) {
            problems.push(`${id}: ${(e as Error).message}`)
            // the WASM engine can die on rare positions: start a fresh one
            sf.quit()
            sf = new Uci()
            await sf.cmd('uci', 'uciok')
          }
        }
      } finally {
        sf.quit()
      }
      process.stderr.write(['', 'ENGINE NOTES', ...notes, '', 'ENGINE PROBLEMS', ...problems, ''].join('\n'))
      console.log(['', 'ENGINE NOTES', ...notes, '', 'ENGINE PROBLEMS', ...problems].join('\n'))
      expect(problems).toEqual([])
    },
    600_000,
  )
})

describe.runIf(process.env.ENGINE)('engine agrees with the opening trees', () => {
  it(
    'checks every answer',
    async () => {
      let sf = new Uci()
      const problems: string[] = []
      try {
        await sf.cmd('uci', 'uciok')
        const only = process.env.TREE
        for (const { id, fen, san } of treeAnswers()) {
          if (only && !id.startsWith(only)) continue
          try {
            const top = await sf.analyse(fen, 18, 3)
            const want = uciOf(fen, san)
            let mine = top.find((t) => t.move === want)
            if (!mine) mine = (await sf.analyse(fen, 18, 1, want))[0]
            const best = top[0]
            // an opening move only has to stay close to the best one
            const ok = mine && (mine.value >= best.value - 50 || (best.value >= 250 && mine.value >= 200))
            if (!ok) problems.push(`${id} = ${mine?.text}, best ${best.move} = ${best.text}`)
          } catch (e) {
            problems.push(`${id}: ${(e as Error).message}`)
            sf.quit()
            sf = new Uci()
            await sf.cmd('uci', 'uciok')
          }
        }
      } finally {
        sf.quit()
      }
      process.stderr.write(['', 'TREE PROBLEMS', ...problems, ''].join('\n'))
      expect(problems).toEqual([])
    },
    1_800_000,
  )
})
