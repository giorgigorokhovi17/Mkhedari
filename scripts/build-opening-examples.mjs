import { readFile, writeFile } from 'node:fs/promises'
import { Chess } from 'chess.js'
import { Engine } from '../desktop/engine.mjs'
import { guidedOpenings } from '../src/opening-courses.mjs'
import { parseOpenings } from '../src/opening-library.mjs'

const target = 16
const lines = parseOpenings(await Promise.all([... 'abcde'].map(volume =>
  readFile(new URL('../data/' + volume + '.tsv', import.meta.url), 'utf8'))))
const positions = new Map(lines.map(line => [line.id, line]))
for (const lesson of guidedOpenings) {
  const id = lesson.moves.join(' ')
  if (!positions.has(id)) positions.set(id, { ...lesson, id })
}
const short = [...positions.values()].filter(line => line.moves.length < 12)
const examples = new Array(short.length)
let cursor = 0

async function buildExamples() {
  const engine = new Engine()
  try {
    await engine.ready()
    while (cursor < short.length) {
      const index = cursor++
      const line = short[index]
      const continuations = lines.filter(other => other.moves.length >= target && other.id.startsWith(line.id + ' '))
      const named = continuations.find(other => /\bmain line\b/i.test(other.name)) || continuations[0]
      if (named) {
        examples[index] = [line.id, named.moves.slice(line.moves.length, target)]
        continue
      }

      // Extend fixed opening positions for offline study. The app never searches the engine here.
      const chess = new Chess()
      for (const san of line.moves) chess.move(san)
      const moves = []
      while (line.moves.length + moves.length < target && !chess.isGameOver()) {
        await engine.request('ucinewgame\nisready', message => message === 'readyok' ? true : undefined)
        const [best] = await engine.search({ fen: chess.fen(), moves: [] }, { nodes: 50000 })
        if (!best?.pv.length) throw new Error('No continuation for ' + line.name)
        for (const uci of best.pv.slice(0, target - line.moves.length - moves.length)) {
          moves.push(chess.move(uci).san)
          if (chess.isGameOver()) break
        }
      }
      if (moves.length) examples[index] = [line.id, moves]
    }
  } finally {
    engine.close()
  }
}

const workers = await Promise.allSettled(Array.from({ length: 4 }, buildExamples))
for (const worker of workers) if (worker.status === 'rejected') throw worker.reason
const rows = examples.filter(Boolean)
await writeFile(new URL('../data/opening-examples.json', import.meta.url),
  '{\n' + rows.map(([id, moves]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(moves)).join(',\n') + '\n}\n')
console.log('Built illustrative continuations for ' + rows.length + ' short opening lines.')
