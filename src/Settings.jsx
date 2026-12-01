import React, { useState } from 'react'
import { RotateCcw, Volume2 } from 'lucide-react'
import { Board } from './Board.jsx'
import { PageTitle } from './Overview.jsx'
import { playSound } from './preferences.jsx'
import { puzzleTracks } from './puzzle-data.mjs'
import { accents, boardThemes, defaults, interfaceThemes, levels, pieceSets, timeControls } from './settings.mjs'

const sections = {
  board: { label: 'Board', fields: [
    ['theme', 'Board colors', boardThemes], ['coordinates', 'Coordinates', { inside: 'Inside', outside: 'Outside', off: 'Off' }],
    ['lastMove', 'Highlight last move'], ['legalDots', 'Show legal-move dots'],
    ['animation', 'Piece animation', { off: 'Off', fast: 'Fast', normal: 'Normal', slow: 'Slow' }],
    ['arrows', 'Show board arrows and hint markers'], ['orientation', 'Puzzle orientation', { turn: 'Side to move', white: 'Always White' }]
  ] },
  pieces: { label: 'Pieces', fields: [['set', 'Piece set', pieceSets]] },
  interface: { label: 'Interface', fields: [
    ['theme', 'Interface theme', interfaceThemes], ['accent', 'Accent color', accents], ['scale', 'UI scale', [90, 125, '%']],
    ['compact', 'Compact sidebar'], ['reduceMotion', 'Reduce motion'], ['sounds', 'Play sounds'], ['volume', 'Volume', [0, 100, '%']]
  ] },
  training: { label: 'Training', fields: [
    ['dailyGoal', 'Daily puzzle goal', Object.fromEntries([['auto', 'Automatic'], ...Array.from({ length: 46 }, (_, i) => [String(i + 5), String(i + 5)])])],
    ['timer', 'Use puzzle timers'], ['blitzSeconds', 'Blitz timer', [...puzzleTracks.blitz.clock.range, ' s']],
    ['bulletSeconds', 'Bullet timer', [...puzzleTracks.bullet.clock.range, ' s']],
    ['autoAdvance', 'Advance after a solved puzzle'], ['hints', 'Allow hints'], ['level', 'Coach level', levels],
    ['timeControl', 'Main time control', timeControls]
  ] }
}

const previewFen = 'r3k3/2p5/8/1B6/8/8/8/4K3 b q - 1 2'
const previewAfter = 'r3k3/8/2p5/1B6/8/8/8/4K3 w q - 0 3'

function Field({ name, value, options, onChange }) {
  return <label className="setting-field">
    <span>{name}</span>
    {!options ? <input type="checkbox" aria-label={name} checked={value} onChange={event => onChange(event.target.checked)} />
      : Array.isArray(options) ? <span className="setting-range">
        <input type="range" aria-label={name} aria-valuetext={value + options[2]} min={options[0]} max={options[1]} value={value}
          onChange={event => onChange(event.target.valueAsNumber)} />
        <output aria-hidden="true">{value}{options[2]}</output>
      </span> : <select aria-label={name} value={value ?? 'auto'} onChange={event => onChange(event.target.value)}>
        {Object.entries(options).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select>}
  </label>
}

export function Settings({ settings, onChange }) {
  const [section, setSection] = useState('board')
  const [moved, setMoved] = useState(false)
  const { fields, label } = sections[section]
  return <>
    <PageTitle title="Settings" />
    <div className="filters settings-tabs" aria-label="Settings sections">
      {Object.entries(sections).map(([id, { label }]) => <button key={id} className={'filter' + (section === id ? ' active' : '')}
        aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>)}
    </div>
    <div className="settings-layout">
      <section className="panel section-panel">
        <div className="section-head"><h2>{label}</h2><button className="button ghost" onClick={() => onChange(section, defaults[section])}>
          <RotateCcw size={15} /> Reset to defaults</button></div>
        {fields.map(([key, name, options]) => <Field key={key} name={name} value={settings[section][key]} options={options}
          onChange={value => onChange(section, { ...settings[section], [key]: key === 'dailyGoal' ? (value === 'auto' ? null : Number(value)) : value })} />)}
        {section === 'interface' && <button className="button secondary" disabled={!settings.interface.sounds || !settings.interface.volume}
          onClick={() => playSound('correct', settings.interface)}><Volume2 size={16} /> Test sound</button>}
      </section>
      <section className="panel section-panel settings-preview">
        <div className="section-head"><h2>Board preview</h2></div>
        <Board fen={moved ? previewAfter : previewFen} last={moved ? ['c7', 'c6'] : ['f1', 'b5']}
          highlights={moved ? [] : ['c7']} arrows={moved ? [] : [{ from: 'c7', to: 'c6', color: 'var(--board-hint)' }]}
          orientation={settings.board.orientation === 'white' ? 'w' : 'b'} label="Settings preview chessboard"
          onMove={moved ? undefined : move => { if (move.lan === 'c7c6') setMoved(true) }} />
        <button className="button secondary" onClick={() => setMoved(!moved)}>{moved ? 'Reset preview' : 'Preview move'}</button>
      </section>
    </div>
  </>
}
