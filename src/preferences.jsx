import { createContext, useContext } from 'react'
import { defaults } from './settings.mjs'

export const Preferences = createContext(defaults)
export const usePreferences = () => useContext(Preferences)

let audio
const tones = { move: [350], capture: [235, 175], check: [485, 655], correct: [523, 660, 784], wrong: [290, 212] }

export function playSound(name, settings) {
  if (!settings.sounds || !settings.volume || !globalThis.AudioContext) return
  audio ||= new AudioContext()
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
  for (const [index, frequency] of tones[name].entries()) {
    const at = audio.currentTime + index * 0.065
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.001, at)
    gain.gain.exponentialRampToValueAtTime(settings.volume / 100 * 0.09, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.105)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.11)
  }
}
