import assert from 'node:assert/strict'
import test from 'node:test'
import { restoreStudy, trackAccount } from '../src/accounts.mjs'
import { dailyPuzzleGoal, defaults, readSettings } from '../src/settings.mjs'

test('fills missing and invalid settings while keeping valid preferences', () => {
  assert.deepEqual(readSettings(), defaults)
  const settings = readSettings({ board: { theme: 'wood', coordinates: 'invalid', legalDots: false, hidden: 'ignored' },
    pieces: { set: '../untrusted' }, interface: { theme: 'system', scale: 125, volume: 101 }, training: { dailyGoal: 4, timer: false } })
  assert.deepEqual(settings, {
    board: { ...defaults.board, theme: 'wood', legalDots: false }, pieces: defaults.pieces,
    interface: { ...defaults.interface, theme: 'system', scale: 125 }, training: { ...defaults.training, timer: false }
  })
  assert.equal(dailyPuzzleGoal(settings, 'starter'), 5)
  assert.equal(dailyPuzzleGoal(readSettings({ training: { dailyGoal: 45 } }), 'starter'), 45)
})

test('loads old study files and keeps settings global when switching Chess.com accounts', () => {
  const old = restoreStudy(JSON.parse('{"username":"first","puzzles":{"rating":1250}}'))
  assert.equal(old.username, 'first')
  assert.equal(old.puzzles.tracks.mix.rating, 1250)
  assert.deepEqual(old.settings, defaults)
  const settings = readSettings({ board: { theme: 'blue' } })
  const second = trackAccount({ ...old, settings }, 'second', null)
  assert.equal(second.settings, settings)
  assert.equal(second.profiles['@first'].settings, undefined)
  assert.equal(trackAccount(second, 'first', null).settings, settings)
})
