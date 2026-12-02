import { Chess } from 'chess.js'

/**
 * Opening trees ("parcours"): what you play, what the opponent answers most often,
 * and your answer to each reply, up to about the 8th move.
 *
 * A tree is written as a list of lines from the starting position. Tokens:
 *   Nf3        a move (SAN)
 *   Nc6@3      an opponent move and how often it is played at club level:
 *              3 = the most played, 2 = frequent, 1 = rarer, x = a common mistake
 *   {texte}    a note on the move just before
 * Lines share their first moves; a note or frequency only has to be written once.
 */

export interface TreeLineDef {
  /** shown as the step title, e.g. "Si 3...Cf6" */
  name: string
  moves: string
}

export interface TreeDef {
  id: string
  name: string
  side: 'w' | 'b'
  /** the opening guide line this tree belongs to (src/learn/openings.ts) */
  lineId?: string
  blurb: string
  lines: TreeLineDef[]
}

export interface TNode {
  san: string
  from: string
  to: string
  /** position after the move */
  fen: string
  /** 1 = first move of the game */
  ply: number
  note?: string
  weight?: number
  trap?: boolean
  children: TNode[]
  parent: TNode | null
}

export interface Leaf {
  index: number
  name: string
  /** the moves of the line, root excluded */
  path: TNode[]
  /** how likely an opponent is to steer into this line (product of the frequencies) */
  prob: number
}

export interface BuiltTree {
  def: TreeDef
  root: TNode
  leaves: Leaf[]
  errors: string[]
}

const START = new Chess().fen()

function tokens(s: string): { kind: 'move' | 'note'; text: string }[] {
  const out: { kind: 'move' | 'note'; text: string }[] = []
  const re = /\{([^}]*)\}|(\S+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) out.push(m[1] !== undefined ? { kind: 'note', text: m[1].trim() } : { kind: 'move', text: m[2] })
  return out
}

export const isMine = (side: 'w' | 'b', node: TNode) => (node.ply % 2 === 1 ? 'w' : 'b') === side

export function buildTree(def: TreeDef): BuiltTree {
  const root: TNode = { san: '', from: '', to: '', fen: START, ply: 0, children: [], parent: null }
  const errors: string[] = []
  const leaves: Leaf[] = []
  def.lines.forEach((line, li) => {
    const where = `${def.id} line ${li + 1} (${line.name})`
    let node = root
    const path: TNode[] = []
    for (const t of tokens(line.moves)) {
      if (t.kind === 'note') {
        if (node === root) errors.push(`${where}: note before any move`)
        else if (node.note && node.note !== t.text) errors.push(`${where}: two notes on ${node.san}`)
        else node.note = t.text
        continue
      }
      const [san, w] = t.text.split('@')
      const chess = new Chess(node.fen)
      let mv
      try {
        mv = chess.move(san)
      } catch {
        errors.push(`${where}: illegal ${san} after ${path.map((p) => p.san).join(' ')}`)
        return
      }
      let child = node.children.find((c) => c.san === mv.san)
      if (!child) {
        child = { san: mv.san, from: mv.from, to: mv.to, fen: chess.fen(), ply: node.ply + 1, children: [], parent: node }
        node.children.push(child)
      }
      if (w !== undefined) {
        if (isMine(def.side, child)) errors.push(`${where}: frequency on your own move ${san}`)
        const trap = w === 'x'
        const weight = trap ? 1 : Number(w)
        if (!trap && ![1, 2, 3].includes(weight)) errors.push(`${where}: bad frequency ${t.text}`)
        if ((child.weight !== undefined && child.weight !== weight) || (child.trap !== undefined && child.trap !== trap)) errors.push(`${where}: two frequencies on ${san}`)
        child.weight = weight
        child.trap = trap
      }
      node = child
      path.push(child)
    }
    if (node.children.length) errors.push(`${where}: ends inside another line`)
    if (leaves.some((l) => l.path[l.path.length - 1] === node)) errors.push(`${where}: same line twice`)
    leaves.push({ index: li, name: line.name, path, prob: 0 })
  })

  // checks on the whole tree: one answer for each of your moves, frequencies at every branch
  const walk = (n: TNode) => {
    const mine = n.children.filter((c) => isMine(def.side, c))
    if (mine.length > 1) errors.push(`${def.id}: two answers after ${line(n)}: ${mine.map((c) => c.san).join(', ')}`)
    if (n.children.length > 1) for (const c of n.children) if (c.weight === undefined) errors.push(`${def.id}: no frequency for ${c.san} after ${line(n)}`)
    n.children.forEach(walk)
  }
  walk(root)

  for (const leaf of leaves) {
    let p = 1
    for (const n of leaf.path) {
      if (isMine(def.side, n) || !n.parent || n.parent.children.length < 2) continue
      const total = n.parent.children.reduce((s, c) => s + (c.weight ?? 1), 0)
      p *= (n.weight ?? 1) / total
    }
    leaf.prob = p
  }
  return { def, root, leaves, errors }
}

export function line(n: TNode): string {
  const sans: string[] = []
  for (let x: TNode | null = n; x && x.parent; x = x.parent) sans.unshift(x.san)
  return sans.join(' ') || '(start)'
}

export function freqLabel(n: TNode): string {
  if (n.trap) return 'Erreur fréquente'
  if (n.weight === 3) return 'Le plus joué'
  if (n.weight === 2) return 'Fréquent'
  if (n.weight === 1) return 'Plus rare'
  return ''
}

/* ------------------------------------------------------------------ steps */

export type StepKind = 'discover' | 'replay' | 'review' | 'exam'

export interface TreeStep {
  id: string
  kind: StepKind
  title: string
  sub: string
  /** lines the step can use */
  leaves: number[]
  /** clean lines needed to validate the step */
  need: number
}

export const MIN_STEPS = 20
const REVIEW_EVERY = 3

export function stepsOf(tree: BuiltTree): TreeStep[] {
  const steps: TreeStep[] = []
  const n = tree.leaves.length
  let reviews = 0
  let lastReviewed = -1
  const review = (upto: number, need: number, title: string) => {
    reviews += 1
    steps.push({
      id: `v${reviews}`,
      kind: 'review',
      title,
      sub: `${need} lignes au hasard parmi les ${upto + 1} apprises, sans faute`,
      leaves: [...Array(upto + 1).keys()],
      need,
    })
    lastReviewed = upto
  }
  tree.leaves.forEach((leaf, i) => {
    steps.push({ id: `d${i}`, kind: 'discover', title: `Découvrir : ${leaf.name}`, sub: 'Joue la ligne avec les flèches et lis pourquoi', leaves: [i], need: 1 })
    steps.push({ id: `r${i}`, kind: 'replay', title: `Rejouer : ${leaf.name}`, sub: 'La même ligne, sans aide et sans faute', leaves: [i], need: 1 })
    if ((i + 1) % REVIEW_EVERY === 0 && i < n - 1) review(i, 3, `Révision ${reviews + 1}`)
  })
  const all = [...Array(n).keys()]
  if (lastReviewed < n - 1) review(n - 1, Math.min(5, n), 'Révision générale')
  while (steps.length < MIN_STEPS - 1) review(n - 1, Math.min(5, n), `Révision ${reviews + 1}`)
  steps.push({ id: 'exam', kind: 'exam', title: 'Examen final', sub: `${Math.min(6, n)} lignes de suite sans la moindre faute`, leaves: all, need: Math.min(6, n) })
  return steps
}

/** a random line among `allowed`, weighted by how often opponents play it */
export function pickLeaf(tree: BuiltTree, allowed: number[], avoid?: number, rnd = Math.random): number {
  let pool = allowed.filter((i) => i !== avoid)
  if (!pool.length) pool = allowed
  // a floor, so that rare lines still come up now and then
  const w = pool.map((i) => Math.max(tree.leaves[i].prob, 0.04))
  let r = rnd() * w.reduce((a, b) => a + b, 0)
  for (let k = 0; k < pool.length; k++) {
    r -= w[k]
    if (r <= 0) return pool[k]
  }
  return pool[pool.length - 1]
}
