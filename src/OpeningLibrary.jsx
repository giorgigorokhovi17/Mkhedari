import React, { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Play, Search, X } from 'lucide-react'
import { Board } from './Board.jsx'
import { outcomeName, PageTitle, Segmented, versus } from './Overview.jsx'
import { formatDate, locale, t, tn } from './i18n.mjs'
import { Explanation, moveSection } from './Explanation.jsx'
import { continuations, firstMoveOf, openingFamilies, parentLine, parseOpenings, scoreOf, searchOpenings } from './opening-library.mjs'
import { openingLessonId, withOpeningBranches } from './opening-courses.mjs'

let loading
function loadCatalog() {
  loading ||= Promise.all([
    import('../data/a.tsv?raw'), import('../data/b.tsv?raw'), import('../data/c.tsv?raw'),
    import('../data/d.tsv?raw'), import('../data/e.tsv?raw'), import('../data/opening-examples.json')
  ]).then(files => {
    const lines = parseOpenings(files.slice(0, -1).map(file => file.default))
    return { lines, families: withOpeningBranches(openingFamilies(lines)), examples: files.at(-1).default }
  })
  return loading
}

export function useOpeningCatalog() {
  const [catalog, setCatalog] = useState(null)
  useEffect(() => {
    let live = true
    loadCatalog().then(result => { if (live) setCatalog(result) })
    return () => { live = false }
  }, [])
  return catalog
}

export function numberedOpeningMoves(moves) {
  return moves.map((san, index) => index % 2 === 0 ? (index / 2 + 1) + '. ' + san : san).join(' ')
}

function entryName(entry) {
  return entry.guided ? t(entry.name) : t(entry.variation || 'Main line')
}

export function openingChapterTitle(chapter) {
  return chapter.branch ? t(chapter.branch) + ' · ' + t(chapter.name) : t(chapter.name)
}

function Record({ record }) {
  if (!record?.played) return null
  return <span className="record">
    <span className="record-bar" aria-hidden="true">
      <span className="win" style={{ flexGrow: record.win }} /><span className="draw" style={{ flexGrow: record.draw }} /><span className="loss" style={{ flexGrow: record.loss }} />
    </span>
    <span className="record-text">{t('{win} W / {draw} D / {loss} L', { win: record.win, draw: record.draw, loss: record.loss })} · {t('score {n}%', { n: scoreOf(record) })}</span>
  </span>
}

const firstMoveOptions = () => [['all', t('All')], ['e4', '1.e4'], ['d4', '1.d4'], ['c4', '1.c4'], ['Nf3', '1.Nf3'], ['other', t('Other')]]

export function OpeningCards({ families, record, onOpen }) {
  return <div className="family-grid">{families.map(family => {
    const mine = record.families.get(family.name)
    return <button key={family.name} className="panel family-card" onClick={() => onOpen(family.name)}>
      <strong>{t(family.name)}</strong>
      <small>{family.eco} · {tn(family.lineCount, '{n} line', '{n} lines')}</small>
      <span className="family-moves">{numberedOpeningMoves(family.root.moves)}</span>
      {mine && <small className="family-mine">{tn(mine.all.played, 'You played it once', 'You played it {n} times')} · {t('score {n}%', { n: scoreOf(mine.all) })}</small>}
    </button>
  })}</div>
}

export function LibraryIndex({ catalog, recommended, record, state, setState, onOpen }) {
  const { query, first, sort, limit } = state
  const language = locale()
  const byName = (a, b) => t(a.name).localeCompare(t(b.name), language)
  const recommendedRank = new Map(recommended.map((name, i) => [name, i]))
  const shown = catalog.families.filter(family => first === 'all' || [family, ...family.branches]
    .some(item => item.lines.some(line => firstMoveOf(line) === first))).sort(byName)
  const featured = sort === 'recommended' ? recommended.flatMap(name => shown.filter(family => family.name === name)) : []
  const other = shown.filter(family => !featured.includes(family))
  const results = query.trim() ? searchOpenings(catalog.lines, query, t)
    .filter(line => first === 'all' || firstMoveOf(line) === first) : null
  if (results) {
    const rank = name => recommendedRank.get(name) ?? recommended.length
    results.sort((a, b) => {
      return (sort === 'recommended' ? rank(a.family) - rank(b.family) : 0) || byName(a, b)
    })
  }
  const update = values => setState({ ...state, ...values, limit: 60 })
  return <>
    <div className="library-toolbar">
      <label className="library-search"><Search size={16} aria-hidden="true" />
        <input type="search" value={query} placeholder={t('Search by name, ECO code or moves')} aria-label={t('Search openings')}
          onChange={event => update({ query: event.target.value })} onKeyDown={event => { if (event.key === 'Escape') update({ query: '' }) }} />
        {query && <button className="title-icon" onClick={() => update({ query: '' })} aria-label={t('Clear search')}><X size={15} /></button>}
      </label>
      <label className="library-sort">{t('Sort by')}
        <select value={sort} onChange={event => update({ sort: event.target.value })}>
          <option value="recommended">{t('Recommended')}</option>
          <option value="name">{t('Opening name')}</option>
        </select>
      </label>
      <Segmented value={first} onChange={value => update({ first: value })} label={t('First move')} options={firstMoveOptions()} />
    </div>
    {results ? <section className="panel line-list">
      {results.length ? <>
        {results.slice(0, limit).map(line => <LineRow key={line.id} entry={line} subtitle={t(line.family) + ' · ' + numberedOpeningMoves(line.moves)}
          played={record.lines.get(line.name)} onOpen={() => onOpen(line.family, line.id)} />)}
        {results.length > limit && <div className="library-more"><button className="button secondary"
          onClick={() => setState({ ...state, limit: limit + 60 })}>{t('Show more results')} · {limit} / {results.length}</button></div>}
      </> : <p className="muted list-more">{t('No opening matches your search.')}</p>}
    </section> : <>
      {featured.length > 0 && <section>
        <h2 className="section-title">{t('Recommended for you')}</h2>
        <OpeningCards families={featured} record={record} onOpen={onOpen} />
      </section>}
      {other.length > 0 && <section>
        <h2 className="section-title">{t(featured.length ? 'More openings' : 'All openings')}</h2>
        <OpeningCards families={other} record={record} onOpen={onOpen} />
      </section>}
    </>}
  </>
}

function LineRow({ entry, subtitle, played, practiced, legacy, onOpen }) {
  return <button className="line-row" onClick={onOpen}>
    <span className="line-eco">{entry.eco}</span>
    <span className="line-name"><strong>{entryName(entry)}</strong>
      <small>{subtitle || numberedOpeningMoves(entry.moves.slice(0, entry.namedPlies ?? entry.moves.length))}</small></span>
    {practiced && <span className="line-completed"><Check size={15} aria-hidden="true" /> {t('Completed')}</span>}
    {legacy && !practiced && <small className="line-played">{t('Practiced')}</small>}
    {played?.played > 0 && <span className="line-played">{tn(played.played, '{n} game', '{n} games')}</span>}
    <ChevronRight className="line-arrow" size={16} aria-hidden="true" />
  </button>
}

export function OpeningSidePicker({ side, onChange }) {
  return <Segmented value={side} onChange={onChange} label={t('Your side')}
    options={[['w', t('Play as White')], ['b', t('Play as Black')]]} />
}

export function OpeningCourse({ family, chapters, chapterId, onChapter, side, onSide, record, completed, onOpen, related, onRelated }) {
  const entries = chapters.flatMap(chapter => chapter.entries)
  const isComplete = entry => !!completed[openingLessonId(entry, side)]
  const finished = entries.filter(isComplete).length
  const active = chapters.find(chapter => chapter.id === chapterId) || chapters[0]
  const mine = record.families.get(family.name)
  const next = entries.find(entry => !entry.guided && !isComplete(entry)) || entries.find(entry => !isComplete(entry)) || entries[0]
  return <>
    <section className="panel section-panel course-summary">
      <div>
        <OpeningSidePicker side={side} onChange={onSide} />
        <p>{t(side === 'w' ? 'Learn the variations from White’s side.' : 'Learn Black’s replies and plans in each variation.')}</p>
        {mine?.[side].played > 0 && <Record record={mine[side]} />}
      </div>
      <div className="course-progress">
        <div><strong>{t('Lesson progress')}</strong> <span>{finished} / {entries.length}</span></div>
        <progress value={finished} max={entries.length} aria-label={t('Lesson progress')} />
        <button className="button primary" onClick={() => onOpen(next.id)}><Play size={15} />
          {t(finished === entries.length ? 'Review lessons' : finished ? 'Continue learning' : 'Start first lesson')}</button>
      </div>
    </section>
    <h2 className="section-title">{t('Chapters')}</h2>
    <div className="course-chapters">
      {chapters.map(chapter => {
        const opened = active === chapter && chapterId !== ''
        return <section className="panel course-chapter" key={chapter.id}>
          <h3><button className="course-chapter-toggle" aria-expanded={opened} onClick={() => onChapter(opened ? '' : chapter.id)}>
            <BookOpen size={17} aria-hidden="true" /><span>{openingChapterTitle(chapter)}</span>
            <small>{chapter.entries.filter(isComplete).length} / {chapter.entries.length}</small>
            <ChevronDown className="chapter-chevron" size={17} aria-hidden="true" />
          </button></h3>
          {opened && <div className="line-list">{chapter.entries.map(entry => <LineRow key={entry.id} entry={entry}
            subtitle={entry.guided ? t(entry.description) : undefined} played={record.lines.get(entry.name)}
            practiced={isComplete(entry)} legacy={completed['line:' + entry.id]} onOpen={() => onOpen(entry.id)} />)}</div>}
        </section>
      })}
    </div>
    {related.length > 0 && <section>
      <h2 className="section-title">{t('Related opening courses')}</h2>
      <OpeningCards families={related} record={record} onOpen={onRelated} />
    </section>}
  </>
}

export function OpeningLesson({ entry, side, onSide, completed, catalog, record, games, onPractice, onGame, onRelated, onNext }) {
  const frames = useMemo(() => {
    const chess = new Chess()
    return [{ fen: chess.fen() }, ...entry.moves.map(san => { const move = chess.move(san); return { fen: chess.fen(), move } })]
  }, [entry])
  const namedPlies = entry.namedPlies ?? entry.moves.length
  const hasExample = namedPlies < entry.moves.length
  const [ply, setPly] = useState(namedPlies)
  useEffect(() => {
    const onKey = event => {
      if (event.target.closest?.('input, textarea, select')) return
      if (event.key === 'ArrowLeft') setPly(value => Math.max(0, value - 1))
      if (event.key === 'ArrowRight') setPly(value => Math.min(frames.length - 1, value + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [frames])
  const next = entry.guided ? [] : continuations(catalog.lines, entry)
  const parent = entry.guided ? null : parentLine(catalog.lines, { ...entry, moves: entry.moves.slice(0, namedPlies) })
  const mine = games.filter(game => game.timeClass !== 'sample' && game.opening?.name === entry.name)
  const frame = frames[ply]
  const canPlay = entry.moves.length > (side === 'w' ? 0 : 1)
  const moveList = (start, end) => <ol className="line-moves">{entry.moves.slice(start, end).map((san, i) => {
    const index = start + i
    if (i > 0 && index % 2 === 1) return null
    return <li key={index}>
      <span className="muted">{Math.floor(index / 2) + 1}{index % 2 === 0 ? '.' : '…'}</span>
      <button className={ply === index + 1 ? 'active' : ''} onClick={() => setPly(index + 1)}>{san}</button>
      {index % 2 === 0 && index + 1 < end && <button className={ply === index + 2 ? 'active' : ''} onClick={() => setPly(index + 2)}>{entry.moves[index + 1]}</button>}
    </li>
  })}</ol>
  return <div className="study-grid">
    <div className="study-side">
      <Board fen={frame.fen} orientation={side} last={frame.move ? [frame.move.from, frame.move.to] : []} label="Opening line chessboard" />
      <div className="panel replay-controls">
        <span className="muted">{frame.move ? (frame.move.color === 'w' ? Math.ceil(ply / 2) + '. ' : Math.ceil(ply / 2) + '… ') + frame.move.san : t('Starting position')}</span>
        <div className="replay-buttons">
          <button className="title-icon" onClick={() => setPly(0)} disabled={!ply} aria-label={t('First move')}><ChevronsLeft size={18} /></button>
          <button className="title-icon" onClick={() => setPly(ply - 1)} disabled={!ply} aria-label={t('Previous move')}><ChevronLeft size={18} /></button>
          <button className="title-icon" onClick={() => setPly(ply + 1)} disabled={ply >= frames.length - 1} aria-label={t('Next move')}><ChevronRight size={18} /></button>
          <button className="title-icon" onClick={() => setPly(frames.length - 1)} disabled={ply >= frames.length - 1} aria-label={t('Last move')}><ChevronsRight size={18} /></button>
        </div>
      </div>
    </div>
    <div className="study-side">
      <section className="panel section-panel course-replay">
        <OpeningSidePicker side={side} onChange={onSide} />
        <div className="course-lesson-actions">
          {canPlay && <button className="button primary" onClick={onPractice}><Play size={15} />{t(side === 'w' ? 'Practice as White' : 'Practice as Black')}</button>}
          {onNext && <button className="button secondary" onClick={onNext}>{t('Next lesson')} <ChevronRight size={16} /></button>}
          {completed[openingLessonId(entry, side)] && <small className="line-completed"><Check size={15} /> {t('Completed')}</small>}
        </div>
        {entry.guided && <p className="muted">{t(entry.description)}</p>}
        <h2>{t('Moves')}</h2>
        {moveList(0, namedPlies)}
        {hasExample && <><h3>{t('Example continuation')}</h3>{moveList(namedPlies, entry.moves.length)}</>}
        {frame.move ? <Explanation sections={[moveSection(frames[ply - 1].fen, frame.move.lan, '{move}', { san: frame.move.san, sound: true })]} />
          : <p className="muted">{t('Step through the moves to see what each one does.')}</p>}
      </section>
      {(parent || next.length > 0) && <section className="panel line-list compact">
        {parent && <><h3 className="list-heading">{t('Continues from')}</h3>
          <LineRow entry={parent} subtitle={t(parent.family) + ' · ' + numberedOpeningMoves(parent.moves)}
            played={record.lines.get(parent.name)} onOpen={() => onRelated(parent)} /></>}
        {next.length > 0 && <><h3 className="list-heading">{t('Continuations')}</h3>
          {next.map(item => <LineRow key={item.id} entry={item} subtitle={t(item.family) + ' · ' + numberedOpeningMoves(item.moves)}
            played={record.lines.get(item.name)} onOpen={() => onRelated(item)} />)}</>}
      </section>}
      {mine.length > 0 && <section className="panel line-list compact">
        <h3 className="list-heading">{t('Your games with this line')}</h3>
        {mine.slice(0, 8).map(game => <button key={game.id} className="line-row" onClick={() => onGame(game)}>
          <span className={'line-eco outcome ' + game.outcome.toLowerCase()}>{outcomeName(game.outcome)}</span>
          <span className="line-name"><strong>{versus(game)}</strong>
            <small>{game.endTime ? formatDate(game.endTime * 1000, { month: 'short', day: 'numeric' }) : ''}</small></span>
        </button>)}
      </section>}
    </div>
  </div>
}

export function YourOpenings({ record, onFamily, onImport }) {
  if (!record.list.length) return <section className="panel empty">
    <h2>{t('No imported games yet')}</h2>
    <p>{t('Import games to see which openings you play and how you score with them.')}</p>
    <div className="actions"><button className="button primary" onClick={onImport}>{t('Import games')}</button></div>
  </section>
  return <div className="stats-columns your-openings">{['w', 'b'].map(color => {
    const rows = record.list.filter(family => family[color].played).sort((a, b) => b[color].played - a[color].played)
    return <section key={color} className="panel line-list">
      <h3 className="list-heading">{t(color === 'w' ? 'As White' : 'As Black')}</h3>
      {rows.length ? rows.map(family => <button key={family.name} className="line-row" onClick={() => onFamily(family.name, color)}>
        <span className="line-name"><strong>{t(family.name)}</strong><small>{tn(family[color].played, '{n} game', '{n} games')}</small></span>
        <Record record={family[color]} />
      </button>) : <p className="muted list-more">{t('No games with this colour yet.')}</p>}
    </section>
  })}</div>
}
