import { useReview } from './review'
import { applyUci } from './chess'
import { evalScore, evaluatePosition } from './analysis'
import { winFor } from './accuracy'
import { playSound } from './sound'

/** "Learn from your mistakes": check a move played on the board against the engine. */
export async function retryMove(uci: string) {
  const s = useReview.getState()
  const r = s.retry
  if (!r || !s.analysis) return
  if (r.status !== 'asking' && r.status !== 'wrong') return
  const target = r.list[r.i]
  const p = s.plies[target - 1]
  const a = s.analysis.plies[target - 1]
  const res = applyUci(p.fenBefore, uci)
  if (!res) return
  s.set({
    ply: target - 1,
    branch: { root: target - 1, moves: [{ uci, san: res.san, fen: res.fen, check: res.check, mate: res.mate, captured: res.captured }], pos: 1 },
    retry: { ...r, status: 'checking', tried: { uci, san: res.san } },
  })
  let ok = uci === a.bestUci || res.mate
  if (!ok && uci !== p.uci) {
    const ev = await evaluatePosition(res.fen, 12, 1)
    const winAfter = winFor(evalScore(ev, res.fen), p.color)
    ok = a.winBefore - winAfter <= 4
  }
  const cur = useReview.getState().retry
  if (!cur || cur.list[cur.i] !== target) return
  if (ok) {
    playSound('success')
    useReview.getState().set({ retry: { ...cur, status: 'correct' } })
  } else {
    playSound('wrong')
    useReview.getState().set({ retry: { ...cur, status: 'wrong' } })
    setTimeout(() => {
      const c = useReview.getState()
      if (c.retry?.status === 'wrong' && c.retry.list[c.retry.i] === target) c.set({ branch: null, ply: target - 1 })
    }, 900)
  }
}

export function retryNext() {
  const s = useReview.getState()
  const r = s.retry
  if (!r) return
  if (r.i + 1 < r.list.length) {
    s.set({ retry: { list: r.list, i: r.i + 1, status: 'asking' }, branch: null, ply: r.list[r.i + 1] - 1 })
  } else {
    s.set({ retry: null, branch: null })
  }
}

export function retryShow() {
  const s = useReview.getState()
  const r = s.retry
  if (!r || !s.analysis) return
  const target = r.list[r.i]
  const a = s.analysis.plies[target - 1]
  if (!a.bestPv?.length) return
  s.setBranch(target - 1, a.bestPv.slice(0, 1), 1)
  useReview.getState().set({ retry: { ...r, status: 'shown' } })
}

export function retryStop() {
  const s = useReview.getState()
  const r = s.retry
  if (!r) return
  s.set({ retry: null, branch: null, ply: r.list[r.i] })
}
