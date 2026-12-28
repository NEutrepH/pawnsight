import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/** Phones and tablets: one column, the board goes from edge to edge. */
export const PHONE = '(max-width: 899.98px)'
/** Windows where an open menu would shrink the board. */
export const TIGHT = '(min-width: 900px) and (max-width: 1359.98px)'

export function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const update = () => setOn(m.matches)
    update()
    m.addEventListener('change', update)
    return () => m.removeEventListener('change', update)
  }, [query])
  return on
}

/** Biggest board that fits in `px`, each square on whole device pixels so its edges stay sharp. */
function crisp(px: number): number {
  const d = window.devicePixelRatio || 1
  return (Math.floor((Math.max(240, px) * d) / 8) * 8) / d
}

/** Side of the board: `room` returns the space available in its column, measured again on every resize. */
export function useFittedBoard(el: HTMLElement | null, room: (el: HTMLElement) => number): number {
  const [size, setSize] = useState(480)
  const roomRef = useRef(room)
  roomRef.current = room
  useLayoutEffect(() => {
    if (!el) return
    const compute = () => setSize(crisp(roomRef.current(el)))
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    window.addEventListener('resize', compute)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', compute)
    }
  }, [el])
  return size
}

/** On one-column screens the board takes the full width, unless a phone held sideways lacks the height. */
export function phoneRoom(width: number): number {
  return Math.min(width, window.innerHeight - 72)
}
