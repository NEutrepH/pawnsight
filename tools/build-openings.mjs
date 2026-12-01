// Builds public/data/openings.json from the lichess chess-openings TSV files (CC0).
// Usage: node tools/build-openings.mjs <dir-with-a..e.tsv>
// Output: { names: { [epd]: [eco, name] }, book: [epd, ...] }
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Chess } from 'chess.js'

const dir = process.argv[2]
if (!dir) throw new Error('missing TSV directory')

const epd = (fen) => fen.split(' ').slice(0, 4).join(' ')
const names = {}
const book = new Set()

for (const f of ['a', 'b', 'c', 'd', 'e']) {
  const lines = readFileSync(join(dir, `${f}.tsv`), 'utf8').split('\n').slice(1)
  for (const line of lines) {
    if (!line.trim()) continue
    const [eco, name, pgn] = line.split('\t')
    const chess = new Chess()
    const sans = pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/)
    let ok = true
    for (const san of sans) {
      try { chess.move(san) } catch { ok = false; break }
      book.add(epd(chess.fen()))
    }
    if (!ok) { console.warn('skip', eco, name); continue }
    const key = epd(chess.fen())
    // keep the shortest (most general) name when two lines reach the same position
    if (!names[key] || names[key][1].length > name.length) names[key] = [eco, name]
  }
}

const out = { names, book: [...book].filter((k) => !names[k]) }
const target = new URL('../public/data/openings.json', import.meta.url).pathname
writeFileSync(target, JSON.stringify(out))
console.log('named positions:', Object.keys(names).length, 'book positions:', book.size, 'bytes:', JSON.stringify(out).length)
