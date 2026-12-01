// Copies runtime assets shipped inside npm packages into public/vendor
// (Stockfish WASM engine + cm-chessboard piece sprites), so Vite serves them as-is.
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const out = join(root, 'public', 'vendor')
mkdirSync(out, { recursive: true })

const sfDir = join(root, 'node_modules', 'stockfish', 'bin')
if (existsSync(sfDir)) {
  const files = readdirSync(sfDir).filter((f) => /lite-single/.test(f) && /\.(js|wasm)$/.test(f))
  mkdirSync(join(out, 'stockfish'), { recursive: true })
  for (const f of files) cpSync(join(sfDir, f), join(out, 'stockfish', f))
  // Stockfish is GPL-3: ship its licence next to the engine
  const licence = join(root, 'node_modules', 'stockfish', 'Copying.txt')
  if (existsSync(licence)) cpSync(licence, join(out, 'stockfish', 'Copying.txt'))
  console.log('[vendor] stockfish:', files.join(', ') || '(none found)')
}

const cmAssets = join(root, 'node_modules', 'cm-chessboard', 'assets')
if (existsSync(cmAssets)) {
  cpSync(cmAssets, join(out, 'cm'), { recursive: true, filter: (src) => !/\.(scss|map)$/.test(src) })
  console.log('[vendor] cm-chessboard assets copied')
}
