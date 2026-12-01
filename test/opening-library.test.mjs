import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { continuations, familyOf, firstMoveOf, openingFamilies, openingRecord, parentLine, parseOpenings, scoreOf, searchOpenings } from '../src/opening-library.mjs'

const lines = parseOpenings('abcde'.split('').map(volume => readFileSync(new URL('../data/' + volume + '.tsv', import.meta.url), 'utf8')))
const byName = name => lines.find(line => line.name === name)

test('loads every named opening line, and each one is legal', () => {
  assert.ok(lines.length > 3500)
  assert.equal(new Set(lines.map(line => line.id)).size, lines.length)
  for (const line of lines) {
    const chess = new Chess()
    for (const san of line.moves) chess.move(san)
  }
})

test('groups lines into families', () => {
  assert.equal(familyOf('Sicilian Defense: Najdorf Variation, English Attack'), 'Sicilian Defense')
  assert.equal(familyOf('London System, with Be2'), 'London System')
  const families = openingFamilies(lines)
  assert.equal(families.length, 141)
  const sicilian = families.find(family => family.name === 'Sicilian Defense')
  assert.equal(sicilian.root.moves.join(' '), 'e4 c5')
  assert.equal(sicilian.first, 'e4')
  assert.match(sicilian.eco, /^B\d\d–B\d\d$/)
  assert.equal(firstMoveOf(byName('English Opening')), 'c4')
})

test('searches by name, ECO code, moves and translated family name', () => {
  assert.ok(searchOpenings(lines, 'najdorf').every(line => line.name.includes('Najdorf')))
  assert.ok(searchOpenings(lines, 'B90').some(line => line.eco === 'B90'))
  assert.ok(searchOpenings(lines, '1. e4 c5 2. Nf3 d6').some(line => line.family === 'Sicilian Defense'))
  assert.ok(searchOpenings(lines, 'reti').some(line => line.family === 'Réti Opening'))
  const georgian = name => name === 'Sicilian Defense' ? 'სიცილიური დაცვა' : name
  assert.ok(searchOpenings(lines, 'სიცილიური', georgian).length > 300)
})

test('links a line to its parent and its direct continuations', () => {
  const sicilian = byName('Sicilian Defense')
  const next = continuations(lines, sicilian)
  assert.ok(next.length > 3)
  assert.ok(next.every(line => line.moves.length > 2 && line.id.startsWith('e4 c5 ')))
  // Nothing in the list continues another item in the list.
  assert.ok(next.every(line => !next.some(other => other !== line && line.id.startsWith(other.id + ' '))))
  assert.equal(parentLine(lines, next[0]).id, sicilian.id)
  assert.equal(parentLine(lines, byName('Sicilian Defense')).id, byName("King's Pawn Game").id)
})

test('scores your games per opening family and colour', () => {
  const games = [
    { color: 'w', outcome: 'Win', opening: { name: 'Sicilian Defense: Alapin Variation' } },
    { color: 'w', outcome: 'Draw', opening: { name: 'Sicilian Defense' } },
    { color: 'b', outcome: 'Loss', opening: { name: 'Sicilian Defense: Najdorf Variation' } },
    { color: 'b', outcome: 'Win', opening: { name: 'French Defense' }, timeClass: 'sample' }
  ]
  const record = openingRecord(games)
  const sicilian = record.families.get('Sicilian Defense')
  assert.deepEqual(sicilian.w, { played: 2, win: 1, draw: 1, loss: 0 })
  assert.equal(sicilian.b.loss, 1)
  assert.equal(scoreOf(sicilian.w), 75)
  assert.equal(record.families.has('French Defense'), false)
  assert.equal(record.lines.get('Sicilian Defense').played, 1)
})
