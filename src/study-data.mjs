export const sample = {
  id: 'sample-scholar', color: 'b', opponent: 'Study example', outcome: 'Loss',
  timeClass: 'sample', opening: { eco: 'C20', name: 'Wayward Queen Attack' },
  pgn: '[Event "Study example"]\n[White "Sample opponent"]\n[Black "You"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0'
}

export const lessons = [
  {
    id: 'italian', name: 'Italian Game', eco: 'C50', white: true, accent: 'lavender',
    description: 'Develop with tempo, pressure f7, and get your king out of the center.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O'],
    notes: { 0: 'Claim the center and open a path for your bishop.', 2: 'Develop a knight while attacking e5.',
      4: 'Aim the bishop at f7, which starts out defended only by Black’s king.',
      6: 'Prepare a later d4 break and give the bishop a retreat on c2.',
      8: 'Support e4 after Black develops a knight to f6.', 10: 'Move your king to safety and get your rook involved.' }
  },
  {
    id: 'queens-gambit', name: 'Queen’s Gambit', eco: 'D30', white: true, accent: 'gold',
    description: 'Challenge Black’s d5 pawn and build pressure in the center.',
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3'],
    notes: { 0: 'Use a central pawn to claim space.', 2: 'Attack d5 with a pawn from the side.',
      4: 'Develop a knight and add pressure to d5.', 6: 'Develop your bishop and pin the knight to Black’s queen.',
      8: 'Support d4 and open a path for the other bishop.' }
  },
  {
    id: 'london', name: 'London System', eco: 'D02', white: true, accent: 'mint',
    description: 'Bring your dark-squared bishop outside the pawn chain before playing e3.',
    moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'e6', 'e3', 'c5', 'c3'],
    notes: { 0: 'Claim central space with the d-pawn.', 2: 'Develop a knight toward the center.',
      4: 'Place your bishop outside the pawn chain before closing it with e3.',
      6: 'Support d4 and free the other bishop.', 8: 'Reinforce d4 after Black targets it with c5.' }
  },
  {
    id: 'caro', name: 'Caro-Kann Defense', eco: 'B10', white: false, accent: 'mint',
    description: 'Build a sturdy center and develop your light-squared bishop early.',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5'],
    notes: { 1: 'Prepare d5 with the c-pawn.', 3: 'Challenge White’s e4 pawn.',
      5: 'Exchange on e4 to remove White’s broad pawn center.',
      7: 'Develop your bishop outside the pawn chain and attack the knight on e4.' }
  },
  {
    id: 'sicilian', name: 'Sicilian Defense', eco: 'B20', white: false, accent: 'lavender',
    description: 'Use your c-pawn to challenge White’s center and open the c-file.',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
    notes: { 1: 'Fight for d4 with a pawn from the side.', 3: 'Control e5 and prepare to develop a knight to f6.',
      5: 'Trade a flank pawn for White’s central pawn and open your c-file.',
      7: 'Develop with an attack on e4.', 9: 'In the Najdorf line, keep White’s pieces off b5 and prepare queenside expansion.' }
  },
  {
    id: 'french', name: 'French Defense', eco: 'C00', white: false, accent: 'gold',
    description: 'Challenge e4, then use a timely c5 break against the pawn chain.',
    moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6'],
    notes: { 1: 'Prepare d5 while keeping the option to recapture with your e-pawn.',
      3: 'Challenge White’s e4 pawn.', 5: 'Attack d4, the point where White’s central pawn chain can be undermined.',
      7: 'Develop a knight and add a second attacker to d4.' }
  },
  {
    id: 'ruy-lopez', name: 'Ruy Lopez', eco: 'C84', white: true, accent: 'gold',
    description: 'Pressure the knight that defends e5, castle early, and build a big center with c3 and d4.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3'],
    notes: { 0: 'Take the center and free your bishop and queen.', 2: 'Develop with an attack on e5.',
      4: 'Pressure the knight that defends e5. The real threat on e5 comes once your own e4 pawn is safe.',
      6: 'Keep the bishop on the a4–e8 diagonal instead of trading it for the knight.',
      8: 'Castle first. If Black takes on e4, the e-file opens toward their own king.',
      10: 'Protect e4 with the rook, so taking on e5 becomes a real threat.',
      12: 'Retreat to a strong diagonal aimed at f7.', 14: 'Prepare d4 and give the bishop a retreat square on c2.',
      16: 'Stop Bg4, so your knight on f3 keeps supporting d4.' }
  },
  {
    id: 'scotch', name: 'Scotch Game', eco: 'C45', white: true, accent: 'mint',
    description: 'Open the center at once with d4 and play against Black’s doubled pawns.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4'],
    notes: { 0: 'Claim the center.', 2: 'Develop with an attack on e5.', 4: 'Strike in the center immediately.',
      6: 'Recapture with a centralized knight.', 8: 'Trade knights to give Black doubled c-pawns.',
      10: 'Gain space and chase the knight from f6.', 12: 'Defend e5 and meet the pin on the e-file.',
      14: 'Kick the knight from its central post.' }
  },
  {
    id: 'english', name: 'English Opening', eco: 'A20', white: true, accent: 'lavender',
    description: 'Fight for d5 from the side and fianchetto your bishop on the long diagonal.',
    moves: ['c4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6', 'Nf3', 'Nc6', 'O-O'],
    notes: { 0: 'Control d5 with a flank pawn.', 2: 'Add a second piece aimed at d5.', 4: 'Prepare to put the bishop on g2.',
      6: 'Trade a wing pawn for Black’s center pawn.', 8: 'The bishop now hits the knight and the long diagonal.',
      10: 'Develop and pressure e5.', 12: 'Castle, then prepare d3 and a queenside pawn push.' }
  },
  {
    id: 'scandinavian', name: 'Scandinavian Defense', eco: 'B01', white: false, accent: 'gold',
    description: 'Challenge e4 on move one and develop quickly around your active queen.',
    moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'c6', 'Bc4', 'Bf5', 'Bd2', 'e6'],
    notes: { 1: 'Hit e4 straight away.', 3: 'Recapture with the queen.', 5: 'Retreat to a5, where the queen pins the knight on c3.',
      7: 'Develop the knight to its natural square.', 9: 'Give the queen a retreat on c7 and control d5 and b5.',
      11: 'Develop the bishop before closing it in with e6.', 13: 'A solid structure, and your light-squared bishop is already outside the pawn chain.' }
  },
  {
    id: 'kings-indian', name: 'King’s Indian Defense', eco: 'E92', white: false, accent: 'lavender',
    description: 'Let White build a center, castle quickly, then strike back with e5.',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
    notes: { 1: 'Develop and stop e4 for now.', 3: 'Prepare to fianchetto your bishop.', 5: 'The bishop aims at the center along the long diagonal.',
      7: 'Control e5 for a later pawn break.', 9: 'Castle before opening the center.', 11: 'The key break: challenge d4 right away.',
      13: 'Add pressure to d4.', 15: 'Reroute the knight toward the kingside and prepare f5.' }
  },
  {
    id: 'slav', name: 'Slav Defense', eco: 'D15', white: false, accent: 'mint',
    description: 'Defend d5 with the c-pawn, so your light-squared bishop stays free.',
    moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4', 'O-O', 'O-O'],
    notes: { 1: 'Claim the center.', 3: 'Support d5 without blocking your bishop.', 5: 'Develop with pressure on e4.',
      7: 'Take the c4 pawn. White must spend time to win it back.', 9: 'Develop the bishop outside the pawn chain first.',
      11: 'Now close the chain and open the other bishop.', 13: 'Pin the knight and fight for e4.', 15: 'Castle into safety.' }
  }
]

export const topics = {
  'Mate threats': 'Before you move, look for the opponent’s forcing checks and likely mating squares.',
  'Missed mate': 'On your turn, scan checks before you settle on a capture or a quiet move.',
  'Material loss': 'After choosing a candidate, ask what your opponent can capture and what you can take back.',
  'Opening decisions': 'Review the first turning point and find the move that addresses your opponent’s threat.',
  'Endgame decisions': 'Replay the turning point and compare king activity, pawn breaks, and promotion threats.',
  'Critical decisions': 'Compare your candidate with the opponent’s strongest reply before moving.'
}

export const endgames = [
  {
    id: 'rook-mate', name: 'Mate with a rook', white: true, accent: 'lavender', category: 'Basic checkmate',
    fen: '2k5/8/2K5/8/8/8/8/7R w - - 0 1', moves: ['Rh8#'],
    description: 'Use your king to cover the escape squares while the rook attacks along the back rank.',
    notes: { 0: 'Your king already covers b7, c7, and d7. How can the rook take away the eighth rank with check?' },
    summary: 'Rh8# covers the back rank. The king on c6 stops Black from escaping to b7, c7, or d7.'
  },
  {
    id: 'queen-mate', name: 'Mate with a queen', white: true, accent: 'mint', category: 'Basic checkmate',
    fen: 'k7/8/1QK5/8/8/8/8/8 w - - 0 1', moves: ['Qb7#'],
    description: 'Finish a queen ending by bringing the queen up to the opposing king with support.',
    notes: { 0: 'Give check on a square your king defends. Look for a queen move that covers a7 and b8 at once.' },
    summary: 'Qb7# checks the king and takes away both escape squares. Your king protects the queen from capture.'
  },
  {
    id: 'underpromotion', name: 'Avoid a promotion stalemate', white: true, accent: 'gold', category: 'Pawn endgames',
    fen: '8/k1P5/2K5/8/8/8/8/8 w - - 0 1', moves: ['c8=R'],
    description: 'Choose a promotion that keeps a winning position.',
    notes: { 0: 'After promotion, Black needs a legal move. Which piece leaves the king an escape square and has enough material to mate?' },
    summary: 'A queen covers a6 and leaves Black with no legal move. A rook allows Ka6 and still has enough material to checkmate.'
  },
  {
    id: 'ladder-mate', name: 'Ladder mate with two rooks', white: true, accent: 'gold', category: 'Basic checkmate',
    fen: '8/8/8/8/3k4/7R/8/6RK w - - 0 1', moves: ['Rg4+', 'Ke5', 'Rh5+', 'Kf6', 'Ra4', 'Ke6', 'Ra6+', 'Kd7', 'Rh7+', 'Kc8', 'Ra8#'],
    description: 'Two rooks take turns cutting off ranks until the king reaches the edge.',
    notes: { 0: 'The rook on h3 already guards the third rank. Check along the fourth rank with the other rook.',
      2: 'Now check on the fifth rank. The g-rook keeps the king off the fourth.',
      4: 'The king is getting close to your g-rook. Move it far away along the rank first.',
      6: 'Check on the sixth rank. The h-rook guards the fifth.', 8: 'Check on the seventh rank and drive the king to the edge.',
      10: 'Deliver mate on the back rank. Your h-rook covers the seventh.' },
    summary: 'The ladder: one rook guards a rank while the other checks on the next one. Move a rook away whenever the king gets close.'
  },
  {
    id: 'square-rule', name: 'Catch the pawn with the square', white: true, accent: 'mint', category: 'Pawn endgames',
    fen: '7k/8/8/p7/5K2/8/8/8 w - - 0 1', moves: ['Ke4', 'a4', 'Kd3', 'a3', 'Kc2', 'a2', 'Kb2', 'a1=Q+', 'Kxa1'],
    description: 'Picture the square from the pawn to its promotion rank. If your king can step inside, it catches the pawn.',
    notes: { 0: 'The pawn on a5 needs four moves to promote. Its square runs from a5 to e1. Step into it.',
      2: 'Head diagonally toward the promotion square.', 4: 'Diagonal moves gain ground toward both a1 and the pawn.',
      6: 'Stand next to the promotion square.', 8: 'Take the new queen.' },
    summary: 'Diagonal king moves cover two directions at once. Once your king is inside the square, the pawn cannot outrun it.'
  },
  {
    id: 'opposition', name: 'Escort the pawn home', white: true, accent: 'lavender', category: 'Pawn endgames',
    fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', moves: ['Kf8', 'Kd7', 'Kf7', 'e6+', 'Kf8', 'e7+', 'Kf7', 'e8=Q+'],
    description: 'With your king in front of the pawn on the sixth rank, step aside and walk the pawn in.',
    notes: { 1: 'Black stepped aside. Move your king to d7 to control the queening path on e7 and e8.',
      3: 'Push the pawn with check. Your king already covers e7 and e8.', 5: 'Advance again with check.',
      7: 'Promote. Your king on d7 protects the new queen.' },
    summary: 'With your king on the sixth rank in front of the pawn, the defender cannot stop it, whoever is to move.'
  },
  {
    id: 'lucena', name: 'Lucena: build a bridge', white: true, accent: 'gold', category: 'Rook endgames',
    fen: '1K6/1P1k4/8/8/8/8/r7/5R2 w - - 0 1', moves: ['Rd1+', 'Ke7', 'Rd4', 'Ra1', 'Kc7', 'Rc1+', 'Kb6', 'Rb1+', 'Kc6', 'Rc1+', 'Kb5', 'Rb1+', 'Rb4'],
    description: 'The most important winning rook ending: shelter your king from checks with your own rook.',
    notes: { 0: 'First cut the enemy king off from the pawn with a check on the d-file.',
      2: 'The key move: lift the rook to the fourth rank. It will block checks later.',
      4: 'Now step out from in front of the pawn.', 6: 'Walk toward your rook to escape the side checks.',
      8: 'Keep approaching. The checks are running out.', 10: 'One more step, and the rook can block.',
      12: 'Block the check with the rook. The bridge is built and the pawn will promote.' },
    summary: 'Cut off the king, lift the rook to the fourth rank, then use it to block the checks. White wins.'
  },
  {
    id: 'philidor', name: 'Philidor: the third-rank defense', white: false, accent: 'mint', category: 'Rook endgames',
    fen: '4k3/1r6/8/3KP3/8/8/7R/8 b - - 0 1', moves: ['Rb6', 'e6', 'Rb1', 'Kd6', 'Rd1+', 'Ke5', 'Re1+'],
    description: 'Hold a rook ending a pawn down: keep the enemy king out, then check from behind.',
    notes: { 0: 'Put your rook on the sixth rank, so the white king cannot advance.',
      2: 'Once the pawn reaches the sixth rank, it no longer shelters the king. Drop the rook all the way back to check from behind.',
      4: 'Check from behind. The king has nowhere to hide.', 6: 'Keep checking. White cannot make progress, so it is a draw.' },
    summary: 'Keep the rook on the third rank until the pawn advances, then check from behind. A textbook draw.'
  }
]

export function schedule(previous, solved, now = Date.now()) {
  const streak = solved ? (previous?.streak || 0) + 1 : 0
  const days = [1, 3, 7, 14, 30, 60]
  const interval = solved ? days[Math.min(streak - 1, days.length - 1)] * 86400000 : 600000
  return { streak, dueAt: now + interval, attempts: (previous?.attempts || 0) + 1, lastSolvedAt: solved ? now : previous?.lastSolvedAt }
}

export function orderedDrills(games, reports, attempts, now = Date.now()) {
  return games.flatMap(game => {
    const report = reports[game.id]
    const seen = new Set()
    return [...(report?.moments || []), ...(report?.drills || [])].filter(item => !seen.has(item.ply) && seen.add(item.ply))
      .map(moment => ({ ...moment, id: game.id + '#' + moment.ply, game }))
  }).sort((first, second) => {
    const a = attempts[first.id]?.dueAt || 0
    const b = attempts[second.id]?.dueAt || 0
    return Number(a > now) - Number(b > now) || a - b || second.impact - first.impact
  })
}

export function trainingFocus(drills) {
  const groups = new Map()
  for (const drill of drills) {
    const games = groups.get(drill.theme) || new Set()
    games.add(drill.game.id)
    groups.set(drill.theme, games)
  }
  return [...groups.entries()].map(([theme, games]) => ({ theme, count: games.size }))
    .sort((first, second) => second.count - first.count)
}
