import assert from 'node:assert/strict'
import test from 'node:test'
import { Chess } from 'chess.js'
import { sacrificedPiece } from '../desktop/review.mjs'

const play = (fen, san) => new Chess(fen).move(san)

test('a queen given for a rook is a sacrifice', () => {
  const move = play('2bq3k/r1ppnPp1/p2r3p/1p6/5N2/1P3N2/1PPQ1PPP/3RR1K1 w - - 1 20', 'Qxd6')
  assert.equal(sacrificedPiece(move), 'q')
})

test('leaving another piece hanging counts as a sacrifice', () => {
  // Bc4 pins the d5 knight and leaves the d6 knight to the queen.
  const move = play('5r2/1R3pkp/3N2p1/3nq3/8/7P/5PP1/3Q1BK1 w - - 1 26', 'Bc4')
  assert.equal(sacrificedPiece(move), 'n')
})

test('a piece offered to a pinned pawn still counts, as on Chess.com', () => {
  const move = play('r4r2/1R3pkp/4p1p1/3n4/2N5/2q4P/5PP1/3QRBK1 w - - 0 23', 'Rxe6')
  assert.equal(sacrificedPiece(move), 'r')
})

test('an attacked piece is not offered while the opponent must answer a check', () => {
  const move = play('2bq2k1/r1ppnpp1/p2rP2p/1p6/5N2/1P3N2/1PPQ1PPP/3RR1K1 w - - 1 19', 'exf7+')
  assert.equal(sacrificedPiece(move), null)
})

test('a safe capture or a developing move is not a sacrifice', () => {
  assert.equal(sacrificedPiece(play('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 2', 'Nxe5')), null)
  assert.equal(sacrificedPiece(play('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'Bc4')), null)
})
