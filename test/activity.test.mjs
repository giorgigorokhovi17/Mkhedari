import assert from 'node:assert/strict'
import test from 'node:test'
import { dailyActivity, dayStreak, shareMix, weeklyActivity } from '../src/activity.mjs'

const now = new Date('2026-12-01T15:00:00').getTime()
const days = { '2026-11-25': { ok: 1, n: 2 }, '2026-11-28': { ok: 3, n: 4 }, '2026-11-29': { ok: 2, n: 2 }, '2026-11-30': { ok: 1, n: 3 }, '2026-12-01': { ok: 4, n: 5 } }

test('daily and weekly activity end with today', () => {
  const week = dailyActivity(days, now)
  assert.equal(week.length, 7)
  assert.deepEqual(week.map(day => day.n), [2, 0, 0, 4, 2, 3, 5])
  assert.ok(week.at(-1).current)
  const weeks = weeklyActivity(days, now)
  assert.equal(weeks.length, 8)
  assert.equal(weeks.at(-1).n, 8)
  assert.equal(weeks.at(-2).n, 8)
})

test('the day streak survives a day that has not started yet', () => {
  assert.deepEqual(dayStreak(days, now), { current: 4, best: 4 })
  const yesterday = new Date('2026-12-02T09:00:00').getTime()
  assert.equal(dayStreak(days, yesterday).current, 4)
  assert.equal(dayStreak(days, new Date('2026-12-04T09:00:00').getTime()).current, 0)
  assert.deepEqual(dayStreak({}, now), { current: 0, best: 0 })
})

test('the mix keeps the biggest themes and groups the rest', () => {
  const mix = shareMix({ fork: 5, pin: 3, mate: 1, skewer: 1, a: 1, b: 1, c: 0 }, 3)
  assert.equal(mix.total, 12)
  assert.deepEqual(mix.items.map(item => item.key), ['fork', 'pin', 'mate', 'other'])
  assert.equal(mix.items.at(-1).value, 3)
  assert.deepEqual(shareMix({}), { total: 0, items: [] })
})
