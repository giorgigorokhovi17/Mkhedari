import assert from 'node:assert/strict'
import test from 'node:test'
import { restoreStudy, trackAccount } from '../src/accounts.mjs'
import { pickPuzzle, puzzleRecord, puzzleTiming, puzzleTracks, rate, recordTrackPuzzle, today, trackPuzzleRecord } from '../src/puzzle-data.mjs'

const puzzle = (id, rating, tags) => [id, '', '', rating, tags]

test('the opening placement changes ratings faster for the first ten distinct puzzles in each track', () => {
  const later = rate(1500, 1500, true, 10) - 1500
  assert.equal(later, 24)
  assert.equal(rate(1500, 1500, true, 9) - 1500, 56)
  let state = recordTrackPuzzle(undefined, puzzle('a', 1800, 'fork'), true, { track: 'rapid', seed: 1800, now: 0 })
  assert.equal(trackPuzzleRecord(state, 'rapid').rating, 1856)
  assert.equal(trackPuzzleRecord(state, 'blitz', 1400).rating, 1400)
  state = recordTrackPuzzle(state, puzzle('a', 1800, 'fork'), false, { track: 'rapid', now: 0 })
  assert.equal(trackPuzzleRecord(state, 'rapid').ratedAttempts, 1)
  assert.equal(trackPuzzleRecord(state, 'rapid').rating, 1856)
  assert.equal(puzzleRecord(state).days[today(0)].n, 2)
})

test('picker applies track offsets, length requirements, weaknesses, and easy filters', () => {
  const pool = [puzzle('easy', 620, 'oneMove mateIn1'), puzzle('deep', 1630, 'long intermezzo'),
    puzzle('plain', 1600, 'short'), puzzle('defense', 1605, 'veryLong defensiveMove'),
    puzzle('fork', 1340, 'short fork'), puzzle('pattern', 1320, 'oneMove mateIn1'), puzzle('far', 1360, 'long fork')]
  assert.equal(pickPuzzle(pool, null, { track: 'rapid', rating: 1500, random: () => 0 })[0], 'deep')
  assert.equal(pickPuzzle(pool, null, { track: 'bullet', rating: 1500, random: () => 0 })[0], 'fork')
  assert.equal(pickPuzzle(pool, null, { track: 'blitz', rating: 1380, weaknesses: ['fork'], random: () => 0 })[0], 'fork')
  assert.equal(pickPuzzle(pool, { kind: 'theme', value: 'mateIn1' }, { rating: 1500, easy: true, random: () => 0 })[0], 'easy')
  assert.equal(pickPuzzle(pool, { kind: 'theme', value: 'mateIn1' }, { rating: 1450, exclude: ['pattern'], random: () => .8 })[0], 'easy')
})

test('soft deadlines keep late solves, and hard deadlines record misses and speed', () => {
  const soft = puzzleTiming(puzzleTracks.blitz.clock, 41.23, true)
  const hard = puzzleTiming(puzzleTracks.bullet.clock, 12.2, true)
  const speed = puzzleTiming(puzzleTracks.bullet.clock, 6, true)
  assert.deepEqual(soft, { seconds: 41.2, slow: true, timeout: false, speed: null })
  assert.equal(hard.timeout, true)
  assert.equal(speed.speed, 50)
  const state = recordTrackPuzzle(undefined, puzzle('a', 1300, 'short'), true, { track: 'blitz', ...soft })
  assert.equal(state.tracks.blitz.solved, 1)
  assert.equal(state.tracks.blitz.slow, 1)
  const timeout = recordTrackPuzzle(state, puzzle('b', 1300, 'oneMove'), true, { track: 'bullet', ...hard })
  assert.equal(timeout.tracks.bullet.solved, 0)
  assert.equal(timeout.tracks.bullet.timeouts, 1)
})

test('legacy puzzle data becomes Mix and tracks survive account changes while settings stay global', () => {
  const old = restoreStudy(JSON.parse('{"username":"old","puzzles":{"rating":1300,"attempts":1,"streak":1,"log":{"a":{"ok":true}}},"settings":{"board":{"theme":"wood"}}}'))
  assert.equal(old.puzzles.tracks.mix.rating, 1300)
  assert.equal(old.puzzles.tracks.mix.streak, 1)
  assert.equal(old.puzzles.tracks.mix.ratedAttempts, 1)
  assert.equal(old.puzzles.tracks.blitz, null)
  const puzzles = recordTrackPuzzle(old.puzzles, puzzle('b', 1300, 'short'), true, { track: 'blitz', seed: 1300 })
  const second = trackAccount({ ...old, puzzles, coachProfile: { level: 'club' } }, 'second', null)
  const reloaded = restoreStudy(JSON.parse(JSON.stringify(second)))
  assert.equal(reloaded.puzzles, undefined)
  assert.equal(reloaded.settings.board.theme, 'wood')
  const back = trackAccount(reloaded, 'old', null)
  assert.deepEqual(back.puzzles, puzzles)
  assert.equal(back.coachProfile.level, 'club')
  assert.equal(back.settings, reloaded.settings)
})
