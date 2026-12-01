// Builds src/puzzles.json from the Lichess puzzle database (CC0): https://database.lichess.org/#puzzles
// Usage: node scripts/build-puzzles.mjs <path to lichess_db_puzzle.csv.zst>
import { createReadStream, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createZstdDecompress } from 'node:zlib'

const source = process.argv[2]
if (!source) throw new Error('Pass the path to lichess_db_puzzle.csv.zst')

const featured = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'discoveredAttack', 'hangingPiece',
  'sacrifice', 'deflection', 'attraction', 'backRankMate', 'smotheredMate', 'promotion', 'advancedPawn',
  'defensiveMove', 'quietMove', 'trappedPiece', 'xRayAttack', 'zugzwang', 'intermezzo', 'clearance',
  'capturingDefender', 'doubleCheck', 'exposedKing', 'kingsideAttack', 'interference', 'underPromotion',
  'rookEndgame', 'pawnEndgame', 'queenEndgame', 'bishopEndgame', 'knightEndgame', 'enPassant', 'castling']
const bandCap = { opening: 110, middlegame: 160, endgame: 150 }
const easyBandCap = { opening: 175, middlegame: 250, endgame: 220 }
const easyThemes = ['oneMove', 'mateIn1', 'hangingPiece', 'fork']
const themeFloor = 70
const buckets = new Map()
const themeCounts = new Map()
const puzzles = []
let rows = 0

// The file opens with a 12-byte skippable frame and ends with a seek-table frame; Node's decoder rejects both.
const decoder = createZstdDecompress()
createReadStream(source, { start: 12 }).pipe(decoder)
decoder.on('error', error => { if (rows < 1000) throw error; decoder.push(null) })
const lines = createInterface({ input: decoder, crlfDelay: Infinity })
for await (const line of lines) {
  rows += 1
  if (rows === 1 || !line) continue
  const [id, fen, moves, rating, deviation, popularity, plays, themeText, , openingTags] = line.split(',')
  if (!themeText) continue
  const r = Number(rating)
  if (!Number.isInteger(r) || r <= 0 || r > 2900) continue
  const themes = themeText.split(' ')
  const easy = r <= 800
  const simple = themes.some(theme => easyThemes.includes(theme))
  if (Number(deviation) > (easy ? 120 : 80) || Number(popularity) < (easy ? 70 : 85) || Number(plays) < (easy ? (simple ? 30 : 100) : 800)) continue
  const phase = ['opening', 'middlegame', 'endgame'].find(name => themes.includes(name))
  if (!phase || moves.split(' ').length > 10) continue
  const key = phase + ':' + Math.floor(r / 200)
  const inBucket = buckets.get(key) || 0
  const needsTheme = themes.some(theme => featured.includes(theme) && (themeCounts.get(theme) || 0) < themeFloor)
  const cap = (easy ? easyBandCap : bandCap)[phase]
  if (inBucket >= cap && !needsTheme) continue
  if (easy && !simple && inBucket >= Math.floor(cap / 2) && !needsTheme) continue
  buckets.set(key, inBucket + 1)
  for (const theme of themes) themeCounts.set(theme, (themeCounts.get(theme) || 0) + 1)
  const kept = themes.filter(theme => featured.includes(theme) || ['opening', 'middlegame', 'endgame', 'short', 'long', 'veryLong', 'oneMove', 'crushing', 'advantage', 'equality', 'mate'].includes(theme))
  const opening = phase === 'opening' && openingTags ? openingTags.split(' ')[0].replaceAll('_', ' ') : undefined
  puzzles.push(opening ? [id, fen, moves, r, kept.join(' '), opening] : [id, fen, moves, r, kept.join(' ')])
}

puzzles.sort((a, b) => a[3] - b[3])
writeFileSync(new URL('../src/puzzles.json', import.meta.url), JSON.stringify(puzzles))
console.log('Scanned', rows, 'rows; kept', puzzles.length, 'puzzles')
console.log(Object.fromEntries([...buckets.entries()].sort()))
console.log(Object.fromEntries(featured.map(theme => [theme, themeCounts.get(theme) || 0])))
