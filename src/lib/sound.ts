import { useSettings } from './store'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** A short filtered noise burst: sounds like a wooden piece landing. */
function knock(freq: number, gain: number, decay: number, delay = 0) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + delay
  const len = Math.floor(ac.sampleRate * (decay + 0.02))
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
  const src = ac.createBufferSource()
  src.buffer = buf
  const bp = ac.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = freq
  bp.Q.value = 3.5
  const g = ac.createGain()
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + decay)
  src.connect(bp).connect(g).connect(ac.destination)
  src.start(t)
  src.stop(t + decay + 0.03)
}

function tone(freq: number, gain: number, dur: number, delay = 0) {
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime + delay
  const o = ac.createOscillator()
  o.type = 'triangle'
  o.frequency.value = freq
  const g = ac.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ac.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export type SoundKind = 'move' | 'capture' | 'check' | 'castle' | 'end' | 'success' | 'wrong'

export function playSound(kind: SoundKind) {
  if (useSettings.getState().muted) return
  switch (kind) {
    case 'move':
      knock(900, 0.9, 0.09)
      break
    case 'castle':
      knock(900, 0.8, 0.08)
      knock(820, 0.8, 0.08, 0.09)
      break
    case 'capture':
      knock(1400, 1.2, 0.07)
      knock(650, 0.7, 0.11, 0.015)
      break
    case 'check':
      knock(1000, 0.9, 0.08)
      tone(880, 0.06, 0.18, 0.02)
      break
    case 'end':
      tone(523, 0.07, 0.25)
      tone(659, 0.07, 0.25, 0.12)
      tone(784, 0.07, 0.35, 0.24)
      break
    case 'success':
      tone(660, 0.07, 0.15)
      tone(990, 0.07, 0.25, 0.1)
      break
    case 'wrong':
      tone(220, 0.08, 0.25)
      break
  }
}
