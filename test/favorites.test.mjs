import assert from 'node:assert/strict'
import test from 'node:test'
import { favoritesPgn, readFavorites, toggleFavorite, withReports, writeFavorites } from '../src/favorites.mjs'

const game = (id, endTime) => ({ id, endTime, pgn: `[Event "Live Chess"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`,
  opponent: 'rival', color: 'w', outcome: 'Win', timeClass: 'rapid', opening: { eco: 'C20', name: 'Wayward Queen Attack' } })

test('adds and removes a favourite, newest game first', () => {
  let list = toggleFavorite([], game('a', 100), null, 'me', 5)
  list = toggleFavorite(list, game('b', 200), { version: 3, analyzedAt: 1 }, 'me', 6)
  assert.deepEqual(list.map(entry => entry.id), ['b', 'a'])
  assert.equal(list[0].report.version, 3)
  assert.equal(list[1].username, 'me')
  assert.deepEqual(toggleFavorite(list, game('a', 100)).map(entry => entry.id), ['b'])
})

test('survives a round trip through its file and drops broken entries', () => {
  const list = toggleFavorite([], game('a', 100), null, 'me')
  const text = JSON.stringify({ version: 1, favorites: [...list, { id: 'broken' }, list[0]] })
  const read = readFavorites(text)
  assert.equal(read.length, 1)
  assert.equal(read[0].pgn, list[0].pgn)
  assert.deepEqual(readFavorites(writeFavorites(read)), read)
  assert.deepEqual(readFavorites('not json'), [])
  assert.deepEqual(readFavorites(null), [])
})

test('copies a newer review into a favourite', () => {
  const list = toggleFavorite([], game('a', 100), { analyzedAt: 1 }, 'me')
  assert.equal(withReports(list, { a: { analyzedAt: 1 } }), list)
  assert.equal(withReports(list, { a: { analyzedAt: 9 } })[0].report.analyzedAt, 9)
})

test('exports every favourite as one PGN file', () => {
  const text = favoritesPgn([game('a', 2), game('b', 1)])
  assert.equal(text.match(/\[Event /g).length, 2)
  assert.ok(text.endsWith('1-0\n'))
})
