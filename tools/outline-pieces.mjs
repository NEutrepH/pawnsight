// Makes the piece sets easier to see: white pieces get a black outline, black
// pieces get a white one, and every piece is drawn a little bigger.
//
//   node tools/outline-pieces.mjs      reads cm-chessboard's sprites, writes public/pieces/
//
// The outline is a second copy of each silhouette placed behind the piece, with
// a thicker stroke: it follows the whole contour and never crosses the inside.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** All widths are in sprite units (one square = 40). */
export const LOOK = {
  zoom: 1.08,
  white: { outline: '#000000', width: 0.8, fill: '#ffffff', line: '#0c0c0c', lineWidth: 1.2 },
  black: { outline: '#ffffff', width: 1.5, fill: '#34302d', line: '#000000', lineWidth: 1.1, shine: 0.5 },
}
/** the Standard queen already fills its square, so that set keeps its size */
const ZOOM = { staunty: 1.08, standard: 1 }

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
const drop = (tag, ...names) => names.reduce((t, n) => t.replace(new RegExp(`\\s${n}="[^"]*"`, 'g'), ''), tag)
const put = (tag, attrs) => {
  const clean = drop(tag, ...Object.keys(attrs))
  const text = Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('')
  return clean.replace(/\s*(\/?)>$/, `${text}$1>`)
}
const n = (x) => String(Math.round(x * 1000) / 1000)

/** Splits a sprite into its pieces: [{ id, open, body, start, end }]. */
function pieces(svg) {
  const out = []
  for (const m of svg.matchAll(/<g\b[^>]*\sid="([wb][kqbnrp])"[^>]*>/g)) {
    let i = m.index + m[0].length
    let depth = 1
    while (depth) {
      const t = /<g\b[^>]*>|<\/g>/g
      t.lastIndex = i
      const hit = t.exec(svg)
      i = hit.index + hit[0].length
      if (hit[0] === '</g>') depth--
      else if (!hit[0].endsWith('/>')) depth++
    }
    out.push({ id: m[1], open: m[0], body: svg.slice(m.index + m[0].length, i - 4), start: m.index, end: i })
  }
  return out
}

/** scale and offset of a piece group, whatever way it is written */
function place(open) {
  const t = attr(open, 'transform') ?? ''
  const mat = /matrix\(([^)]+)\)/.exec(t)
  if (mat) {
    const [a, , , d, e, f] = mat[1].split(/[ ,]+/).map(Number)
    return { sx: a, sy: d, x: e, y: f }
  }
  const tr = /translate\(([^)]+)\)/.exec(t)
  const [x, y] = tr ? tr[1].split(/[ ,]+/).map(Number) : [0, 0]
  return { sx: 1, sy: 1, x, y }
}

const SHAPE = /<(path|rect|circle|ellipse|polygon|polyline|line)\b[^>]*>/g

function outlined(piece, look) {
  const side = piece.id[0] === 'w' ? look.white : look.black
  const p = place(piece.open)
  const z = look.zoom
  const move = `matrix(${n(p.sx * z)},0,0,${n(p.sy * z)},${n(p.x * z + 20 * (1 - z))},${n(p.y * z + 20 * (1 - z))})`
  const inherited = Number(attr(piece.open, 'stroke-width') ?? 0)
  const shapes = piece.body.match(SHAPE) ?? []
  const drawn = shapes.some((s) => attr(s, 'stroke') && attr(s, 'fill') && attr(s, 'stroke-width'))
  const staunty = drawn && !/stroke-linecap/.test(piece.open)

  let behind
  let front = piece.body
  if (staunty) {
    // the shapes with a stroke are the silhouette, the others are light and shade
    behind = shapes
      .filter((s) => attr(s, 'stroke'))
      .map((s) =>
        put(drop(s, 'id', 'style', 'opacity').replace(/\s*\/?>$/, '/>'), {
          'stroke-width': n(Number(attr(s, 'stroke-width')) * side.lineWidth + (2 * side.width) / p.sx),
        }),
      )
      .map((s) => drop(s, 'fill', 'stroke', 'stroke-linejoin', 'stroke-linecap'))
      .join('')
    front = piece.body.replace(SHAPE, (s) => {
      if (attr(s, 'stroke')) return put(s, { fill: side.fill, stroke: side.line, 'stroke-width': n(Number(attr(s, 'stroke-width')) * side.lineWidth) })
      if (side.shine && attr(s, 'fill') === '#ffffff') return put(s, { opacity: side.shine })
      return s
    })
  } else {
    behind = shapes
      .filter((s) => attr(s, 'opacity') !== '0' && attr(s, 'fill') !== 'transparent')
      .map((s) => {
        const w = Number(attr(s, 'stroke-width') ?? (inherited || 1.5))
        const flat = drop(s, 'id', 'style', 'fill', 'stroke', 'stroke-linejoin', 'stroke-linecap').replace(/\s*\/?>$/, '/>')
        return put(flat, { 'stroke-width': n(w + 2 * side.width), ...(s.startsWith('<line') ? { fill: 'none' } : {}) })
      })
      .join('')
  }
  const open = put(piece.open, { transform: move })
  const back = `<g fill="${side.outline}" stroke="${side.outline}" stroke-linejoin="round" stroke-linecap="round">${behind}</g>`
  return `${open}${back}${front}</g>`
}

export function outlineSprite(svg, look = LOOK) {
  let out = svg
  for (const p of pieces(svg).reverse()) out = out.slice(0, p.start) + outlined(p, look) + out.slice(p.end)
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const from = join(root, 'node_modules', 'cm-chessboard', 'assets', 'pieces')
  const to = join(root, 'public', 'pieces')
  mkdirSync(to, { recursive: true })
  const note = '\nModified for Pawnsight (tools/outline-pieces.mjs): contrasting outlines, darker black pieces, slightly bigger.\n'
  for (const set of ['staunty', 'standard']) {
    const svg = readFileSync(join(from, `${set}.svg`), 'utf8')
    const marked = svg.includes('-->') ? svg.replace('-->', `${note}-->`) : svg.replace(/<svg\b/, `<!--${note}-->\n<svg`)
    writeFileSync(join(to, `${set}.svg`), outlineSprite(marked, { ...LOOK, zoom: ZOOM[set] }))
    console.log('[pieces]', set)
  }
}
