import { Chess } from 'chess.js'

const PIECE_FR: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' }

/** English SAN to French notation: Nf3 → Cf3, e8=Q → e8=D. */
export function frSan(san: string): string {
  return san.replace(/^[KQRBN]/, (p) => PIECE_FR[p]).replace(/=([QRBN])/, (_, p: string) => '=' + PIECE_FR[p])
}

/** "1.e4 e5 2.Cf3 Cc6" from SAN moves played from the starting position. */
export function frLine(sans: string[], max = sans.length): string {
  const out: string[] = []
  sans.slice(0, max).forEach((s, i) => {
    out.push(i % 2 === 0 ? `${i / 2 + 1}.${frSan(s)}` : frSan(s))
  })
  return out.join(' ') + (sans.length > max ? ' …' : '')
}

/** Positions reached by a list of SAN moves (index 0 = start). */
export function fensOf(sans: string[], start?: string): string[] {
  const chess = new Chess(start)
  const out = [chess.fen()]
  for (const s of sans) {
    chess.move(s)
    out.push(chess.fen())
  }
  return out
}

export function turnOf(fen: string): 'w' | 'b' {
  return (fen.split(' ')[1] as 'w' | 'b') ?? 'w'
}

/** King in check (and mated?) in a position, for the board marker. */
export function checkOf(fen: string): { square: string; mate: boolean } | undefined {
  const chess = new Chess(fen)
  if (!chess.inCheck()) return undefined
  const turn = chess.turn()
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type === 'k' && sq.color === turn) return { square: sq.square, mate: chess.isCheckmate() }
  return undefined
}

export const SIDE_FR = { w: 'Blancs', b: 'Noirs' } as const

/** lichess puzzle themes in French */
export const THEME_FR: Record<string, string> = {
  mix: 'Tous les thèmes',
  mateIn1: 'Mat en 1',
  mateIn2: 'Mat en 2',
  mateIn3: 'Mat en 3',
  mateIn4: 'Mat en 4',
  mate: 'Mat',
  fork: 'Fourchette',
  pin: 'Clouage',
  skewer: 'Enfilade',
  discoveredAttack: 'Attaque à la découverte',
  doubleCheck: 'Échec double',
  hangingPiece: 'Pièce en prise',
  trappedPiece: 'Pièce piégée',
  backRankMate: 'Mat du couloir',
  smotheredMate: "Mat à l'étouffée",
  anastasiaMate: "Mat d'Anastasia",
  arabianMate: 'Mat arabe',
  bodenMate: 'Mat de Boden',
  hookMate: 'Mat du crochet',
  dovetailMate: "Mat de la queue d'aronde",
  epauletteMate: "Mat de l'épaulette",
  sacrifice: 'Sacrifice',
  deflection: 'Déviation',
  attraction: 'Attraction',
  capturingDefender: 'Élimination du défenseur',
  clearance: 'Dégagement',
  interference: 'Interférence',
  intermezzo: 'Coup intermédiaire',
  xRayAttack: 'Attaque en rayons X',
  zugzwang: 'Zugzwang',
  quietMove: 'Coup tranquille',
  defensiveMove: 'Coup de défense',
  kingsideAttack: 'Attaque sur le roque',
  queensideAttack: "Attaque à l'aile dame",
  exposedKing: 'Roi exposé',
  advancedPawn: 'Pion avancé',
  promotion: 'Promotion',
  underPromotion: 'Sous-promotion',
  castling: 'Roque',
  enPassant: 'Prise en passant',
  opening: 'Ouverture',
  middlegame: 'Milieu de partie',
  endgame: 'Finale',
  pawnEndgame: 'Finale de pions',
  rookEndgame: 'Finale de tours',
  bishopEndgame: 'Finale de fous',
  knightEndgame: 'Finale de cavaliers',
  queenEndgame: 'Finale de dames',
  queenRookEndgame: 'Finale dame et tour',
  oneMove: 'Un coup',
  short: 'Court',
  long: 'Long',
  veryLong: 'Très long',
  advantage: 'Avantage',
  crushing: 'Écrasant',
  equality: 'Égalité',
  master: 'Partie de maître',
  masterVsMaster: 'Entre maîtres',
  superGM: 'Super grand maître',
}
