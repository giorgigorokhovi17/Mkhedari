import React from 'react'
import { ArrowRight, BookOpen, Check, Star, ThumbsUp, X } from 'lucide-react'

// Move classifications, in the order they appear in the game summary.
export const moveClasses = {
  brilliant: { headline: 'is brilliant', label: 'Brilliant', color: '#26c2a3', glyph: '!!' },
  best: { headline: 'is best', label: 'Best', color: '#81b64c', icon: Star },
  excellent: { headline: 'is excellent', label: 'Excellent', color: '#7fb24f', icon: ThumbsUp },
  good: { headline: 'is good', label: 'Good', color: '#77a58b', icon: Check },
  book: { headline: 'is a book move', label: 'Book', color: '#a88764', icon: BookOpen },
  forced: { headline: 'is forced', label: 'Forced', color: '#8f9aa6', icon: ArrowRight },
  inaccuracy: { headline: 'is an inaccuracy', label: 'Inaccuracy', color: '#f2be3f', glyph: '?!' },
  mistake: { headline: 'is a mistake', label: 'Mistake', color: '#e7892e', glyph: '?' },
  miss: { headline: 'is a missed chance', label: 'Miss', color: '#ee6d58', icon: X },
  blunder: { headline: 'is a blunder', label: 'Blunder', color: '#d4423b', glyph: '??' }
}

export function ClassIcon({ cls, size = 18 }) {
  const meta = moveClasses[cls]
  if (!meta) return null
  const Icon = meta.icon
  return <span className="class-icon" style={{ background: meta.color, width: size, height: size, fontSize: size * 0.55 }}
    title={meta.label} aria-label={meta.label}>
    {Icon ? <Icon size={size * 0.62} strokeWidth={3} /> : meta.glyph}
  </span>
}
