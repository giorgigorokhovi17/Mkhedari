import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { continuations, familyOf, firstMoveOf, openingFamilies, openingRecord, parentLine, parseOpenings, scoreOf, searchOpenings } from '../src/opening-library.mjs'
import { guidedOpenings, openingChapters, openingCompletionCount, openingLesson, openingSide, recommendedOpenings, withOpeningBranches } from '../src/opening-courses.mjs'

const lines = parseOpenings('abcde'.split('').map(volume => readFileSync(new URL('../data/' + volume + '.tsv', import.meta.url), 'utf8')))
const examples = JSON.parse(readFileSync(new URL('../data/opening-examples.json', import.meta.url), 'utf8'))
const families = openingFamilies(lines)
const byName = name => lines.find(line => line.name === name)

test('gives every named opening a legal lesson with moves for both sides and extends short positions', () => {
  assert.ok(lines.length > 3500)
  assert.equal(new Set(lines.map(line => line.id)).size, lines.length)
  const entries = families.flatMap(family => openingChapters(family, examples).flatMap(chapter => chapter.entries))
  assert.equal(entries.length, lines.length + guidedOpenings.length)
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length)
  for (const entry of entries) {
    const chess = new Chess()
    const known = entry.guided ? guidedOpenings.find(lesson => lesson.id === entry.id).moves : entry.id.split(' ')
    assert.deepEqual(entry.moves.slice(0, entry.namedPlies), known)
    assert.ok(entry.moves.length >= 2, entry.id)
    for (const san of entry.moves) assert.equal(chess.move(san).san, san, entry.id)
    assert.ok(entry.moves.length >= 12 || chess.isGameOver(), entry.id)
  }
})

test('groups lines into families', () => {
  assert.equal(familyOf('Sicilian Defense: Najdorf Variation, English Attack'), 'Sicilian Defense')
  assert.equal(familyOf('London System, with Be2'), 'London System')
  assert.equal(families.length, 141)
  const sicilian = families.find(family => family.name === 'Sicilian Defense')
  assert.equal(sicilian.root.moves.join(' '), 'e4 c5')
  assert.equal(sicilian.first, 'e4')
  assert.match(sicilian.eco, /^B\d\d–B\d\d$/)
  assert.equal(firstMoveOf(byName('English Opening')), 'c4')
})

test('organizes Italian variations by chapter and tracks each training side independently', () => {
  const italian = families.find(family => family.name === 'Italian Game')
  const chapters = openingChapters(italian, examples)
  const evans = chapters.find(chapter => chapter.name === 'Evans Gambit')
  assert.ok(evans.entries.some(entry => entry.variation.startsWith('Evans Gambit Accepted')))
  assert.ok(evans.entries.some(entry => entry.variation.startsWith('Evans Gambit Declined')))
  const knights = chapters.find(chapter => chapter.name === 'Two Knights Defense')
  assert.ok(knights.entries.some(entry => entry.variation.includes('Fried Liver')))
  const white = openingLesson(evans.entries[0], 'w')
  const black = openingLesson(evans.entries[0], 'b')
  assert.notEqual(white.id, black.id)
  assert.equal(black.white, false)
  assert.equal(white.white, true)
  const intro = chapters[0].entries.find(entry => entry.id === 'italian')
  assert.equal(openingLesson(intro, 'w').id, 'italian')
  assert.equal(openingCompletionCount({ [black.id]: 1, ['line:' + evans.entries[0].id]: 1, italian: 2, 'rook-mate': 3 }), 2)
})

test('recommends openings from imported games and falls back to level-based courses', () => {
  const record = openingRecord([{ color: 'b', outcome: 'Loss', opening: { name: 'Owen Defense' } }])
  assert.equal(recommendedOpenings(families, record, true)[0], 'Owen Defense')
  assert.equal(recommendedOpenings(families, record, true)[1], 'Italian Game')
  assert.equal(openingSide('Owen Defense', record), 'b')
  assert.equal(openingSide('Italian Game', record), 'w')
  assert.equal(openingSide('French Defense', record), 'b')
})

test('includes accepted and declined gambit lines in their parent course', () => {
  const queen = withOpeningBranches(families).find(family => family.name === "Queen's Gambit")
  const chapters = openingChapters(queen, examples)
  const entries = chapters.flatMap(chapter => chapter.entries)
  assert.equal(entries.length, 276)
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length)
  assert.ok(chapters.some(chapter => chapter.branch === "Queen's Gambit Accepted"))
  assert.ok(chapters.some(chapter => chapter.branch === "Queen's Gambit Declined"))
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
