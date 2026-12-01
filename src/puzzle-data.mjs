// Puzzle metadata and the adaptive puzzle rating.

export const phases = {
  opening: { label: 'Opening', text: 'Punish early mistakes, traps, and loose pieces in the first moves.' },
  middlegame: { label: 'Middlegame', text: 'Tactics and attacks when all the pieces are still on the board.' },
  endgame: { label: 'Endgame', text: 'Precise technique with few pieces left: promotion, opposition, mating nets.' }
}

export const themeGroups = [
  { label: 'Checkmates', themes: ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'smotheredMate', 'kingsideAttack', 'exposedKing'] },
  { label: 'Tactics', themes: ['fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'hangingPiece', 'trappedPiece',
    'sacrifice', 'deflection', 'attraction', 'capturingDefender', 'clearance', 'interference', 'intermezzo', 'xRayAttack'] },
  { label: 'Calculation and defense', themes: ['defensiveMove', 'quietMove', 'zugzwang', 'advancedPawn', 'promotion', 'enPassant'] },
  { label: 'Endgames', themes: ['pawnEndgame', 'rookEndgame', 'bishopEndgame', 'knightEndgame', 'queenEndgame'] }
]

export const themes = {
  mateIn1: { label: 'Mate in 1', text: 'Find the checkmate in one move.' },
  mateIn2: { label: 'Mate in 2', text: 'A forcing two-move checkmate.' },
  mateIn3: { label: 'Mate in 3', text: 'Calculate a three-move mating attack.' },
  backRankMate: { label: 'Back-rank mate', text: 'The king is trapped behind its own pawns.' },
  smotheredMate: { label: 'Smothered mate', text: 'A knight mates a king boxed in by its own pieces.' },
  kingsideAttack: { label: 'Kingside attack', text: 'Break open the castled king.' },
  exposedKing: { label: 'Exposed king', text: 'Hunt a king without pawn cover.' },
  fork: { label: 'Fork', text: 'One piece attacks two targets at once.' },
  pin: { label: 'Pin', text: 'A piece cannot move without exposing something more valuable.' },
  skewer: { label: 'Skewer', text: 'Attack a valuable piece and win the one behind it.' },
  discoveredAttack: { label: 'Discovered attack', text: 'Move one piece to unleash another.' },
  doubleCheck: { label: 'Double check', text: 'Two pieces give check; the king must move.' },
  hangingPiece: { label: 'Hanging piece', text: 'Spot and take the undefended piece.' },
  trappedPiece: { label: 'Trapped piece', text: 'A piece with no safe square can be won.' },
  sacrifice: { label: 'Sacrifice', text: 'Give material to get something bigger.' },
  deflection: { label: 'Deflection', text: 'Lure a defender away from its duty.' },
  attraction: { label: 'Attraction', text: 'Drag a piece onto a fatal square.' },
  capturingDefender: { label: 'Remove the defender', text: 'Capture the piece that holds everything together.' },
  clearance: { label: 'Clearance', text: 'Clear a square or line for another piece.' },
  interference: { label: 'Interference', text: 'Block the line between two enemy pieces.' },
  intermezzo: { label: 'In-between move', text: 'Insert a stronger move before the expected recapture.' },
  xRayAttack: { label: 'X-ray', text: 'A piece attacks through another piece.' },
  defensiveMove: { label: 'Defensive move', text: 'Find the only move that holds.' },
  quietMove: { label: 'Quiet move', text: 'A strong move without check or capture.' },
  zugzwang: { label: 'Zugzwang', text: 'Every move makes the opponent’s position worse.' },
  advancedPawn: { label: 'Advanced pawn', text: 'Use or stop a pawn close to promotion.' },
  promotion: { label: 'Promotion', text: 'Get a pawn to the last rank.' },
  enPassant: { label: 'En passant', text: 'The special pawn capture.' },
  pawnEndgame: { label: 'Pawn endgames', text: 'Kings and pawns only: opposition and races.' },
  rookEndgame: { label: 'Rook endgames', text: 'The most common endgame in practice.' },
  bishopEndgame: { label: 'Bishop endgames', text: 'Good and bad bishops, color complexes.' },
  knightEndgame: { label: 'Knight endgames', text: 'Knight forks and outposts with few pieces.' },
  queenEndgame: { label: 'Queen endgames', text: 'Checks, perpetuals, and queen technique.' }
}

export const startingRating = 1200
export const dailyGoal = 10

export function today(now = Date.now()) {
  const date = new Date(now)
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}

export function puzzleRecord(state) {
  return { rating: startingRating, attempts: 0, solved: 0, streak: 0, best: 0, log: {}, themes: {}, days: {}, ...(state || {}) }
}

// Elo-style update that moves faster while the rating is still settling.
export function rate(rating, puzzleRating, won, attempts) {
  const k = attempts < 20 ? 48 : attempts < 60 ? 32 : 20
  const expected = 1 / (1 + 10 ** ((puzzleRating - rating) / 400))
  return Math.round(rating + k * ((won ? 1 : 0) - expected))
}

export function matches(puzzle, filter) {
  if (!filter || filter.kind === 'mix') return true
  return puzzle[4].split(' ').includes(filter.value)
}

export function pickPuzzle(puzzles, filter, rating, log, exclude, random = Math.random) {
  const pool = puzzles.filter(puzzle => matches(puzzle, filter) && puzzle[0] !== exclude)
  const fresh = pool.filter(puzzle => !log[puzzle[0]])
  const source = fresh.length ? fresh : pool
  for (const window of [125, 250, 450, 4000]) {
    const near = source.filter(puzzle => Math.abs(puzzle[3] - rating) <= window)
    if (near.length >= 3 || window === 4000) return near[Math.floor(random() * near.length)] || source[0] || null
  }
  return null
}

export function recordPuzzle(state, puzzle, won, now = Date.now()) {
  const record = puzzleRecord(state)
  const day = today(now)
  const counted = !record.log[puzzle[0]]
  const rating = counted ? rate(record.rating, puzzle[3], won, record.attempts) : record.rating
  const themeStats = { ...record.themes }
  for (const theme of puzzle[4].split(' ')) {
    const current = themeStats[theme] || { ok: 0, n: 0 }
    themeStats[theme] = { ok: current.ok + (won ? 1 : 0), n: current.n + 1 }
  }
  const daily = record.days[day] || { ok: 0, n: 0 }
  const streak = won ? record.streak + 1 : 0
  return {
    ...record, rating,
    attempts: record.attempts + 1, solved: record.solved + (won ? 1 : 0),
    streak, best: Math.max(record.best, streak),
    log: { ...record.log, [puzzle[0]]: { ok: won, at: now, r: rating - record.rating } },
    themes: themeStats,
    days: { ...record.days, [day]: { ok: daily.ok + (won ? 1 : 0), n: daily.n + 1 } }
  }
}
