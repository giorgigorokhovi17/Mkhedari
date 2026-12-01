import { Chess } from 'chess.js'

const after = (...moves) => {
  const chess = new Chess()
  for (const move of moves) chess.move(move)
  return chess.fen()
}

const step = (fen, move, note, target = false) => ({ fen, move, note, target })
const lesson = (id, name, description, tags, exercises) => ({ id: 'learn-' + id, name, description, tags, exercises })

export const starterLessons = [
  lesson('pawn', 'The pawn', 'Advance straight ahead, capture diagonally, and use the two-square move from home.', ['pawnEndgame', 'advancedPawn', 'hangingPiece'], [
    step(after(), 'e2e4', 'From its starting square, your pawn can advance two squares if both are empty. Collect e4.', true),
    step('4k3/8/8/8/4P3/8/8/4K3 w - - 0 1', 'e4e5', 'Once it has left home, a pawn advances just one square. Collect e5.', true),
    step('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5', 'Pawns capture one square diagonally forward. Take the pawn on d5.', true)
  ]),
  lesson('knight', 'The knight', 'The knight moves in an L and can jump over pieces.', ['knightEndgame', 'fork'], [
    step(after(), 'g1f3', 'The pieces in front of your knight cannot stop it. Jump to f3.', true),
    step('4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', 'd4f5', 'Move two files and one rank. Collect f5.', true)
  ]),
  lesson('bishop', 'The bishop', 'Slide diagonally. A bishop stays on the same square color for the whole game.', ['bishopEndgame', 'pin', 'skewer'], [
    step('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1', 'c1g5', 'Count along the diagonal from c1 to g5.', true),
    step('4k3/8/8/8/6B1/8/8/4K3 w - - 0 1', 'g4d1', 'Take the diagonal back toward your own side. Collect d1.', true)
  ]),
  lesson('rook', 'The rook', 'Slide along ranks and files until a piece stops you.', ['rookEndgame', 'backRankMate'], [
    step('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a6', 'Collect a6 by sliding straight up the a-file.', true),
    step('4k3/8/R7/8/8/8/8/4K3 w - - 0 1', 'a6f6', 'Now slide along the sixth rank. Collect f6.', true)
  ]),
  lesson('queen', 'The queen', 'Combine the straight moves of a rook with the diagonal moves of a bishop.', ['queenEndgame', 'mateIn1'], [
    step('4k3/8/8/8/8/8/8/3QK3 w - - 0 1', 'd1d5', 'Collect d5 with a straight queen move.', true),
    step('4k3/8/8/3Q4/8/8/8/4K3 w - - 0 1', 'd5g2', 'Collect g2 with a diagonal queen move.', true)
  ]),
  lesson('king', 'The king', 'Step one square in any direction. The king can never move into attack.', ['pawnEndgame', 'endgame'], [
    step('4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'e1f2', 'Collect f2 with one diagonal step.', true),
    step('8/8/4k3/8/4K3/8/8/8 w - - 0 1', 'e4f4', 'The two kings cannot touch. Step to f4, which Black’s king cannot attack.', true)
  ]),
  lesson('captures', 'Captures and piece values', 'A pawn is worth 1, a knight or bishop 3, a rook 5, and a queen 9. The king cannot be captured.', ['hangingPiece', 'fork'], [
    step('4k3/8/8/8/q2R3p/8/8/4K3 w - - 0 1', 'd4a4', 'Your rook can take the pawn or the queen. Take the more valuable piece.'),
    step('4k3/8/8/4b3/8/5N2/8/4K3 w - - 0 1', 'f3e5', 'A capture follows the attacker’s normal movement. Jump onto the undefended bishop.')
  ]),
  lesson('check', 'Check and getting out of check', 'A check attacks the king. Escape by moving the king, capturing the attacker, or blocking a sliding attack.', ['defensiveMove', 'mateIn1'], [
    step('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8', 'Slide along the a-file to give check across the eighth rank.'),
    step('4k3/8/8/8/1b6/8/2P5/R3K3 w Q - 0 1', 'c2c3', 'Black’s bishop checks down a diagonal. Block it by moving your pawn to c3.'),
    step('4k3/8/8/8/8/8/R3r3/4K3 w - - 0 1', 'a2e2', 'Black’s rook checks the king from e2. Capture the attacker with your rook.')
  ]),
  lesson('mate', 'Checkmate', 'Checkmate means the king is in check and has no legal escape.', ['mateIn1', 'backRankMate'], [
    step('2k5/8/2K5/8/8/8/8/7R w - - 0 1', 'h1h8', 'Your king covers the escape squares. Check along the back rank with the rook.'),
    step('k7/8/1QK5/8/8/8/8/8 w - - 0 1', 'b6b7', 'Put the queen where your king can defend it and Black has no reply.')
  ]),
  lesson('stalemate', 'Stalemate', 'If a player has no legal move and their king is not in check, the game is a draw.', ['underPromotion', 'promotion', 'endgame'], [
    step('8/k1P5/2K5/8/8/8/8/8 w - - 0 1', 'c7c8r', 'A queen would leave Black’s king no legal move. Promote to a rook and leave a6 open.')
  ]),
  lesson('castling', 'Castling', 'Castle when the path is clear, the king and rook have not moved, and the king starts, crosses, and lands safely.', ['castling', 'opening'], [
    step('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1', 'Move the king two squares toward the h-rook to castle kingside.'),
    step('r3k3/8/8/8/8/8/8/4K3 b q - 0 1', 'e8c8', 'Now play as Black. Move the king two squares toward the a-rook.')
  ]),
  lesson('en-passant', 'En passant', 'If a pawn jumps past your pawn, you can capture it as if it moved one square. You must do it immediately.', ['enPassant', 'pawnEndgame', 'hangingPiece'], [
    step('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', 'e5d6', 'Black has just played d7–d5. Move to d6 to take that pawn.')
  ]),
  lesson('promotion', 'Promotion', 'On the last rank, choose a queen, rook, bishop, or knight for your pawn.', ['promotion', 'advancedPawn', 'endgame'], [
    step('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8q', 'Push the a-pawn to the eighth rank. Choose a queen for the most material.')
  ]),
  lesson('hanging', 'Keep your pieces safe', 'Before moving, look for checks, captures, and undefended pieces on both sides.', ['hangingPiece', 'fork', 'trappedPiece'], [
    step('4k3/1b6/8/8/8/8/8/R3K2R w - - 0 1', 'h1h2', 'The bishop attacks your rook on h1. Save the rook by lifting it one square.'),
    step('4k3/8/8/4q3/8/8/8/4R1K1 w - - 0 1', 'e1e5', 'Look for a free capture. Black’s queen on e5 is undefended.')
  ]),
  lesson('opening', 'First opening principles', 'Claim the center, develop your minor pieces, and castle. Keep the queen safe until your pieces are ready.', ['opening'], [
    step(after(), 'e2e4', 'Take central space with the e-pawn and open a path for a bishop.'),
    step(after('e4', 'e5'), 'g1f3', 'Develop the knight and attack e5. Bringing the queen out now would invite attacks.'),
    step(after('e4', 'e5', 'Nf3', 'Nc6'), 'f1c4', 'Develop the bishop to c4, where it eyes the center and f7.'),
    step(after('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'), 'e1g1', 'Your path is clear. Castle to protect the king and bring the rook toward the center.')
  ])
]

export const firstBlackOpening = {
  id: 'first-black', name: 'Open Game as Black', eco: 'C20', white: false, accent: 'mint',
  description: 'Meet 1.e4 with 1…e5, then develop your knights and bishop and castle.',
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'Nf6', 'Nc3', 'O-O'],
  notes: { 1: 'Challenge White for central space.', 3: 'Develop the queen’s knight and defend your e5 pawn.',
    5: 'Develop the bishop outside the pawn line.', 7: 'Bring out your other knight and attack e4.', 9: 'Castle and bring your rook into the game.' }
}

export function lessonPuzzles(lesson) {
  return { kind: 'lesson', value: lesson.id, title: lesson.name, tags: lesson.tags, easy: true, count: 3 }
}
