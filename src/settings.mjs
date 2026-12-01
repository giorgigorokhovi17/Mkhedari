import { puzzleTracks } from './puzzle-data.mjs'
import { defaultLanguage, languages } from './i18n.mjs'

export const boardThemes = {
  lavender: 'Lavender', green: 'Classic green', wood: 'Brown wood', blue: 'Blue', gray: 'Gray', contrast: 'High contrast',
  walnut: 'Walnut', marble: 'Marble', midnight: 'Midnight', terracotta: 'Terracotta', snowline: 'Snowline',
  glacier: 'Glacier', tidal: 'Tidal', granite: 'Granite', maple: 'Maple', moss: 'Moss',
  dusk: 'Dusk', papyrus: 'Papyrus', copper: 'Copper', blueprint: 'Blueprint', onyx: 'Onyx'
}
export const pieceSets = {
  cburnett: 'Cburnett', merida: 'Merida', fantasy: 'Fantasy', celtic: 'Celtic', spatial: 'Spatial', rhosgfx: 'RhosGFX', slate: 'Slate',
  club: 'Club', tournament: 'Tournament', engraved: 'Engraved', monument: 'Monument', porcelain: 'Porcelain',
  nordic: 'Nordic', regal: 'Regal', arcade: 'Arcade', carved: 'Carved', contour: 'Contour'
}
export const modes = { dark: 'Dark', light: 'Light', system: 'System' }

// Each theme is a tinted neutral scale (hue h, chroma c) with its own default accent. The interface derives every
// surface from these numbers in OKLCH, in both dark and light mode. Accent l is [dark mode, light mode] lightness.
export const palettes = {
  ember: { label: 'Ember', h: 45, c: 0.012, accent: { h: 42, c: 0.15 } },
  ocean: { label: 'Ocean', h: 245, c: 0.022, accent: { h: 232, c: 0.13 } },
  aurora: { label: 'Aurora', h: 175, c: 0.014, accent: { h: 172, c: 0.13 } },
  amethyst: { label: 'Amethyst', h: 292, c: 0.022, accent: { h: 295, c: 0.13 } },
  rose: { label: 'Rosé', h: 10, c: 0.016, accent: { h: 8, c: 0.13 } },
  nord: { label: 'Nord', h: 250, c: 0.026, accent: { h: 220, c: 0.065 } },
  sand: { label: 'Sand', h: 78, c: 0.014, accent: { h: 68, c: 0.11 } },
  mono: { label: 'Mono', h: 0, c: 0, accent: { h: 0, c: 0, l: [0.94, 0.22] } }
}
export const accents = {
  theme: { label: 'Theme colour' },
  coral: { label: 'Coral', h: 18, c: 0.16 }, orange: { label: 'Orange', h: 52, c: 0.16 }, lime: { label: 'Lime', h: 112, c: 0.16 },
  green: { label: 'Green', h: 158, c: 0.14 }, cyan: { label: 'Cyan', h: 225, c: 0.13 }, blue: { label: 'Blue', h: 268, c: 0.15 },
  violet: { label: 'Violet', h: 318, c: 0.17 }, red: { label: 'Red', h: 30, c: 0.2, l: [0.7, 0.52] },
  white: { label: 'Pure white', h: 0, c: 0, l: [0.94, 0.22] }, gray: { label: 'Gray', h: 0, c: 0, l: [0.72, 0.45] }
}
export const accentColor = (settings, mode) => {
  const accent = accents[settings.accent]?.h !== undefined ? accents[settings.accent] : palettes[settings.palette].accent
  const [dark, light] = accent.l || [0.78, 0.5]
  return { h: accent.h, c: accent.c, l: mode === 'light' ? light : dark }
}
export const levels = { auto: 'Automatic', starter: 'Starter', beginner: 'Beginner', improver: 'Improver', club: 'Club', advanced: 'Advanced', expert: 'Expert' }
export const timeControls = { auto: 'Automatic', rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', daily: 'Daily' }

export const defaults = {
  board: { theme: 'lavender', coordinates: 'inside', lastMove: true, legalDots: true, animation: 'normal', arrows: true, orientation: 'turn' },
  pieces: { set: 'cburnett' },
  interface: { language: defaultLanguage, mode: 'dark', palette: 'amethyst', pureBlack: false, accent: 'theme', scale: 100, compact: false, reduceMotion: false, sounds: false, volume: 55 },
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
  interface: { language: keyOf(languages), mode: keyOf(modes), palette: keyOf(palettes), pureBlack: boolean, accent: keyOf(accents), scale: integer(90, 125), compact: boolean,
    reduceMotion: boolean, sounds: boolean, volume: integer(0, 100) },
  training: { dailyGoal: integer(5, 50), timer: boolean, blitzSeconds: integer(...puzzleTracks.blitz.clock.range), bulletSeconds: integer(...puzzleTracks.bullet.clock.range),
    autoAdvance: boolean, hints: boolean, level: keyOf(levels), timeControl: keyOf(timeControls) }
}

// Before themes, `interface.theme` held the mode and there were four accents.
const oldAccents = { lavender: 'theme', mint: 'green', amber: 'orange', blue: 'blue' }
function migrate(saved) {
  const ui = saved?.interface
  if (!ui || ui.mode !== undefined || !Object.hasOwn(modes, ui.theme)) return saved
  return { ...saved, interface: { ...ui, mode: ui.theme, accent: oldAccents[ui.accent] ?? ui.accent } }
}

export function readSettings(input) {
  const saved = migrate(input)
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
