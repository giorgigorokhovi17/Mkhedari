import React, { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Check, ChevronRight, Crosshair, Focus, History, ListChecks, Play, Plus, Target, TrendingUp, X } from 'lucide-react'
import { Board } from './Board.jsx'
import { endgames, lessons, topics, trainingFocus } from './study-data.mjs'
import { phases, puzzleRecord, themes, today, trackPuzzleRecord } from './puzzle-data.mjs'
import { onboardingOptions } from './coach.mjs'
import { firstBlackOpening, starterLessons } from './starter.mjs'
import { BookOpen, CircleCheck, Crown, Puzzle, ShieldCheck } from 'lucide-react'

export const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1)
export const colorName = color => color === 'w' ? 'White' : 'Black'

const preview = new Chess()
preview.loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6')

export function PageTitle({ title, subtitle, children }) {
  return <header className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{children}</header>
}

function greeting() {
  const hour = new Date().getHours()
  return hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

const sameDay = time => time && today(time) === today()

function TodayPlan({ coach, drills, attempts, puzzles, completed, onCoachPractice, onGames, onPuzzles, onLesson }) {
  const tasks = coach.recommendations.map(item => {
    if (item.kind === 'learn') return { icon: BookOpen, title: 'Learn chess', text: item.label,
      done: starterLessons.some(lesson => sameDay(completed[lesson.id])), action: () => onLesson('openings', item.lessonId), label: 'Start lesson' }
    if (item.kind === 'puzzles') {
      const record = trackPuzzleRecord(puzzles, item.track, coach.puzzleTargets[item.track])
      const tried = record.days[today()]?.n || 0
      const easy = ['starter', 'beginner'].includes(coach.level)
      const style = item.track !== 'mix' ? `${item.track} ` : easy ? 'easy ' : ''
      const focus = themes[item.focus]?.label || phases[item.focus]?.label
      return { icon: Puzzle, title: `${item.count} ${style}puzzles`, text: `${Math.min(tried, item.count)} of ${item.count} today${focus ? ` · Focus on ${focus.toLowerCase()}` : ''}`,
        done: tried >= item.count, action: () => onPuzzles(item.track === 'mix' ? { kind: 'mix' } : { kind: 'track', value: item.track }),
        label: 'Solve', progress: Math.min(1, tried / item.count) }
    }
    if (item.kind === 'practice') {
      const positions = drills.filter(drill => drill.game.timeClass === item.mode)
      const solved = positions.filter(drill => sameDay(attempts[drill.id]?.lastSolvedAt)).length
      const due = positions.filter(drill => (attempts[drill.id]?.dueAt || 0) <= Date.now()).length
      const goal = Math.min(item.count, due + solved)
      return { icon: Target, title: goal ? `Fix ${goal} ${item.mode} ${goal === 1 ? 'mistake' : 'mistakes'}` : `${capitalize(item.mode)} review`,
        text: goal ? `${Math.min(solved, goal)} of ${goal} today` : positions.length ? 'All caught up for now' : `Analyze a finished ${item.mode} game to get practice positions`,
        done: positions.length > 0 && solved >= goal, action: positions.length ? () => onCoachPractice(item.mode) : onGames,
        label: positions.length ? 'Practice' : 'Your games' }
    }
    const opening = item.kind === 'opening'
    return { icon: opening ? BookOpen : Crown, title: opening ? 'Opening line' : 'Endgame technique', text: item.label,
      done: (opening ? [...lessons, firstBlackOpening] : endgames).some(lesson => sameDay(completed[lesson.id])),
      action: () => onLesson(opening ? 'openings' : 'endgames', item.lessonId), label: opening ? 'Learn' : 'Train' }
  })
  const finished = tasks.filter(task => task.done).length
  return <section className="panel section-panel plan-panel">
    <div className="section-head"><div><h2>Today’s plan</h2><small className="muted">{finished} of {tasks.length} done</small></div>
      <div className="plan-progress"><span style={{ width: finished / tasks.length * 100 + '%' }} /></div></div>
    <div className="plan-list" style={{ '--plan-size': tasks.length }}>{tasks.map(task => <button key={task.title} className={'plan-item' + (task.done ? ' done' : '')} onClick={task.action}>
      <span className="plan-icon">{task.done ? <CircleCheck size={20} /> : <task.icon size={19} />}</span>
      <span className="plan-text"><strong>{task.title}</strong><small>{task.text}</small>
        {task.progress !== undefined && !task.done && <span className="plan-bar"><span style={{ width: task.progress * 100 + '%' }} /></span>}</span>
      <span className="plan-action">{task.label} <ArrowRight size={14} /></span>
    </button>)}</div>
  </section>
}

function CoachSummary({ coach, username, onboarding, onOnboarding }) {
  return <section className="panel section-panel coach-summary">
    <div className="section-head"><div><h2>Here’s your plan</h2>
      <small className="muted">{capitalize(coach.level)} · {capitalize(coach.mainTimeControl)} focus</small>
    </div><Target size={20} /></div>
    {!username && <div className="coach-onboarding"><strong>How much chess have you played?</strong>
      <div className="actions">{onboardingOptions.map(option => <button key={option.id} className={'button ' + (onboarding === option.id ? 'primary' : 'secondary')}
        aria-pressed={onboarding === option.id} onClick={() => onOnboarding(option.id)}>{option.label}</button>)}</div></div>}
    {username && <dl className="metric-list coach-ratings">{Object.entries(coach.ratings).map(([mode, data]) => <div key={mode}>
      <dt>{capitalize(mode)}</dt><dd>{data.rating ?? '—'}</dd></div>)}</dl>}
    {coach.weaknesses.length > 0 && <div className="coach-evidence">
      {coach.weaknesses.slice(0, 3).map(({ theme, mode, source, count, total }) => <div className="focus-row" key={theme + mode + source}>
        <strong>{theme}</strong><small>{source === 'games'
          ? `${count} of your last ${total} analyzed ${mode} ${total === 1 ? 'game' : 'games'}`
          : `${count} missed in ${total} puzzle attempts`}</small>
      </div>)}
    </div>}
  </section>
}

export function Overview({ games, reports, drills, due, username, account, puzzles, completed, coach, onboarding, attempts, onOnboarding, onImport, onSample, onGames, onGame,
  onPractice, onCoachPractice, onOpenings, onLesson, onPuzzles }) {
  const reviewed = games.filter(game => reports[game.id]).length
  const [focus, ...other] = trainingFocus(drills)
  return <>
    <PageTitle title={greeting() + (username ? ', ' + (account?.username || username) : '')}
      subtitle={username ? 'Here’s what to study today.' : 'Import your games, then follow a short daily plan.'} />
    <CoachSummary coach={coach} username={username} onboarding={onboarding} onOnboarding={onOnboarding} />
    <TodayPlan coach={coach} drills={drills} attempts={attempts} puzzles={puzzles} completed={completed}
      onCoachPractice={onCoachPractice} onGames={onGames} onPuzzles={onPuzzles} onLesson={onLesson} />
    <section className="hero panel">
      <div className="hero-copy">
        <div className="hero-icon"><Focus size={23} /></div>
        <h2>{focus ? focus.theme : 'Learn from your own games.'}</h2>
        <p>{focus ? topics[focus.theme] : 'Import your recent Chess.com games and turn the positions that cost you into short, repeatable drills.'}</p>
        <div className="actions">
          <button className="button primary" onClick={focus ? onPractice : onImport}>
            {focus ? <Target size={17} /> : <ArrowDownToLine size={17} />}
            {focus ? 'Start practice' : 'Import from Chess.com'} <ArrowRight size={16} />
          </button>
          {!focus && <button className="button ghost" onClick={onSample}><Play size={15} /> Try a sample</button>}
        </div>
      </div>
      <div className="hero-board" aria-hidden="true"><Board fen={preview.fen()} last={['d7', 'd6']} /></div>
    </section>
    <div className="stats">
      <Stat icon={History} label="Games imported" value={games.filter(game => game.timeClass !== 'sample').length} />
      <Stat icon={ListChecks} label="Games analyzed" value={reviewed} />
      <Stat icon={Target} label="Drills ready" value={due} />
      <Stat icon={Puzzle} label="Mix puzzle rating" value={puzzleRecord(puzzles, coach.puzzleTargets.mix).rating} />
    </div>
    <div className="overview-lower">
      <section className="panel section-panel">
        <div className="section-head"><h2>Recent games</h2><button className="button ghost" onClick={onGames}>View all <ArrowUpRight size={16} /></button></div>
        {games.length ? <div>{games.slice(0, 4).map(game => <GameRow key={game.id} game={game} report={reports[game.id]} onClick={() => onGame(game)} />)}</div>
          : <div className="mini-empty"><History size={23} /><div><strong>Your game list is empty</strong><p>Import with your Chess.com username.</p></div>
            <button className="icon-button" aria-label="Start importing" onClick={onImport}><Plus size={20} /></button></div>}
      </section>
      <section className="panel section-panel focus-panel">
        <div className="section-head"><h2>Training focus</h2><TrendingUp size={19} /></div>
        {focus ? [focus, ...other].slice(0, 3).map(({ theme, count }) => <div className="focus-row" key={theme}>
          <span>{theme}</span><small>{count} {count === 1 ? 'game' : 'games'}</small>
        </div>) : <p>Analyze games to see which mistakes repeat across your games.</p>}
        <button className="button ghost" onClick={onOpenings}>Explore opening lessons <ArrowRight size={15} /></button>
      </section>
    </div>
  </>
}

function Stat({ icon: Icon, label, value }) {
  return <div className="panel stat"><span className="stat-icon"><Icon size={20} /></span><div><strong>{value}</strong><span>{label}</span></div></div>
}

export function Empty({ icon: Icon, title, text, action, onAction, children }) {
  return <div className="panel empty"><span className="stat-icon"><Icon size={23} /></span><h2>{title}</h2><p>{text}</p>
    <div className="actions"><button className="button primary" onClick={onAction}>{action} <ArrowRight size={16} /></button>{children}</div></div>
}

export function ImportDialog({ username, onImport, onClose }) {
  const [name, setName] = useState(username)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try { await onImport(name) }
    catch (failure) {
      setError(failure.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/, ''))
      setBusy(false)
    }
  }

  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <form onSubmit={submit}>
      <div className="section-head"><div className="stat-icon"><ArrowDownToLine size={20} /></div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close import" disabled={busy}><X size={21} /></button>
      </div>
      <h2>Import from Chess.com</h2>
      <p>Enter your public username to save the account, load its stats, and import up to 25 recent finished games.</p>
      <label htmlFor="username">Chess.com username</label>
      <input id="username" autoFocus value={name} onChange={event => setName(event.target.value)} required
        spellCheck="false" autoComplete="off" maxLength={30} placeholder="Your username" />
      {error && <p className="error" role="alert">{error}</p>}
      <p className="fair-note"><ShieldCheck size={14} /> Mkhedari reads your public profile, stats, and finished games without signing in.</p>
      <button className="button primary" type="submit" disabled={busy || !name.trim()}>
        {busy ? <><span className="spinner" /> Importing…</> : <>Import games <ArrowRight size={16} /></>}
      </button>
    </form>
  </dialog>
}

function GameRow({ game, report, onClick }) {
  return <button className="game-row" onClick={onClick}>
    <span className={'game-piece ' + game.color}>{game.color === 'w' ? '♘' : '♞'}</span>
    <span className="game-detail"><strong>{game.timeClass === 'sample' ? game.opponent : 'vs. ' + game.opponent}</strong>
      <small>{game.opening?.name || 'Unclassified opening'} · {capitalize(game.timeClass)}</small></span>
    <span className={'outcome ' + game.outcome.toLowerCase()}>{game.outcome}</span>
    {report && <Check className="reviewed" size={17} aria-label="Analyzed" />}
    <ChevronRight className="row-arrow" size={16} />
  </button>
}

export function Games({ games, reports, username, onGame, onImport, onSample, job, progress, onBatch, onStop }) {
  const [filter, setFilter] = useState('all')
  const pending = games.filter(game => !reports[game.id] && game.timeClass !== 'sample')
  const filtered = games.filter(game => filter === 'all' || (filter === 'reviewed' ? reports[game.id] : !reports[game.id]))
  return <>
    <PageTitle title="Your games" subtitle={username ? 'Finished games imported for ' + username : 'Analyze finished games and find positions to practice.'}>
      {pending.length > 0 && <button className="button primary" disabled={!!job} onClick={() => onBatch(pending, true)}>
        <Crosshair size={17} /> Analyze {pending.length === 1 ? '1 game' : pending.length + ' games'}
      </button>}
    </PageTitle>
    {!!job?.batch && <div className="panel batch-panel" role="status"><div><strong>Analyzing game {job.index + 1} of {job.total}</strong>
      <small>{progress?.stage || 'Starting Stockfish'}{progress && ' · ' + progress.done + '/' + progress.total}</small></div>
      <button className="button secondary" onClick={onStop}>Stop after this game</button></div>}
    {games.length ? <section className="panel section-panel">
      <div className="filters" aria-label="Filter games">{[['all', 'All games'], ['pending', 'To analyze'], ['reviewed', 'Analyzed']].map(([id, text]) =>
        <button key={id} className={filter === id ? 'filter active' : 'filter'} aria-pressed={filter === id} onClick={() => setFilter(id)}>{text}</button>)}</div>
      {filtered.length ? filtered.map(game => <GameRow key={game.id} game={game} report={reports[game.id]} onClick={() => onGame(game)} />)
        : <p className="no-results">No games match this filter.</p>}
    </section> : <Empty icon={History} title="No games here yet" text="Fetch your recent games with your Chess.com username."
      action="Import games" onAction={onImport}><button className="button ghost" onClick={onSample}><Play size={15} /> Try a sample</button></Empty>}
  </>
}
