import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchProfile } from '../desktop/import.mjs'
import { mergeGames, trackAccount } from '../src/accounts.mjs'

test('public profile retains ratings and results without substituting a puzzle maximum for a missing current rating', async () => {
  const requests = []
  const account = await fetchProfile(' ExAmPlE ', async url => {
    requests.push(url)
    return url.endsWith('/stats') ? {
      chess_rapid: { last: { rating: 1530 }, best: { rating: 1670 }, record: { win: 5, loss: 4, draw: 0 } },
      chess960_daily: { last: { rating: 1110 } },
      tactics: { highest: { rating: 1700 }, lowest: { rating: 1450 } },
      puzzle_rush: { best: { score: 19, total_attempts: 22 } }
    } : { username: 'Example', country: 'https://api.chess.com/pub/country/GE', followers: 0 }
  })
  assert.deepEqual(requests, [
    'https://api.chess.com/pub/player/example', 'https://api.chess.com/pub/player/example/stats'
  ])
  assert.equal(account.country, 'GE')
  assert.equal(account.followers, 0)
  assert.deepEqual(account.ratings, { rapid: 1530 })
  assert.equal(account.publicStats.ratingsByMode.chess960_daily.current, 1110)
  assert.deepEqual(account.publicStats.ratingsByMode.chess_rapid.record, { win: 5, loss: 4, draw: 0 })
  assert.equal(account.publicStats.ratingsByMode.chess_rapid.best, 1670)
  assert.deepEqual(account.publicStats.puzzles, {
    current: null, highest: 1700, lowest: 1450, rushBest: { score: 19, attempts: 22 }, rushDaily: null
  })
})

test('remembered profiles keep their own study progress and cached stats during a failed refresh', () => {
  const initial = { username: '', games: [], reports: {}, attempts: {}, completed: { first: 1 }, profiles: {}, puzzles: { rating: 1470 } }
  const publicStats = { fetchedAt: 100, ratingsByMode: {} }
  const first = trackAccount(initial, 'first-player', { username: 'First-Player', ratings: { rapid: 1600 }, publicStats })
  const game = { id: 'finished-game', timeClass: 'rapid', endTime: 100 }
  const synced = mergeGames(mergeGames(first, [game], 100), [game], 200)
  const second = trackAccount(synced, 'second-player', { username: 'second-player', ratings: {} })
  assert.equal(second.username, 'second-player')
  assert.deepEqual(second.games, [])
  assert.deepEqual(second.completed, {})
  assert.equal(second.puzzles, undefined)

  const onDisk = JSON.parse(JSON.stringify(second))
  const back = trackAccount(onDisk, 'first-player', { username: 'First-Player', ratings: {}, publicStats: null })
  assert.equal(back.username, 'first-player')
  assert.equal(back.puzzles.tracks.mix.rating, 1470)
  assert.deepEqual(back.completed, { first: 1 })
  assert.deepEqual(back.games, [game])
  assert.equal(back.syncedAt, 200)
  assert.deepEqual(back.account.publicStats, publicStats)
  assert.deepEqual(back.account.ratings, { rapid: 1600 })
})
