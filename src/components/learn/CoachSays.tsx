import { CoachAvatar } from '../CoachAvatar'

/** Coach text with **bold** parts. */
export function rich(text: string) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
}

export function CoachSays({ text, mood = 'happy', size = 72 }: { text: string; mood?: 'happy' | 'sad' | 'wow'; size?: number }) {
  return (
    <div className="coach-row learn-coach">
      <div className="coach-ava">
        <CoachAvatar size={size} mood={mood} />
      </div>
      <div className="balloon balloon-fade" key={text}>
        <span className="balloon-tail" />
        <p>{rich(text)}</p>
      </div>
    </div>
  )
}
