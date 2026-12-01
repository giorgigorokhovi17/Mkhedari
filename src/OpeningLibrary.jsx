import React, { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, X } from 'lucide-react'
import { Board } from './Board.jsx'
import { outcomeName, Segmented, versus } from './Overview.jsx'
import { formatDate, t, tn } from './i18n.mjs'
import { Explanation, moveSection } from './Explanation.jsx'
import { continuations, firstMoveOf, openingFamilies, parentLine, parseOpenings, scoreOf, searchOpenings } from './opening-library.mjs'

// The list is about 400 KB, so it loads the first time the library opens.
let loading = null
function loadLines() {
  loading ||= Promise.all([import('../data/a.tsv?raw'), import('../data/b.tsv?raw'), import('../data/c.tsv?raw'),
    import('../data/d.tsv?raw'), import('../data/e.tsv?raw')]).then(files => parseOpenings(files.map(file => file.default)))
  return loading
}

export function useOpeningLines() {
  const [lines, setLines] = useState(null)
  useEffect(() => {
    let live = true
    loadLines().then(result => { if (live) setLines(result) })
    return () => { live = false }
  }, [])
  return lines
}

export const lineTitle = line => line.variation ? t(line.family) + ': ' + line.variation : t(line.family)

function numbered(moves) {
  return moves.map((san, index) => index % 2 === 0 ? (index / 2 + 1) + '. ' + san : san).join(' ')
}

function Record({ record }) {
  if (!record?.played) return null
  const score = scoreOf(record)
  return <span className="record">
    <span className="record-bar" aria-hidden="true">
      <span className="win" style={{ flexGrow: record.win }} /><span className="draw" style={{ flexGrow: record.draw }} /><span className="loss" style={{ flexGrow: record.loss }} />
    </span>
    <span className="record-text">{t('{win} W / {draw} D / {loss} L', { win: record.win, draw: record.draw, loss: record.loss })} · {t('score {n}%', { n: score })}</span>
  </span>
}

const firstMoveOptions = () => [['all', t('All')], ['e4', '1.e4'], ['d4', '1.d4'], ['c4', '1.c4'], ['Nf3', '1.Nf3'], ['other', t('Other')]]

export function LibraryIndex({ lines, record, state, setState }) {
  const families = useMemo(() => openingFamilies(lines), [lines])
  const { query, first } = state
  const shown = families.filter(family => first === 'all' || family.first === first)
  const results = useMemo(() => query.trim() ? searchOpenings(lines, query, name => t(name))
    .filter(line => first === 'all' || firstMoveOf(line) === first) : null, [lines, query, first])
  return <>
    <div className="library-toolbar">
      <label className="library-search"><Search size={16} aria-hidden="true" />
        <input type="search" value={query} placeholder={t('Search by name, ECO code or moves')} aria-label={t('Search openings')}
          onChange={event => setState({ ...state, query: event.target.value })} onKeyDown={event => { if (event.key === 'Escape') setState({ ...state, query: '' }) }} />
        {query && <button className="title-icon" onClick={() => setState({ ...state, query: '' })} aria-label={t('Clear search')}><X size={15} /></button>}
      </label>
      <Segmented value={first} onChange={value => setState({ ...state, first: value })} label={t('First move')} options={firstMoveOptions()} />
    </div>
    {results ? <section className="panel line-list">
      {results.length ? <>
        {results.slice(0, 120).map(line => <LineRow key={line.id} line={line} played={record.lines.get(line.name)} onOpen={() => setState({ ...state, family: line.family, line: line.id })} />)}
        {results.length > 120 && <p className="muted list-more">{t('Showing the first {shown} of {total} matches. Add more words to narrow the search.', { shown: 120, total: results.length })}</p>}
      </> : <p className="muted list-more">{t('No opening matches your search.')}</p>}
    </section>
      : <div className="family-grid">{shown.map(family => {
        const mine = record.families.get(family.name)
        return <button key={family.name} className="panel family-card" onClick={() => setState({ ...state, family: family.name, line: null })}>
          <strong>{t(family.name)}</strong>
          <small>{family.eco} · {tn(family.lines.length, '{n} line', '{n} lines')}</small>
          <span className="family-moves">{numbered(family.root.moves)}</span>
          {mine && <small className="family-mine">{tn(mine.all.played, 'You played it once', 'You played it {n} times')} · {t('score {n}%', { n: scoreOf(mine.all) })}</small>}
        </button>
      })}</div>}
  </>
}

function LineRow({ line, played, practiced, onOpen, inFamily = false }) {
  return <button className="line-row" onClick={onOpen}>
    <span className="line-eco">{line.eco}</span>
    <span className="line-name"><strong>{line.variation || t('Main line')}</strong>
      <small>{line.variation && !inFamily ? t(line.family) + ' · ' : ''}{numbered(line.moves)}</small></span>
    {practiced && <Check size={16} className="line-done" aria-label={t('Practiced')} />}
    {played?.played > 0 && <span className="line-played">{tn(played.played, '{n} game', '{n} games')}</span>}
  </button>
}

export function LibraryFamily({ lines, record, completed, state, setState }) {
  const family = useMemo(() => openingFamilies(lines).find(item => item.name === state.family), [lines, state.family])
  if (!family) return null
  const mine = record.families.get(family.name)
  return <>
    <button className="button ghost back" onClick={() => setState({ ...state, family: null, line: null })}><ArrowLeft size={16} /> {t('Library')}</button>
    <header className="page-title"><div><h1>{t(family.name)}</h1>
      <p>{family.eco} · {tn(family.lines.length, '{n} line', '{n} lines')}</p></div></header>
    {mine && <section className="panel section-panel family-record">
      <div><h2>{t('Your games')}</h2><small className="muted">{tn(mine.all.played, '{n} game', '{n} games')}</small></div>
      {['w', 'b'].filter(color => mine[color].played).map(color => <div key={color}><small className="muted">{t(color === 'w' ? 'As White' : 'As Black')}</small><Record record={mine[color]} /></div>)}
    </section>}
    <section className="panel line-list">{family.lines.map(line =>
      <LineRow key={line.id} line={line} inFamily played={record.lines.get(line.name)} practiced={completed['line:' + line.id]}
        onOpen={() => setState({ ...state, line: line.id })} />)}</section>
  </>
}

export function LibraryLine({ lines, record, games, completed, state, setState, onPractice, onGame }) {
  const line = lines.find(item => item.id === state.line)
  const frames = useMemo(() => {
    if (!line) return []
    const chess = new Chess()
    return [{ fen: chess.fen() }, ...line.moves.map(san => { const move = chess.move(san); return { fen: chess.fen(), move } })]
  }, [line])
  const [ply, setPly] = useState(frames.length - 1)
  useEffect(() => setPly(frames.length - 1), [frames])
  useEffect(() => {
    const onKey = event => {
      if (event.target.closest?.('input, textarea, select')) return
      if (event.key === 'ArrowLeft') setPly(value => Math.max(0, value - 1))
      if (event.key === 'ArrowRight') setPly(value => Math.min(frames.length - 1, value + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [frames])
  if (!line) return null
  const next = continuations(lines, line)
  const parent = parentLine(lines, line)
  const mine = games.filter(game => game.timeClass !== 'sample' && game.opening?.name === line.name)
  const frame = frames[ply]
  const yours = side => line.moves.some((_, index) => (index % 2 === 0) === (side === 'w'))
  return <>
    <button className="button ghost back" onClick={() => setState({ ...state, line: null })}><ArrowLeft size={16} /> {t(line.family)}</button>
    <header className="page-title"><div><h1>{lineTitle(line)}</h1><p>{line.eco} · {numbered(line.moves)}</p></div></header>
    <div className="study-grid">
      <div className="study-side">
        <Board fen={frame.fen} last={frame.move ? [frame.move.from, frame.move.to] : []} label="Opening line chessboard" />
        <div className="panel replay-controls">
          <span className="muted">{ply ? numbered(line.moves.slice(0, ply)).split(' ').slice(-2).join(' ') : t('Starting position')}</span>
          <div className="replay-buttons">
            <button className="title-icon" onClick={() => setPly(0)} disabled={!ply} aria-label={t('First move')}><ChevronsLeft size={18} /></button>
            <button className="title-icon" onClick={() => setPly(ply - 1)} disabled={!ply} aria-label={t('Previous move')}><ChevronLeft size={18} /></button>
            <button className="title-icon" onClick={() => setPly(ply + 1)} disabled={ply >= frames.length - 1} aria-label={t('Next move')}><ChevronRight size={18} /></button>
            <button className="title-icon" onClick={() => setPly(frames.length - 1)} disabled={ply >= frames.length - 1} aria-label={t('Last move')}><ChevronsRight size={18} /></button>
          </div>
        </div>
      </div>
      <div className="study-side">
        <section className="panel section-panel">
          <div className="section-head"><h2>{t('Moves')}</h2>{completed['line:' + line.id] && <small className="muted"><Check size={14} /> {t('Practiced')}</small>}</div>
          <ol className="line-moves">{line.moves.map((san, index) => index % 2 === 0 && <li key={index}>
            <span className="muted">{index / 2 + 1}.</span>
            <button className={ply === index + 1 ? 'active' : ''} onClick={() => setPly(index + 1)}>{san}</button>
            {line.moves[index + 1] && <button className={ply === index + 2 ? 'active' : ''} onClick={() => setPly(index + 2)}>{line.moves[index + 1]}</button>}
          </li>)}</ol>
          {frame.move && <Explanation sections={[moveSection(frames[ply - 1].fen, frame.move.lan, '{move}',
            { san: (frame.move.color === 'w' ? Math.ceil(ply / 2) + '. ' : Math.ceil(ply / 2) + '… ') + frame.move.san, sound: true })]} />}
          {!frame.move && <p className="muted">{t('Step through the moves to see what each one does.')}</p>}
          <p className="muted">{t('Play the line from memory. Your opponent’s moves are played for you.')}</p>
          <div className="actions">
            {yours('w') && <button className="button primary" onClick={() => onPractice(line, true)}>{t('Practice as White')}</button>}
            {yours('b') && <button className="button secondary" onClick={() => onPractice(line, false)}>{t('Practice as Black')}</button>}
          </div>
        </section>
        {(parent || next.length > 0) && <section className="panel line-list compact">
          {parent && <><h3 className="list-heading">{t('Continues from')}</h3>
            <LineRow line={parent} played={record.lines.get(parent.name)} onOpen={() => setState({ ...state, family: parent.family, line: parent.id })} /></>}
          {next.length > 0 && <><h3 className="list-heading">{t('Continuations')}</h3>
            {next.slice(0, 12).map(item => <LineRow key={item.id} line={item} played={record.lines.get(item.name)}
              onOpen={() => setState({ ...state, family: item.family, line: item.id })} />)}</>}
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
  </>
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
      {rows.length ? rows.map(family => <button key={family.name} className="line-row" onClick={() => onFamily(family.name)}>
        <span className="line-name"><strong>{t(family.name)}</strong><small>{tn(family[color].played, '{n} game', '{n} games')}</small></span>
        <Record record={family[color]} />
      </button>) : <p className="muted list-more">{t('No games with this colour yet.')}</p>}
    </section>
  })}</div>
}
