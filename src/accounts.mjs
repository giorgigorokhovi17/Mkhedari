import { sample } from './study-data.mjs'
import { readSettings } from './settings.mjs'
import { readOnboarding } from './coach.mjs'
import { migratePuzzleTracks } from './puzzle-data.mjs'

export function restoreStudy(saved) {
  const initial = { username: '', games: [], reports: {}, attempts: {}, completed: {}, profiles: {} }
  const profiles = Object.fromEntries(Object.entries(saved?.profiles || {}).map(([key, profile]) =>
    [key, { ...profile, puzzles: migratePuzzleTracks(profile?.puzzles), onboarding: readOnboarding(profile?.onboarding), coachProfile: profile?.coachProfile ?? null }]))
  return { ...initial, ...saved, profiles, puzzles: migratePuzzleTracks(saved?.puzzles), settings: readSettings(saved?.settings),
    onboarding: readOnboarding(saved?.onboarding), coachProfile: saved?.coachProfile ?? null }
}

export function trackAccount(study, username, account) {
  if (study.username === username) return { ...study, account: mergeProfile(study.account, account) }

  const profiles = { ...study.profiles }
  const examples = study.games.filter(game => game.timeClass === 'sample')
  const exampleReports = Object.entries(study.reports).filter(([id]) => id === sample.id)
  const exampleAttempts = Object.entries(study.attempts).filter(([id]) => id.startsWith(sample.id + '#'))
  if (study.username) {
    profiles['@' + study.username] = {
      games: study.games.filter(game => game.timeClass !== 'sample'),
      reports: study.reports, attempts: study.attempts, account: study.account, syncedAt: study.syncedAt,
      puzzles: study.puzzles, completed: study.completed, coachProfile: study.coachProfile, onboarding: study.onboarding
    }
  }

  const saved = profiles['@' + username]
  delete profiles['@' + username]
  return {
    ...study, username, profiles, account: mergeProfile(saved?.account, account), syncedAt: saved?.syncedAt,
    games: [...(saved?.games || []), ...examples],
    reports: { ...saved?.reports, ...Object.fromEntries(exampleReports) },
    attempts: { ...saved?.attempts, ...Object.fromEntries(exampleAttempts) },
    puzzles: migratePuzzleTracks(study.username ? saved?.puzzles : study.puzzles),
    completed: (study.username ? saved?.completed : study.completed) || {},
    coachProfile: saved?.coachProfile ?? null, onboarding: readOnboarding(study.username ? saved?.onboarding : study.onboarding)
  }
}

function mergeProfile(saved, profile) {
  if (!profile) return saved ?? null
  return {
    ...profile, avatar: profile.avatar ?? saved?.avatar ?? null,
    ratings: profile.publicStats ? profile.ratings : saved?.ratings ?? profile.ratings,
    publicStats: profile.publicStats ?? saved?.publicStats ?? null
  }
}

export function mergeGames(study, games, now = Date.now()) {
  const merged = new Map([...study.games, ...games].map(game => [game.id, game]))
  const allGames = [...merged.values()].sort((first, second) => (second.endTime || 0) - (first.endTime || 0))
  return { ...study, games: allGames, syncedAt: now }
}
