import { useEffect, useRef } from 'react'
import { Chess, type Square } from 'chess.js'
import { Chessboard, COLOR, INPUT_EVENT_TYPE } from 'cm-chessboard/src/Chessboard.js'
import { Markers } from 'cm-chessboard/src/extensions/markers/Markers.js'
import { Arrows } from 'cm-chessboard/src/extensions/arrows/Arrows.js'
import type { Color, Quality } from '../lib/types'
import { QualityIcon } from './QualityIcon'
import { asset } from '../lib/base'

export interface BoardArrow {
  from: string
  to: string
  kind: 'best' | 'threat' | 'line' | 'played'
}

export interface BoardProps {
  fen: string
  orientation: Color
  size: number
  pieceFile: string
  lastMove?: { from: string; to: string; quality?: Quality }
  /** square of a king in check / mated */
  check?: { square: string; mate: boolean }
  arrows?: BoardArrow[]
  badge?: { square: string; quality: Quality }
  /** square to highlight as a hint */
  hint?: string
  /** squares to shade (lessons) */
  squares?: string[]
  interactive?: boolean
  animate?: boolean
  onMove?: (uci: string) => void
}

/** element where cm-chessboard caches the piece sprite */
const SPRITE_ID = 'cm-chessboard-sprite'

const MARKER = (cls: string) => ({ class: cls, slice: 'markerSquare' })
const MK_CHECK = MARKER('mk-check')
const MK_MATE = MARKER('mk-mate')
const MK_LAST = MARKER('mk-last')
const MK_HINT = { class: 'mk-hint', slice: 'markerCircle' }
const MK_AREA = MARKER('mk-area')
/** square of the piece being moved */
const MK_FROM = MARKER('mk-from')
const ARROW: Record<BoardArrow['kind'], { class: string }> = {
  best: { class: 'arrow-best' },
  threat: { class: 'arrow-threat' },
  line: { class: 'arrow-line-hint' },
  played: { class: 'arrow-played' },
}
const qualityMarkers = new Map<string, { class: string; slice: string }>()
function qualityMarker(q?: Quality) {
  if (!q) return MK_LAST
  if (!qualityMarkers.has(q)) qualityMarkers.set(q, MARKER(`mk-q mk-${q}`))
  return qualityMarkers.get(q)!
}

export function Board(props: BoardProps) {
  const host = useRef<HTMLDivElement>(null)
  const board = useRef<any>(null)
  const fenRef = useRef(props.fen)
  const onMoveRef = useRef(props.onMove)
  const interactiveRef = useRef(!!props.interactive)
  fenRef.current = props.fen
  onMoveRef.current = props.onMove
  interactiveRef.current = !!props.interactive

  // create / destroy
  useEffect(() => {
    if (!host.current) return
    const pieces = asset(props.pieceFile)
    // cm-chessboard keeps one sprite in the page: drop it when the piece set changed
    const kept = document.getElementById(SPRITE_ID)
    if (kept && kept.dataset.file !== pieces) kept.remove()
    const b = new Chessboard(host.current, {
      position: props.fen,
      orientation: props.orientation === 'b' ? COLOR.black : COLOR.white,
      assetsUrl: asset('vendor/cm/'),
      style: {
        cssClass: 'pawnsight',
        showCoordinates: true,
        borderType: 'none',
        pieces: { file: pieces },
        animationDuration: 180,
      },
      extensions: [
        { class: Markers, props: { autoMarkers: null } },
        { class: Arrows, props: { headSize: 5.5, offsetTo: 0.42 } },
      ],
    })
    const sprite = document.getElementById(SPRITE_ID)
    if (sprite) sprite.dataset.file = pieces
    board.current = b
    b.enableMoveInput((event: any) => {
      switch (event.type) {
        case INPUT_EVENT_TYPE.moveInputStarted: {
          if (!interactiveRef.current) return false
          const chess = new Chess(fenRef.current)
          const moves = chess.moves({ square: event.squareFrom as Square, verbose: true })
          if (!moves.length) return false
          event.chessboard.removeMarkers(MK_FROM)
          event.chessboard.addMarker(MK_FROM, event.squareFrom)
          event.chessboard.addLegalMovesMarkers(moves)
          return true
        }
        case INPUT_EVENT_TYPE.validateMoveInput: {
          event.chessboard.removeLegalMovesMarkers()
          event.chessboard.removeMarkers(MK_FROM)
          const chess = new Chess(fenRef.current)
          try {
            const m = chess.move({ from: event.squareFrom, to: event.squareTo, promotion: 'q' })
            onMoveRef.current?.(m.from + m.to + (m.promotion ?? ''))
            return true
          } catch {
            return false
          }
        }
        case INPUT_EVENT_TYPE.moveInputCanceled:
          event.chessboard.removeLegalMovesMarkers()
          event.chessboard.removeMarkers(MK_FROM)
          return true
      }
      return true
    })
    return () => {
      b.destroy()
      board.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.pieceFile])

  useEffect(() => {
    const b = board.current
    if (!b) return
    if (b.getPosition() !== props.fen.split(' ')[0]) void b.setPosition(props.fen, props.animate !== false)
  }, [props.fen, props.animate])

  useEffect(() => {
    const b = board.current
    if (!b) return
    const want = props.orientation === 'b' ? COLOR.black : COLOR.white
    if (b.getOrientation() !== want) void b.setOrientation(want)
  }, [props.orientation])

  // markers
  const lm = props.lastMove
  useEffect(() => {
    const b = board.current
    if (!b) return
    b.removeMarkers()
    if (lm) {
      const t = qualityMarker(lm.quality)
      b.addMarker(t, lm.from)
      b.addMarker(t, lm.to)
    }
    for (const s of props.squares ?? []) b.addMarker(MK_AREA, s)
    if (props.check) b.addMarker(props.check.mate ? MK_MATE : MK_CHECK, props.check.square)
    if (props.hint) b.addMarker(MK_HINT, props.hint)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lm?.from, lm?.to, lm?.quality, props.check?.square, props.check?.mate, props.hint, props.pieceFile, (props.squares ?? []).join()])

  // arrows
  const arrowKey = (props.arrows ?? []).map((a) => a.from + a.to + a.kind).join(',')
  useEffect(() => {
    const b = board.current
    if (!b) return
    b.removeArrows()
    for (const a of props.arrows ?? []) b.addArrow(ARROW[a.kind], a.from, a.to)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrowKey, props.pieceFile, props.orientation])

  const sq = props.size / 8
  let badgeStyle: React.CSSProperties | undefined
  if (props.badge) {
    const f = props.badge.square.charCodeAt(0) - 97
    const r = Number(props.badge.square[1]) - 1
    const col = props.orientation === 'w' ? f : 7 - f
    const row = props.orientation === 'w' ? 7 - r : r
    const bsz = Math.round(sq * 0.46)
    const x = Math.min(props.size - bsz / 2 - 1, (col + 1) * sq - sq * 0.08)
    const y = Math.max(bsz / 2 + 1, row * sq + sq * 0.08)
    badgeStyle = { left: x, top: y, width: bsz, height: bsz }
  }

  return (
    <>
      <div ref={host} className="board-host" style={{ ['--sq' as string]: `${sq}px` }} />
      <div className="board-overlay">
        {props.badge && badgeStyle && (
          <div key={props.badge.square + props.badge.quality + props.fen} className="board-badge" style={badgeStyle}>
            <QualityIcon q={props.badge.quality} size={badgeStyle.width as number} />
          </div>
        )}
      </div>
    </>
  )
}
