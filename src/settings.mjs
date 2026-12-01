import { puzzleTracks } from './puzzle-data.mjs'

export const boardThemes = { lavender: 'Lavender', green: 'Classic green', wood: 'Brown wood', blue: 'Blue', gray: 'Gray', contrast: 'High contrast' }
export const pieceSets = { cburnett: 'Cburnett', merida: 'Merida' }
export const interfaceThemes = { dark: 'Dark', light: 'Light', system: 'Follow Windows' }
export const accents = { lavender: 'Lavender', mint: 'Mint', amber: 'Amber', blue: 'Blue' }
export const levels = { auto: 'Automatic', starter: 'Starter', beginner: 'Beginner', improver: 'Improver', club: 'Club', advanced: 'Advanced', expert: 'Expert' }
export const timeControls = { auto: 'Automatic', rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', daily: 'Daily' }

export const defaults = {
  board: { theme: 'lavender', coordinates: 'inside', lastMove: true, legalDots: true, animation: 'normal', arrows: true, orientation: 'turn' },
  pieces: { set: 'cburnett' },
  interface: { theme: 'dark', accent: 'lavender', scale: 100, compact: false, reduceMotion: false, sounds: false, volume: 55 },
  training: { dailyGoal: null, timer: true, blitzSeconds: puzzleTracks.blitz.clock.seconds, bulletSeconds: puzzleTracks.bullet.clock.seconds,
    autoAdvance: false, hints: true, level: 'auto', timeControl: 'auto' }
}

const oneOf = (...options) => value => options.includes(value)
const keyOf = options => value => typeof value === 'string' && Object.hasOwn(options, value)
const integer = (min, max) => value => Number.isInteger(value) && value >= min && value <= max
const boolean = value => typeof value === 'boolean'
const validators = {
  board: { theme: keyOf(boardThemes), coordinates: oneOf('inside', 'outside', 'off'), lastMove: boolean, legalDots: boolean,
    animation: oneOf('off', 'fast', 'normal', 'slow'), arrows: boolean, orientation: oneOf('turn', 'white') },
  pieces: { set: keyOf(pieceSets) },
  interface: { theme: keyOf(interfaceThemes), accent: keyOf(accents), scale: integer(90, 125), compact: boolean,
    reduceMotion: boolean, sounds: boolean, volume: integer(0, 100) },
  training: { dailyGoal: integer(5, 50), timer: boolean, blitzSeconds: integer(...puzzleTracks.blitz.clock.range), bulletSeconds: integer(...puzzleTracks.bullet.clock.range),
    autoAdvance: boolean, hints: boolean, level: keyOf(levels), timeControl: keyOf(timeControls) }
}

export function readSettings(saved) {
  return Object.fromEntries(Object.entries(defaults).map(([section, fields]) => [section,
    Object.fromEntries(Object.entries(fields).map(([key, fallback]) => {
      const value = saved?.[section]?.[key]
      return [key, validators[section][key](value) ? value : fallback]
    }))
  ]))
}

export function dailyPuzzleGoal(settings, level) {
  return settings?.training?.dailyGoal ?? (level === 'starter' ? 5 : 10)
}
