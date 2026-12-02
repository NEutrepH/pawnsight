export type ArrowSpec = [string, string] | [string, string, 'best' | 'threat' | 'line']

export interface LessonStep {
  /** what the coach says (supports **bold**) */
  say: string
  /** position; when left out, the step starts where the previous one ended */
  fen?: string
  /** board orientation for this step (default: the side to move in a challenge, else the lesson's side) */
  side?: 'w' | 'b'
  arrows?: ArrowSpec[]
  squares?: string[]
  /** a challenge: player move, opponent reply, player move… (SAN) */
  line?: string[]
  /** other first moves that are also right (SAN) */
  alt?: string[]
  /** any checkmate is accepted */
  mate?: boolean
  hint?: string
  /** said once the challenge is solved */
  win?: string
  /** a rule to try out rather than a best move: the engine check skips it */
  free?: boolean
}

export interface Lesson {
  id: string
  title: string
  summary: string
  side?: 'w' | 'b'
  /** lichess puzzle theme to practise once the lesson is done */
  practice?: string
  steps: LessonStep[]
}

export type Tone = 'green' | 'red' | 'blue' | 'amber' | 'purple' | 'teal' | 'orange' | 'pink'

export interface Course {
  id: string
  title: string
  level: 'Intermédiaire' | 'Avancé'
  blurb: string
  tone: Tone
  lessons: Lesson[]
}

export type OpeningLevel = 'Facile' | 'Moyen' | 'Ambitieux'

export interface OpeningLine {
  id: string
  name: string
  /** the side you play with this line */
  side: 'w' | 'b'
  /** for White: the first move family; for Black: what White plays */
  group: string
  /** our advice for this group */
  pick?: boolean
  level: OpeningLevel
  /** main line from the starting position (SAN) */
  moves: string[]
  idea: string
  plans: string[]
  traps?: string[]
}

export interface OpeningGroup {
  id: string
  side: 'w' | 'b'
  title: string
  /** moves that lead to the position where the choice is made (SAN) */
  at: string[]
  note?: string
}
