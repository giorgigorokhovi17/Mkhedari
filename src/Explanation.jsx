import React from 'react'
import { AlertTriangle, Check, Circle, X } from 'lucide-react'
import { t } from './i18n.mjs'
import { explainMove, headline } from './explain.mjs'

const icons = { good: Check, bad: X, warn: AlertTriangle, info: Circle }

// Renders explanation sections: [{ title, points: [{ text, vars, tone, sub }] }].
export function Explanation({ sections, className = '' }) {
  const shown = (sections || []).filter(section => section.points?.length)
  if (!shown.length) return null
  return <div className={'explanation ' + className}>{shown.map((section, index) => <div key={index} className="explanation-section">
    {section.title && <h3>{t(section.title, section.vars)}</h3>}
    <ul>{section.points.map((item, key) => {
      const Icon = icons[item.tone] || Circle
      return <li key={key} className={'pt-' + item.tone + (item.sub ? ' sub' : '')}>
        <Icon size={item.tone === 'info' ? 7 : 14} strokeWidth={item.tone === 'info' ? 0 : 2.6} fill={item.tone === 'info' ? 'currentColor' : 'none'} aria-hidden="true" />
        <span>{t(item.text, item.vars)}</span>
      </li>
    })}</ul>
  </div>)}</div>
}

// One section explaining a single move, titled with the move itself.
export function moveSection(fen, move, title = '{move}', options) {
  try {
    const points = explainMove(fen, move, options)
    const san = typeof move === 'string' && !/^[a-h][1-8][a-h][1-8]/.test(move) ? move : null
    return { title, vars: { move: san || options?.san || '' }, points }
  } catch {
    return null
  }
}

export function shortMoveIdea(move) {
  const [idea] = headline(move.before, move.lan, 1)
  return idea ? t(idea.text, idea.vars) : ''
}
