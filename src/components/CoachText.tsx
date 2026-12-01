import type { Seg } from '../lib/coach'
import { QualityIcon } from './QualityIcon'

export function Segs({ segs, onMove }: { segs: Seg[]; onMove?: (s: Extract<Seg, { kind: 'move' }>) => void }) {
  return (
    <>
      {segs.map((s, i) => {
        if (typeof s === 'string') return <span key={i}>{s}</span>
        if (s.kind === 'strong') return <b key={i}>{s.text}</b>
        if (s.kind === 'link')
          return (
            <a key={i} className="link" href={s.href} target="_blank" rel="noreferrer">
              {s.text}
            </a>
          )
        return (
          <button key={i} type="button" className="cc-movebtn" onClick={() => onMove?.(s)}>
            {s.quality && <QualityIcon q={s.quality} size={13} />}
            {s.san}
          </button>
        )
      })}
    </>
  )
}
