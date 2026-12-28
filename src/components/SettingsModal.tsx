import { useEffect, useState } from 'react'
import { asset } from '../lib/base'
import { BOARD_THEMES, NAME_PRESETS, PIECE_SETS, QUALITY_ORDER, qualityNames, useSettings, type BoardTheme, type NamePreset, type PieceSet } from '../lib/store'
import { QualityIcon, QUALITY_INK } from './QualityIcon'
import { Bolt, Close, Flag, Flip, Pencil, Refresh, Search, Share, Volume, ArrowRight, Eye, Users } from './Icons'

type Section = 'game' | 'review' | 'style'

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" data-on={on ? 1 : 0} onClick={() => onChange(!on)} />
  )
}

export function SettingsModal(props: {
  onClose: () => void
  onFlip: () => void
  onRecompute: () => void
  onShare: () => void
  canRecompute: boolean
}) {
  const [sec, setSec] = useState<Section>('game')
  const s = useSettings()
  const names = qualityNames(s)
  const [editing, setEditing] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [props])

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && props.onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="modal-head">
          <h2 className="modal-title" id="settings-title">
            Review settings
          </h2>
          <button className="modal-close" onClick={props.onClose} aria-label="Close">
            <Close size={13} />
          </button>
        </div>
        <div className="seg" role="tablist" aria-label="Settings sections">
          {(
            [
              ['game', 'Game', <Flag key="f" size={13} />],
              ['review', 'Review', <Search key="s" size={13} />],
              ['style', 'Style', <Pencil key="p" size={13} />],
            ] as const
          ).map(([id, label, icon]) => (
            <button key={id} role="tab" className="key" data-state={sec === id ? 'selected' : undefined} onClick={() => setSec(id)}>
              {icon}
              {label}
            </button>
          ))}
        </div>

        {sec === 'game' && (
          <div>
            <button className="set-row" onClick={props.onFlip}>
              <Flip /> <span className="grow">Flip board</span>
            </button>
            <button className="set-row" onClick={() => s.set({ muted: !s.muted })}>
              <Volume muted={s.muted} /> <span className="grow">{s.muted ? 'Unmute sound' : 'Mute sound'}</span>
            </button>
            <button className="set-row" onClick={props.onRecompute} disabled={!props.canRecompute} style={{ opacity: props.canRecompute ? 1 : 0.5 }}>
              <Refresh /> <span className="grow">Recompute analysis</span>
            </button>
            <button className="set-row" onClick={props.onShare}>
              <Share /> <span className="grow">Share</span>
            </button>
            <div className="set-row">
              <Users size={14} /> <span className="grow">Ask who's playing when the app opens</span>
              <Toggle label="Ask who's playing when the app opens" on={s.askWho} onChange={(v) => s.set({ askWho: v })} />
            </div>
          </div>
        )}

        {sec === 'review' && (
          <div>
            <div className="set-row">
              <Bolt size={14} /> <span className="grow">Live engine</span>
              <Toggle label="Live engine" on={s.liveEngine} onChange={(v) => s.set({ liveEngine: v })} />
            </div>
            <div className="set-row">
              <ArrowRight size={14} /> <span className="grow">Show best moves</span>
              <Toggle label="Show best moves" on={s.showBest} onChange={(v) => s.set({ showBest: v })} />
            </div>
            <div className="set-row">
              <Bolt size={14} /> <span className="grow">Engine depth</span>
              <div className="radio-row" role="tablist" aria-label="Engine depth">
                {([20, 25, 30] as const).map((d) => (
                  <button key={d} className="key radio-key" data-state={s.engineDepth === d ? 'selected' : undefined} onClick={() => s.set({ engineDepth: d })}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className="set-row">
              <Eye size={14} /> <span className="grow">Board animations</span>
              <Toggle label="Board animations" on={s.animations} onChange={(v) => s.set({ animations: v })} />
            </div>
            <div className="set-row">
              <ArrowRight size={14} /> <span className="grow">Threat arrows</span>
              <Toggle label="Threat arrows" on={s.threatArrows} onChange={(v) => s.set({ threatArrows: v })} />
            </div>
          </div>
        )}

        {sec === 'style' && (
          <div>
            <div className="set-row">
              <span className="grow">Board theme</span>
              <div className="radio-row">
                {(Object.keys(BOARD_THEMES) as BoardTheme[]).map((k) => {
                  const t = BOARD_THEMES[k]
                  return (
                    <button
                      key={k}
                      aria-label={t.name}
                      title={t.name}
                      onClick={() => s.set({ boardTheme: k })}
                      style={{
                        padding: 2,
                        borderRadius: 7,
                        border: `2px solid ${s.boardTheme === k ? 'var(--amber)' : 'transparent'}`,
                        background: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <span className="swatch">
                        <i style={{ background: t.light }} />
                        <i style={{ background: t.dark }} />
                        <i style={{ background: t.dark }} />
                        <i style={{ background: t.light }} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="set-row set-col">
              <span>Piece theme</span>
              <div className="radio-row" style={{ marginTop: 8 }}>
                {(Object.keys(PIECE_SETS) as PieceSet[]).map((k) => (
                  <button key={k} className="key radio-key" data-state={s.pieceSet === k ? 'selected' : undefined} onClick={() => s.set({ pieceSet: k })} aria-label={PIECE_SETS[k].name}>
                    <svg viewBox="0 0 40 40" width="26" height="26" aria-hidden>
                      <use href={`${asset(PIECE_SETS[k].file)}#wn`} />
                    </svg>
                    {PIECE_SETS[k].name}
                  </button>
                ))}
              </div>
            </div>
            <div className="set-row set-col">
              <span>Quality names</span>
              <div className="radio-row" role="radiogroup" aria-label="Quality names" style={{ marginTop: 8 }}>
                {(
                  [
                    ['fun', 'Fun'],
                    ['common', 'Common'],
                    ['custom', 'Custom'],
                  ] as [NamePreset, string][]
                ).map(([k, label]) => (
                  <button
                    key={k}
                    role="radio"
                    aria-checked={s.namePreset === k}
                    className="key radio-key"
                    data-state={s.namePreset === k ? 'selected' : undefined}
                    onClick={() => {
                      if (k === 'custom' && s.namePreset !== 'custom') s.set({ namePreset: 'custom', customNames: { ...names } })
                      else s.set({ namePreset: k })
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="quality-grid">
                {QUALITY_ORDER.map((q) => (
                  <div className="quality-item" key={q}>
                    <QualityIcon q={q} size={16} />
                    {editing === q ? (
                      <input
                        autoFocus
                        defaultValue={names[q]}
                        maxLength={16}
                        onBlur={(e) => {
                          const v = e.currentTarget.value.trim()
                          const base = s.namePreset === 'custom' ? s.customNames : { ...(NAME_PRESETS[s.namePreset as 'fun' | 'common'] ?? NAME_PRESETS.fun) }
                          s.set({ namePreset: 'custom', customNames: { ...base, [q]: v || names[q] } })
                          setEditing(null)
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
                      />
                    ) : (
                      <button className="quality-rename" style={{ color: QUALITY_INK[q] }} onClick={() => setEditing(q)} aria-label="Click to rename">
                        {names[q]} <Pencil size={11} style={{ color: 'var(--inkDim)' }} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
