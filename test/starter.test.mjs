import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Chess } from 'chess.js'
import { matches, pickPuzzle } from '../src/puzzle-data.mjs'
import { firstBlackOpening, lessonPuzzles, starterLessons } from '../src/starter.mjs'

test('each starter exercise has a legal target and three distinct easy follow-up puzzles', () => {
  const puzzles = JSON.parse(readFileSync(new URL('../src/puzzles.json', import.meta.url)))
  const chess = new Chess()
  for (const san of firstBlackOpening.moves) chess.move(san)
  for (const lesson of starterLessons) {
    for (const step of lesson.exercises) {
      const position = new Chess(step.fen)
      assert.ok(position.moves({ verbose: true }).some(move => move.lan === step.move), lesson.name + ' ' + step.move)
    }
    const filter = lessonPuzzles(lesson)
    const exclude = []
    for (let index = 0; index < filter.count; index += 1) {
      const puzzle = pickPuzzle(puzzles, filter, { rating: 600, exclude, easy: true, random: () => .02 })
      assert.ok(puzzle && matches(puzzle, filter) && puzzle[3] <= 800, lesson.name)
      exclude.push(puzzle[0])
    }
    assert.equal(new Set(exclude).size, filter.count)
  }
})
