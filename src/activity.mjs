import { today } from './puzzle-data.mjs'

// Training activity for the Home dashboard, built from the per-day puzzle counts ({ 'YYYY-MM-DD': { ok, n } }).
const dayMs = 86400000
const startOfDay = time => { const date = new Date(time); date.setHours(0, 0, 0, 0); return date.getTime() }
const shift = (time, days) => { const date = new Date(time); date.setDate(date.getDate() + days); return date.getTime() }

export function dailyActivity(days = {}, now = Date.now(), count = 7) {
  const start = startOfDay(now)
  return Array.from({ length: count }, (_, index) => {
    const time = shift(start, index - count + 1)
    const day = days[today(time)] || { ok: 0, n: 0 }
    return { time, n: day.n, ok: day.ok, current: index === count - 1 }
  })
}

// Weeks start on Monday; the last bar is the current week so far.
export function weeklyActivity(days = {}, now = Date.now(), count = 8) {
  const start = startOfDay(now)
  const monday = shift(start, -((new Date(start).getDay() + 6) % 7))
  return Array.from({ length: count }, (_, index) => {
    const time = shift(monday, (index - count + 1) * 7)
    let n = 0, ok = 0
    for (let offset = 0; offset < 7; offset++) {
      const day = days[today(shift(time, offset))]
      if (day) { n += day.n; ok += day.ok }
    }
    return { time, n, ok, current: index === count - 1 }
  })
}

// Consecutive days with at least one puzzle. Today still counts as "on streak" until it ends.
export function dayStreak(days = {}, now = Date.now()) {
  const active = Object.keys(days).filter(key => days[key].n > 0).sort()
  let best = 0, run = 0, previous = null
  for (const key of active) {
    const time = new Date(key + 'T12:00:00').getTime()
    run = previous !== null && Math.round((time - previous) / dayMs) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = time
  }
  let current = 0
  for (let time = startOfDay(now), first = true; ; time = shift(time, -1), first = false) {
    if (days[today(time)]?.n > 0) current++
    else if (!first) break
  }
  return { current, best }
}

// Top categories with their share of the total, plus one "other" bucket.
export function shareMix(counts, limit = 5) {
  const entries = Object.entries(counts).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1])
  const total = entries.reduce((sum, [, value]) => sum + value, 0)
  if (!total) return { total: 0, items: [] }
  const items = entries.slice(0, limit).map(([key, value]) => ({ key, value, share: value / total }))
  const rest = entries.slice(limit).reduce((sum, [, value]) => sum + value, 0)
  if (rest) items.push({ key: 'other', value: rest, share: rest / total })
  return { total, items }
}
