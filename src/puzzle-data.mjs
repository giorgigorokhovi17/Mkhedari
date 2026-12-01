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
export const puzzleTracks = {
  mix: { label: 'Mix', description: 'A balanced session across all phases.', offset: 0 },
  rapid: { label: 'Rapid', description: 'Calculate longer lines and defensive resources.', offset: 100,
    length: ['long', 'veryLong'], themes: ['quietMove', 'defensiveMove', 'deflection', 'clearance', 'intermezzo', 'endgame'] },
  blitz: { label: 'Blitz', description: 'See short tactics under a soft time target.', offset: 0,
    length: ['short', 'oneMove'], clock: { kind: 'soft', seconds: 40, range: [30, 45], setting: 'blitzSeconds' } },
  bullet: { label: 'Bullet', description: 'Recognize simple patterns under a hard clock.', offset: -180,
    required: ['oneMove', 'short'], themes: ['mateIn1', 'hangingPiece', 'fork', 'backRankMate', 'pin'],
    clock: { kind: 'hard', seconds: 12, range: [10, 15], setting: 'bulletSeconds' } }
}
const tuning = { weaknessWeight: .40, preferenceWeight: .75, ratingWindows: [125, 250, 450, Infinity], placementCount: 10,
  placementK: 112, earlyK: 48, learningK: 32, standardK: 20, beginnerCeiling: 800, minimumRating: 400, maximumRating: 2900 }

export function today(now = Date.now()) {
  const date = new Date(now)
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}

function readRecord(state, seed = startingRating) {
  return { rating: seed, attempts: 0, solved: 0, streak: 0, best: 0, log: {}, themes: {}, days: {}, slow: 0, timeouts: 0,
    speedTotal: 0, speedCount: 0, ratedAttempts: Object.keys(state?.log || {}).length, ...(state || {}) }
}

export function migratePuzzleTracks(state) {
  if (!state) return undefined
  return { tracks: Object.fromEntries(Object.keys(puzzleTracks).map(track => {
    const saved = state.tracks ? state.tracks[track] : track === 'mix' ? state : null
    return [track, saved ? readRecord(saved) : null]
  })) }
}

export function trackPuzzleRecord(state, track = 'mix', seed = startingRating) {
  return readRecord(state?.tracks ? state.tracks[track] : track === 'mix' ? state : null, seed)
}

// The mix rating stays separate. Counts, goals and topic accuracy include every track.
export function puzzleRecord(state, seed) {
  const mix = trackPuzzleRecord(state, 'mix', seed)
  if (!state?.tracks) return mix
  const total = { ...mix, attempts: 0, solved: 0, best: 0, themes: {}, days: {} }
  for (const record of Object.values(state.tracks).filter(Boolean)) {
    total.attempts += record.attempts
    total.solved += record.solved
    total.best = Math.max(total.best, record.best)
    for (const field of ['themes', 'days']) for (const [key, item] of Object.entries(record[field] || {})) {
      const bucket = total[field][key] || { ok: 0, n: 0 }
      total[field][key] = { ok: bucket.ok + item.ok, n: bucket.n + item.n }
    }
  }
  return total
}

// Elo-style update that moves faster while the rating is still settling.
export function rate(rating, puzzleRating, won, attempts) {
  const k = attempts < tuning.placementCount ? tuning.placementK : attempts < 30 ? tuning.earlyK
    : attempts < 70 ? tuning.learningK : tuning.standardK
  const expected = 1 / (1 + 10 ** ((puzzleRating - rating) / 400))
  return Math.round(Math.max(tuning.minimumRating, Math.min(tuning.maximumRating, rating + k * ((won ? 1 : 0) - expected))))
}

export function matches(puzzle, filter) {
  if (!filter || filter.kind === 'mix' || filter.kind === 'track') return true
  const tags = puzzle[4].split(' ')
  if (filter.kind === 'lesson') return filter.tags.some(tag => tags.includes(tag))
  return tags.includes(filter.value)
}

export function pickPuzzle(puzzles, filter, { rating, log = {}, track = 'mix', exclude = [], weaknesses = [], easy = false, random = Math.random }) {
  const config = puzzleTracks[track]
  const tags = (puzzle, candidates) => candidates?.some(tag => puzzle[4].split(' ').includes(tag))
  const pool = puzzles.filter(puzzle => matches(puzzle, filter) && !exclude.includes(puzzle[0]) &&
    (!config.required || tags(puzzle, config.required)))
  const fresh = pool.filter(puzzle => !log[puzzle[0]])
  const source = fresh.length ? fresh : pool
  const simple = source.filter(puzzle => puzzle[3] <= tuning.beginnerCeiling && tags(puzzle, ['oneMove', 'short', 'mateIn1']))
  const candidates = easy && simple.length ? simple : easy && source.length
    ? [...source].sort((a, b) => a[3] - b[3]).slice(0, 24) : source
  const target = easy ? Math.min(rating, tuning.beginnerCeiling) : rating + config.offset
  const weaknessSession = weaknesses.length && random() < tuning.weaknessWeight
  for (const window of tuning.ratingWindows) {
    const near = candidates.filter(puzzle => Math.abs(puzzle[3] - target) <= window)
    if (near.length < 3 && window !== Infinity) continue
    const weak = weaknessSession ? near.filter(puzzle => tags(puzzle, weaknesses)) : []
    const preferred = near.filter(puzzle => tags(puzzle, config.length) || tags(puzzle, config.themes))
    const selection = weak.length ? weak : preferred.length && random() < tuning.preferenceWeight ? preferred : near
    return selection[Math.floor(random() * selection.length)] ?? null
  }
  return null
}

export function recordPuzzle(state, puzzle, won, now = Date.now(), { seconds, slow = false, timeout = false, speed = null } = {}) {
  const record = readRecord(state)
  const day = today(now)
  const counted = !record.log[puzzle[0]]
  const rating = counted ? rate(record.rating, puzzle[3], won, record.ratedAttempts) : record.rating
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
    ratedAttempts: record.ratedAttempts + (counted ? 1 : 0), slow: record.slow + (slow ? 1 : 0),
    timeouts: record.timeouts + (timeout ? 1 : 0), speedTotal: record.speedTotal + (speed ?? 0),
    speedCount: record.speedCount + (speed == null ? 0 : 1),
    streak, best: Math.max(record.best, streak),
    log: { ...record.log, [puzzle[0]]: { ok: won, at: now, r: rating - record.rating,
      ...(seconds != null && { seconds, slow, timeout, speed }) } },
    themes: themeStats,
    days: { ...record.days, [day]: { ok: daily.ok + (won ? 1 : 0), n: daily.n + 1 } }
  }
}

export function recordTrackPuzzle(state, puzzle, won, { track = 'mix', seed, now = Date.now(), ...timing } = {}) {
  const saved = migratePuzzleTracks(state)?.tracks || Object.fromEntries(Object.keys(puzzleTracks).map(key => [key, null]))
  return { tracks: { ...saved, [track]: recordPuzzle(trackPuzzleRecord(state, track, seed), puzzle, won && !timing.timeout, now, timing) } }
}

export function puzzleTiming(clock, elapsed, won) {
  if (!clock) return {}
  const seconds = Math.round(elapsed * 10) / 10
  const timeout = clock.kind === 'hard' && elapsed >= clock.seconds
  const slow = clock.kind === 'soft' && won && elapsed > clock.seconds
  const speed = clock.kind === 'hard' && won && !timeout ? Math.round(100 * (1 - elapsed / clock.seconds)) : null
  return { seconds, slow, timeout, speed }
}
