import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleHelp, Clock3, Crosshair,
  Flag, Layers, Lightbulb, ShieldCheck, Zap, Loader2, Play, RotateCcw, Sparkles, Swords, Target, TrendingUp } from 'lucide-react'
import { Board } from './Board.jsx'
import { capitalize, colorName, PageTitle } from './Overview.jsx'
import { endgames, lessons, topics } from './study-data.mjs'
import { ClassIcon, moveClasses } from './classes.jsx'
import { playSound, usePreferences } from './preferences.jsx'
import { firstBlackOpening, lessonPuzzles, starterLessons } from './starter.mjs'

function scoreLabel(score, color) {
  if (!score) return '—'
  const value = score.value * (color === 'b' ? -1 : 1)
  if (score.type === 'mate') return (value < 0 ? '−' : '') + 'M' + Math.abs(value)
  if (!value) return '0.0'
  return (value > 0 ? '+' : '−') + (Math.abs(value) / 100).toFixed(2)
}

function toMove(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
}

function clockLabel(seconds) {
  const whole = Math.floor(seconds)
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0')
}

// White's share of the evaluation bar, 0–100.
function whiteShare(score) {
  if (!score) return 50
  if (score.type === 'mate') return score.value > 0 ? 100 : score.value < 0 ? 0 : 50
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * score.value)) - 1)
}

function EvalBar({ score, orientation }) {
  const share = whiteShare(score)
  const white = orientation === 'w'
  const label = !score ? '' : score.type === 'mate' ? 'M' + Math.abs(score.value) : (Math.abs(score.value) / 100).toFixed(1)
  const leader = !score ? null : (score.type === 'mate' ? score.value > 0 : score.value >= 0) ? 'w' : 'b'
  return <div className={'eval-bar' + (white ? '' : ' flipped')} aria-label={'Evaluation ' + scoreLabel(score, 'w')}>
    <div className="eval-white" style={{ height: share + '%' }} />
    {label && <span className={'eval-label ' + (leader === orientation ? 'near' : 'far') + ' ' + leader}>{label}</span>}
  </div>
}

const summaryOrder = ['brilliant', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder']

export function Review({ game, report, progress, busy, onBack, onAnalyze, onPractice }) {
  const moves = useMemo(() => {
    const chess = new Chess()
    chess.loadPgn(game.pgn)
    return chess.history({ verbose: true })
  }, [game.pgn])
  const [cursor, setCursor] = useState(0)
  const [line, setLine] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const moveList = useRef(null)
  const detailed = report?.version >= 2 && Array.isArray(report.moves)
  const current = detailed && cursor > 0 && !line ? report.moves[cursor - 1] : null
  const focus = report?.moments.find(moment => moment.ply === cursor)
  const suggested = report?.moments[0]
  const highlighted = cursor > 0 ? moves[cursor - 1] : null
  const drillPlies = new Set([...(report?.moments || []), ...(report?.drills || [])].map(item => item.ply))
  const compared = useMemo(() => {
    if (!line) return null
    const chess = new Chess(line.fen)
    const played = []
    for (const uci of line.moves.slice(0, line.cursor)) {
      try { played.push(chess.move(toMove(uci))) } catch { break }
    }
    return { fen: chess.fen(), last: played.at(-1) }
  }, [line])
  const boardMove = line ? compared?.last : highlighted
  const orientation = flipped ? (game.color === 'w' ? 'b' : 'w') : game.color
  const arrows = current?.best ? [{ from: current.best.uci.slice(0, 2), to: current.best.uci.slice(2, 4), color: 'var(--board-arrow)' }] : []
  const badge = current && highlighted ? { square: highlighted.to, cls: current.cls } : null

  function step(delta) {
    if (line) setLine(previous => ({ ...previous, cursor: Math.max(0, Math.min(previous.cursor + delta, previous.moves.length)) }))
    else setCursor(previous => Math.max(0, Math.min(previous + delta, moves.length)))
  }

  function jumpTo(cls, color) {
    const matches = report.moves.filter(item => item.cls === cls && item.color === color)
    if (!matches.length) return
    const next = matches.find(item => item.ply + 1 > cursor) || matches[0]
    setLine(null)
    setCursor(next.ply + 1)
  }

  useEffect(() => {
    function handleKey(event) {
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      if (event.key === 'Home') { setLine(null); setCursor(0) }
      else if (event.key === 'End') { setLine(null); setCursor(moves.length) }
      else step(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [line, moves.length])

  useEffect(() => {
    const list = moveList.current
    const item = list?.querySelector('.move.active')
    if (!item) return
    const top = item.offsetTop
    if (top < list.scrollTop) list.scrollTop = top - 4
    else if (top + item.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + item.offsetHeight - list.clientHeight + 4
  }, [cursor])

  const counts = {}
  if (detailed) for (const item of report.moves) {
    counts[item.cls] = counts[item.cls] || { w: 0, b: 0 }
    counts[item.cls][item.color] += 1
  }
  const opponent = game.color === 'w' ? 'b' : 'w'

  return <>
    <button className="button ghost back" onClick={onBack}><ArrowLeft size={16} /> Your games</button>
    <PageTitle title={game.timeClass === 'sample' ? game.opponent : 'vs. ' + game.opponent}
      subtitle={(game.opening?.name || 'Unclassified opening') + ' · ' + capitalize(game.timeClass) + ' · ' + colorName(game.color) + ' · ' + game.outcome} />
    <div className="study-grid">
      <div>
        <div className="board-with-eval">
          {report && <EvalBar score={line ? null : report.scores[cursor]} orientation={orientation} />}
          <Board fen={compared?.fen || highlighted?.after || moves[0].before} last={boardMove ? [boardMove.from, boardMove.to] : []}
            orientation={orientation} label="Game position" arrows={arrows} badge={badge} />
        </div>
        <div className="panel board-toolbar">
          <span className="board-status">{line ? line.title + ' · ' + line.cursor + '/' + line.moves.length : 'Ply ' + cursor + ' of ' + moves.length}</span>
          <div className="toolbar-actions">
            <button className="icon-button" title="Start (Home)" aria-label="First move" disabled={!!line || !cursor} onClick={() => setCursor(0)}><ChevronsLeft size={18} /></button>
            <button className="icon-button" title="Previous move (←)" aria-label="Previous move" disabled={!(line ? line.cursor : cursor)} onClick={() => step(-1)}><ChevronLeft size={20} /></button>
            <button className="icon-button" title="Next move (→)" aria-label="Next move" disabled={line ? line.cursor === line.moves.length : cursor === moves.length}
              onClick={() => step(1)}><ChevronRight size={20} /></button>
            <button className="icon-button" title="End (End)" aria-label="Last move" disabled={!!line || cursor === moves.length} onClick={() => setCursor(moves.length)}><ChevronsRight size={18} /></button>
            <button className="icon-button" title="Flip board" aria-label="Flip board" onClick={() => setFlipped(!flipped)}><RotateCcw size={16} /></button>
          </div>
          {report && <span className="board-score" title="Stockfish estimate from your side">{line ? '—' : scoreLabel(report.scores[cursor], game.color)}</span>}
        </div>
      </div>
      <div className="study-side">
        <section className="panel section-panel coach">
          {!report ? <>
            <div className="section-head"><h2>Game review</h2><Sparkles size={19} /></div>
            <p>Stockfish checks every move, labels it from Brilliant to Blunder, and explains what went right or wrong.</p>
            <p className="fair-note"><ShieldCheck size={14} /> Analysis is only available for finished games.</p>
            <button className="button primary" onClick={onAnalyze} disabled={busy}>
              {busy && progress ? <span className="spinner" /> : <Crosshair size={17} />}
              {progress ? progress.stage + ' · ' + progress.done + '/' + progress.total : 'Analyze game'}
            </button>
          </> : !detailed ? <>
            <div className="section-head"><h2>Move-by-move feedback</h2><Sparkles size={19} /></div>
            <p>This game was analyzed before move-by-move feedback existed. Analyze it again to label every move.</p>
            <button className="button secondary" onClick={onAnalyze} disabled={busy}>
              {busy && progress ? <span className="spinner" /> : <Crosshair size={17} />}
              {progress ? progress.stage + ' · ' + progress.done + '/' + progress.total : 'Analyze again'}
            </button>
          </> : line ? <>
            <div className="coach-head"><Play size={18} /><strong>{line.title}</strong></div>
            <p>Step through the line with the arrows, then return to the game.</p>
            <button className="button ghost" onClick={() => setLine(null)}>Return to game</button>
          </> : current ? <>
            <div className="coach-who">{current.color === game.color ? 'Your move' : game.opponent + '’s move'} · {Math.floor(current.ply / 2) + 1}{current.color === 'w' ? '.' : '…'}</div>
            <div className="coach-head" style={{ '--class-color': moveClasses[current.cls].color }}>
              <ClassIcon cls={current.cls} size={30} />
              <strong>{current.san} {moveClasses[current.cls].headline}</strong>
              <span className="coach-score">{scoreLabel(report.scores[cursor], game.color)}</span>
            </div>
            <p>{current.text}</p>
            <div className="actions">
              {current.best && <button className="button secondary" onClick={() =>
                setLine({ title: 'Best line', fen: moves[cursor - 1].before, moves: current.bestPv, cursor: 1 })}>
                <Sparkles size={15} /> Show best line</button>}
              {current.replyPv?.length > 1 && <button className="button ghost" onClick={() =>
                setLine({ title: 'What happens next', fen: moves[cursor - 1].before, moves: current.replyPv, cursor: 2 })}>
                <Play size={15} /> Show the follow-up</button>}
              {current.color === game.color && drillPlies.has(current.ply) &&
                <button className="button ghost" onClick={() => onPractice(current.ply)}><Target size={15} /> Practice this</button>}
            </div>
          </> : <>
            <div className="section-head"><h2>Game review</h2><Sparkles size={19} /></div>
            <p>Step through the game with ← and → or click any move to see how strong it was and why.</p>
            <button className="button primary" onClick={() => setCursor(1)}>Start review <ArrowRight size={16} /></button>
          </>}
        </section>
        {detailed && <section className="panel section-panel summary-panel">
          <div className="summary-head"><span /><strong>You</strong><strong>{game.timeClass === 'sample' ? 'Opponent' : game.opponent}</strong></div>
          <div className="summary-accuracy"><span>Accuracy</span>
            <strong>{report.accuracy[game.color] ?? '—'}</strong><strong>{report.accuracy[opponent] ?? '—'}</strong></div>
          {summaryOrder.map(cls => <div key={cls} className="summary-row" style={{ '--class-color': moveClasses[cls].color }}>
            <span>{moveClasses[cls].label}</span>
            {[game.color, opponent].map(side => <button key={side} disabled={!counts[cls]?.[side]} onClick={() => jumpTo(cls, side)}
              title={'Jump to ' + moveClasses[cls].label.toLowerCase() + ' moves'}>
              <ClassIcon cls={cls} size={17} /> {counts[cls]?.[side] || 0}</button>)}
          </div>)}
        </section>}
        {report && <section className="panel section-panel review-panel">
          <div className="section-head"><h2>Turning points</h2><Flag size={19} /></div>
          {report.moments.length ? <div className="moment-list">{report.moments.map(moment => <button
            key={moment.ply} className={focus === moment ? 'moment active' : 'moment'}
            onClick={() => { setCursor(moment.ply); setLine(null) }}>
            <span><strong>{moment.theme}</strong><small>Move {moment.moveNumber} · {moment.played}</small></span><ChevronRight size={16} />
          </button>)}</div> : <p>No major turning points surfaced in your moves.</p>}
          {focus && <div className="moment-detail">
            <p>{focus.explanation} {focus.takeaway}</p>
            {focus.clockLeft !== null && focus.clockLeft !== undefined && <div className="topic-label">
              <Clock3 size={15} /> {clockLabel(focus.clockLeft)} on your clock after {focus.played}
            </div>}
            {[
              ['Game move', focus.actualPv, focus.consequence],
              ['Stronger line', focus.bestPv, focus.alternative]
            ].map(([title, pv, san]) => <button className={'line-button' + (line?.title === title ? ' active' : '')} key={title}
              onClick={() => setLine({ title, fen: focus.fen, moves: pv, cursor: 1 })}>
              <span><small>{title}</small><strong>{san.join(' ')}</strong></span><Play size={15} />
            </button>)}
            <div className="actions"><button className="button secondary" onClick={() => onPractice(focus.ply)}><Target size={16} /> Practice position</button>
              {line && !detailed && <button className="button ghost" onClick={() => setLine(null)}>Return to game</button>}</div>
          </div>}
          {!focus && suggested && <button className="button secondary" onClick={() => { setLine(null); setCursor(suggested.ply) }}>Jump to the biggest mistake <ArrowRight size={16} /></button>}
        </section>}
        <section className="panel section-panel moves-panel">
          <div className="section-head"><h2>Moves</h2><Swords size={18} /></div>
          <div className="move-grid" ref={moveList}>{moves.map((move, index) => {
            const info = detailed ? report.moves[index] : null
            return <button key={index}
              className={'move' + (cursor === index + 1 && !line ? ' active' : '') + (info ? ' cls-' + info.cls : '')}
              onClick={() => { setLine(null); setCursor(index + 1) }}>
              <span>{move.before.split(' ')[5]}{move.color === 'w' ? '.' : '…'}</span> {move.san}
              {info && ['brilliant', 'best', 'inaccuracy', 'mistake', 'miss', 'blunder', 'book'].includes(info.cls) && <ClassIcon cls={info.cls} size={15} />}
            </button>
          })}</div>
        </section>
      </div>
    </div>
  </>
}

function gameDate(game) {
  return game.endTime ? new Date(game.endTime * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''
}

export function PracticeMenu({ games, reports, drills, attempts, due, coach, job, progress, onAll, onMode, onOpen, onAnalyze, onImport, onSample }) {
  const now = Date.now()
  const mode = coach.mainTimeControl
  const focus = coach.weaknessByMode[mode].find(item => item.source === 'games')
  const reviewed = drills.filter(drill => drill.game.timeClass === mode)
  const ready = reviewed.filter(drill => (attempts[drill.id]?.dueAt || 0) <= now).length
  return <>
    <PageTitle title="Practice" subtitle="Pick one of your games and replay the positions where you went wrong." />
    {reviewed.length > 0 && <section className="panel practice-all">
      <span className="stat-icon"><Target size={21} /></span><div><strong>{capitalize(mode)} review</strong>
        <p>{ready} due{focus ? ` · Focus on ${focus.theme.toLowerCase()}` : ''}</p></div>
      <button className="button primary" onClick={() => onMode(mode)}>Review {mode} <ArrowRight size={16} /></button>
    </section>}
    {drills.length > 0 && <section className="panel practice-all">
      <span className="stat-icon"><Layers size={21} /></span>
      <div><strong>Mixed review</strong><p>{due} due across all games · {drills.length} saved positions</p></div>
      <button className="button primary" onClick={onAll}>Start mixed review <ArrowRight size={16} /></button>
    </section>}
    {games.length ? <section className="panel section-panel practice-games">
      <div className="section-head"><h2>Your games</h2><small className="muted">{games.length} {games.length === 1 ? 'game' : 'games'}</small></div>
      {games.map(game => {
        const report = reports[game.id]
        const positions = drills.filter(drill => drill.game.id === game.id)
        const ready = positions.filter(drill => (attempts[drill.id]?.dueAt || 0) <= now).length
        const running = job?.id === game.id
        return <button key={game.id} className="game-row practice-row" onClick={() => report ? onOpen(game.id) : onAnalyze(game)} disabled={!report && !!job && !running}>
          <span className={'game-piece ' + game.color}>{game.color === 'w' ? '♘' : '♞'}</span>
          <span className="game-detail"><strong>{game.timeClass === 'sample' ? game.opponent : 'vs. ' + game.opponent}</strong>
            <small>{game.opening?.name || 'Unclassified opening'} · {capitalize(game.timeClass)}{gameDate(game) && ' · ' + gameDate(game)}</small></span>
          <span className={'outcome ' + game.outcome.toLowerCase()}>{game.outcome}</span>
          <span className="practice-status">
            {running ? <><Loader2 size={14} className="spin" /> {progress ? Math.round(progress.done / Math.max(1, progress.total) * 100) + '%' : 'Starting'}</>
              : !report ? <span className="chip">Analyze</span>
              : positions.length ? <span className={'chip ' + (ready ? 'due' : 'done')}>{positions.length} {positions.length === 1 ? 'position' : 'positions'}{ready ? ' · ' + ready + ' due' : ''}</span>
              : <span className="chip clean"><Check size={13} /> No mistakes</span>}
          </span>
          <ChevronRight className="row-arrow" size={16} />
        </button>
      })}
    </section> : <section className="panel empty"><span className="stat-icon"><Target size={23} /></span><h2>No games to practice yet</h2>
      <p>Import your Chess.com games, then choose one here to practice its mistakes.</p>
      <div className="actions"><button className="button primary" onClick={onImport}>Import games <ArrowRight size={16} /></button>
        <button className="button ghost" onClick={onSample}><Play size={15} /> Try a sample</button></div></section>}
  </>
}

export function PracticeWaiting({ game, report, progress, analyzing, busy, onAnalyze, onBack, onGame }) {
  return <>
    <button className="button ghost back" onClick={onBack}><ArrowLeft size={16} /> All games</button>
    <PageTitle title="Practice" subtitle={game ? (game.timeClass === 'sample' ? game.opponent : 'vs. ' + game.opponent) : 'Mixed review'} />
    <section className="panel empty">
      <span className="stat-icon">{analyzing ? <Loader2 size={23} className="spin" /> : report ? <Check size={23} /> : <Crosshair size={23} />}</span>
      {analyzing ? <><h2>Analyzing this game…</h2>
        <p>{progress ? progress.stage + ' · ' + progress.done + '/' + progress.total : 'Starting Stockfish'}</p>
        <div className="progress-track"><div style={{ width: (progress ? progress.done / Math.max(1, progress.total) * 100 : 3) + '%' }} /></div></>
        : report ? <><h2>Nothing to practice here</h2><p>Stockfish found no mistakes of yours worth drilling in this game.</p>
          <div className="actions"><button className="button primary" onClick={onGame}>Review the game <ArrowRight size={16} /></button></div></>
        : game ? <><h2>This game isn’t analyzed yet</h2><p>Analyze it to turn your mistakes into practice positions.</p>
          <div className="actions"><button className="button primary" onClick={onAnalyze} disabled={busy}><Crosshair size={16} /> Analyze game</button></div></>
        : <><h2>No positions are saved yet</h2><p>Analyze a game to fill your mixed review.</p></>}
    </section>
  </>
}

export function Practice({ drill, game, mode, queue, attempts, onSelect, onRecord, onNext, onGame, onBack }) {
  const settings = usePreferences()
  const [hint, setHint] = useState(false)
  const [status, setStatus] = useState('')
  const [finished, setFinished] = useState(false)
  const [checking, setChecking] = useState(false)
  const [fen, setFen] = useState(drill.fen)
  const [last, setLast] = useState([])
  const [mark, setMark] = useState(null)
  const notedFailure = useRef(false)
  const alive = useRef(true)
  useEffect(() => () => { alive.current = false }, [])

  function succeed(move, text) {
    playSound('correct', settings.interface)
    setStatus(text)
    setFinished(true)
    setLast([move.from, move.to])
    setFen(move.after)
    setMark({ square: move.to, cls: 'best' })
    if (!notedFailure.current) onRecord(true)
  }

  function fail(move) {
    playSound('wrong', settings.interface)
    setStatus(move.san + ' is not it. Look again — the search favored a different continuation.')
    setMark({ square: move.to, cls: 'mistake' })
    if (!notedFailure.current) onRecord(false)
    notedFailure.current = true
    setTimeout(() => {
      if (!alive.current) return
      setFen(drill.fen)
      setLast([])
      setMark(null)
    }, 650)
  }

  async function attempt(move) {
    if (drill.accepted.includes(move.lan)) {
      succeed(move, 'Good find. ' + move.san + ' is one of Stockfish’s strongest choices.')
      return
    }
    // Show the move while Stockfish checks whether it is just as good.
    setFen(move.after)
    setLast([move.from, move.to])
    setChecking(true)
    setStatus('Checking ' + move.san + ' with Stockfish…')
    try {
      const verdict = await window.study.checkMove(drill.fen, move.lan, drill.game.pgn)
      if (!alive.current) return
      if (verdict.good) succeed(move, 'Good find. ' + move.san + ' works as well as Stockfish’s top choice.')
      else fail(move)
    } catch {
      if (alive.current) fail(move)
    } finally {
      if (alive.current) setChecking(false)
    }
  }

  function reveal() {
    const chess = new Chess(drill.fen)
    const move = chess.move(toMove(drill.bestPv[0]))
    setLast([move.from, move.to])
    setFen(chess.fen())
    setMark({ square: move.to, cls: 'best' })
    setStatus('Stockfish recommends ' + move.san + '.')
    setFinished(true)
    if (!notedFailure.current) onRecord(false)
    notedFailure.current = true
  }

  const ready = queue.filter(item => (attempts[item.id]?.dueAt || 0) <= Date.now()).length
  const index = queue.findIndex(item => item.id === drill.id)
  const scopeName = game ? (game.timeClass === 'sample' ? game.opponent : 'vs. ' + game.opponent) : mode ? capitalize(mode) + ' review' : 'Mixed review'
  return <>
    <button className="button ghost back" onClick={onBack}><ArrowLeft size={16} /> All games</button>
    <PageTitle title="Practice" subtitle={scopeName + ' · ' + ready + ' due · ' + queue.length + ' saved ' + (queue.length === 1 ? 'position' : 'positions')} />
    <div className="study-grid">
      <Board fen={fen} orientation={drill.game.color} last={last} onMove={finished || checking ? undefined : attempt}
        label="Practice chessboard" badge={mark} />
      <div className="study-side">
        <section className="panel section-panel lesson-panel">
          <div className="topic-label"><Target size={16} /> {drill.theme} · Position {index + 1} of {queue.length}</div>
          <h2>{colorName(drill.game.color)} to move</h2>
          <p>In this game you played <strong>{drill.played}</strong> on move {drill.moveNumber}. Find a stronger move. Drag a piece or click it, then click its new square.</p>
          {status && <p className={finished ? 'feedback success' : checking ? 'feedback checking' : 'feedback'} role="status">
            {checking && <Loader2 size={15} className="spin" />} {status}</p>}
          {hint && !finished && <p className="hint"><Lightbulb size={17} />{topics[drill.theme]}</p>}
          {finished ? <>
            <p>{drill.explanation} {drill.takeaway}</p>
            <div className="line-static"><small>Stronger line</small><strong>{drill.alternative.join(' ')}</strong></div>
            <div className="actions">{queue.length > 1 && <button className="button primary" onClick={onNext}>Next position <ArrowRight size={16} /></button>}
              <button className="button secondary" onClick={onGame}>Review the game</button></div>
          </> : <div className="actions">{settings.training.hints && <button className="button secondary" onClick={() => setHint(!hint)} disabled={checking}><Lightbulb size={16} /> {hint ? 'Hide hint' : 'Hint'}</button>}
            <button className="button ghost" onClick={reveal} disabled={checking}>Show solution</button></div>}
        </section>
        <section className="panel section-panel queue-panel">
          <div className="section-head"><h2>{game ? 'Positions in this game' : 'Review queue'}</h2><Clock3 size={18} /></div>
          {queue.slice(0, 30).map(item => <button key={item.id} className={item.id === drill.id ? 'moment active' : 'moment'} onClick={() => onSelect(item.id)}>
            <span><strong>{item.theme}</strong><small>{game ? '' : item.game.opponent + ' · '}Move {item.moveNumber} · you played {item.played}</small></span>
            <span className="queue-time">{(attempts[item.id]?.dueAt || 0) <= Date.now() ? 'Due' : 'Later'}</span>
          </button>)}
        </section>
      </div>
    </div>
  </>
}

const foundationLevels = ['starter', 'beginner']
const experiencedLevels = ['club', 'advanced', 'expert']
const allOpenings = [...lessons, firstBlackOpening]

export function Openings({ coach, complete, initialLesson, onComplete, onPuzzles, onLearningPuzzles }) {
  const [active, setActive] = useState(() => [...allOpenings, ...starterLessons].find(lesson => lesson.id === initialLesson))
  const [learning, setLearning] = useState(() => initialLesson === 'learn' || initialLesson?.startsWith('learn-'))
  const foundation = foundationLevels.includes(coach.level)
  const experienced = experiencedLevels.includes(coach.level)
  const next = starterLessons.find(lesson => !complete[lesson.id])
  const firstLines = [lessons[0], firstBlackOpening]
  const recommendations = experienced ? [...coach.openings.w.slice(0, 3), ...coach.openings.b.slice(0, 3)].map(opening => opening.lessonId) : []
  if (active) return <GuidedLesson key={active.id} lesson={active} backLabel={active.exercises ? 'Learn chess' : 'All openings'}
    onBack={() => setActive(null)} onComplete={() => onComplete(active.id)} onPractice={() => onLearningPuzzles(lessonPuzzles(active))} />

  if (learning) return <>
    <button className="button ghost back" onClick={() => setLearning(false)}><ArrowLeft size={16} /> All openings</button>
    <PageTitle title="Learn chess" subtitle="Learn the rules on the board, then apply them in three puzzles." />
    <LessonCards items={starterLessons} complete={complete} onSelect={setActive} recommended={next ? [next.id] : []} />
  </>

  const list = foundation ? lessons.filter(lesson => lesson.id !== lessons[0].id) : allOpenings
  const rank = lesson => Number(recommendations.includes(lesson.id))
  const cards = white => list.filter(lesson => lesson.white === white).sort((a, b) => rank(b) - rank(a))

  return <>
    <PageTitle title="Openings" subtitle="Learn the ideas behind common lines, then play them from memory." />
    {foundation && <>
      <section className="panel train-banner">
        <span className="stat-icon"><BookOpen size={20} /></span>
        <div><strong>Learn chess</strong><p>{next ? 'Next lesson · ' + next.name : 'Review the rules and opening principles.'}</p></div>
        <button className="button primary" onClick={() => setLearning(true)}>Learn chess <ArrowRight size={16} /></button>
      </section>
      <h2 className="section-title">First opening lines</h2>
      <LessonCards items={firstLines} complete={complete} onSelect={setActive} recommended={firstLines.map(lesson => lesson.id)} />
    </>}
    {experienced && ['w', 'b'].some(color => coach.openings[color].length) && <section className="panel section-panel repertoire">
      <div className="section-head"><h2>Your repertoire</h2><TrendingUp size={19} /></div>
      <div className="stats-columns">{['w', 'b'].filter(color => coach.openings[color].length).map(color => <div key={color}>
        <h3>{colorName(color)}</h3>
        {coach.openings[color].slice(0, 3).map(opening => <div className="repertoire-row" key={opening.name}>
          <strong>{opening.name}</strong><small className="muted">{opening.played} played · {opening.Win} W / {opening.Draw} D / {opening.Loss} L</small>
          <div className="actions">{opening.lessonId && <button className="button ghost" onClick={() => setActive(allOpenings.find(lesson => lesson.id === opening.lessonId))}>Study line</button>}
            <button className="button ghost" onClick={onPuzzles}>Opening puzzles</button></div>
        </div>)}
      </div>)}</div>
    </section>}
    <section className="panel train-banner">
      <span className="stat-icon"><Zap size={20} /></span>
      <div><strong>Opening puzzles</strong><p>Punish early mistakes and traps from real games.</p></div>
      <button className="button secondary" onClick={onPuzzles}>Solve opening puzzles <ArrowRight size={16} /></button>
    </section>
    <h2 className="section-title">Play as White</h2>
    <LessonCards items={cards(true)} complete={complete} onSelect={setActive} recommended={recommendations} />
    <h2 className="section-title">Play as Black</h2>
    <LessonCards items={cards(false)} complete={complete} onSelect={setActive} recommended={recommendations} />
  </>
}

export function Endgames({ coach, complete, initialLesson, onComplete, onPuzzles }) {
  const [active, setActive] = useState(() => endgames.find(lesson => lesson.id === initialLesson))
  const experienced = experiencedLevels.includes(coach.level)
  const groups = experienced ? ['Rook endgames', 'Pawn endgames', 'Basic checkmate'] : ['Basic checkmate', 'Pawn endgames', 'Rook endgames']
  const recommended = experienced ? ['lucena', 'philidor'] : ['rook-mate', 'queen-mate', 'ladder-mate', 'square-rule']
  const weakness = coach.weaknesses.find(item => item.theme === 'Endgame decisions' && item.mode === coach.mainTimeControl)
    || coach.weaknesses.find(item => item.theme === 'Endgame decisions')
  if (active) return <GuidedLesson key={active.id} lesson={active} backLabel="All endgames" onBack={() => setActive(null)} onComplete={() => onComplete(active.id)} />
  return <>
    <PageTitle title="Endgames" subtitle="Learn the key techniques, then test them on real endgame puzzles." />
    {weakness && <section className="panel train-banner"><span className="stat-icon"><Target size={20} /></span>
      <div><strong>Endgame focus</strong><p>Endgame mistakes in {weakness.count} of your last {weakness.total} analyzed {weakness.mode} {weakness.total === 1 ? 'game' : 'games'}.</p></div>
      <button className="button secondary" onClick={() => onPuzzles(experienced ? 'rookEndgame' : 'endgame')}>Practice endgames <ArrowRight size={16} /></button>
    </section>}
    {groups.map(category => <section key={category}>
      <h2 className="section-title">{category}</h2>
      <LessonCards items={endgames.filter(lesson => lesson.category === category)
        .sort((a, b) => Number(recommended.includes(b.id)) - Number(recommended.includes(a.id)))}
        complete={complete} onSelect={setActive} recommended={recommended} />
    </section>)}
    <h2 className="section-title">Endgame puzzles</h2>
    <div className="theme-grid">{[['endgame', 'All endgames', 'Every endgame type, matched to your rating.'],
      ['pawnEndgame', 'Pawn endgames', 'Opposition, races, and breakthroughs.'], ['rookEndgame', 'Rook endgames', 'Active rooks and cutting off the king.'],
      ['bishopEndgame', 'Bishop endgames', 'Color complexes and passed pawns.'], ['knightEndgame', 'Knight endgames', 'Forks and outposts.'],
      ['queenEndgame', 'Queen endgames', 'Checks and mating nets.']].map(([value, label, text]) =>
      <button key={value} className="theme-tile" onClick={() => onPuzzles(value)}><strong>{label}</strong><small>{text}</small></button>)}</div>
  </>
}

function yourMoves(lesson) {
  if (lesson.exercises) return lesson.exercises.length
  const side = lesson.white ? 'w' : 'b'
  const startsWithYou = new Chess(lesson.fen).turn() === side
  return lesson.moves.filter((_, index) => (index % 2 === 0) === startsWithYou).length
}

const categoryGlyph = { 'Basic checkmate': '♚', 'Pawn endgames': '♙', 'Rook endgames': '♜' }

function LessonCards({ items, complete, onSelect, recommended = [] }) {
  return <div className="lesson-grid">{items.map(lesson => <button key={lesson.id} className={'panel lesson-card' + (complete[lesson.id] ? ' complete' : '')} onClick={() => onSelect(lesson)}>
      <div className="lesson-top">
        <div className={'lesson-emblem ' + lesson.accent}>{lesson.fen ? categoryGlyph[lesson.category] || '♔' : lesson.white ? '♘' : '♞'}</div>
        <div><div className="lesson-meta">{lesson.eco ? lesson.eco + ' · ' : ''}{yourMoves(lesson)} {lesson.exercises ? 'steps' : `${yourMoves(lesson) === 1 ? 'move' : 'moves'} · as ${lesson.white ? 'White' : 'Black'}`}</div>
          <h2>{lesson.name}</h2></div>
      </div>
      <p>{lesson.description}</p>
      {recommended.includes(lesson.id) && <small className="topic-label">Recommended for you</small>}
      <div className="lesson-link">{complete[lesson.id] ? <><Check size={16} /> Completed · review</> : <>Start lesson <ArrowRight size={16} /></>}</div>
    </button>)}</div>
}

function GuidedLesson(props) {
  return props.lesson.exercises ? <StarterExercises {...props} /> : <GuidedLine {...props} />
}

function StarterExercises({ lesson, backLabel, onBack, onPractice }) {
  const settings = usePreferences()
  const [index, setIndex] = useState(0)
  const [move, setMove] = useState(null)
  const [error, setError] = useState('')
  const [reveal, setReveal] = useState(false)
  const timer = useRef(null)
  const done = index >= lesson.exercises.length
  const step = lesson.exercises[Math.min(index, lesson.exercises.length - 1)]
  const origin = step.move.slice(0, 2)
  const target = step.move.slice(2, 4)

  useEffect(() => () => clearTimeout(timer.current), [])

  function play(played) {
    if (played.lan !== step.move) {
      playSound('wrong', settings.interface)
      setError(new Chess(played.after).isStalemate() ? 'That leaves no legal move and no check. It’s stalemate.' : 'That move is legal. Try the one described in the exercise.')
      return
    }
    playSound('correct', settings.interface)
    setError('')
    setReveal(false)
    setMove(played)
    timer.current = setTimeout(() => {
      setIndex(index + 1)
      if (index + 1 < lesson.exercises.length) setMove(null)
    }, settings.interface.reduceMotion ? 0 : 450)
  }

  return <>
    <button className="button ghost back" onClick={onBack}><ArrowLeft size={16} /> {backLabel}</button>
    <PageTitle title={lesson.name} subtitle={lesson.description} />
    <div className="study-grid">
      <Board fen={move?.after || step.fen} last={move ? [move.from, move.to] : []} orientation={step.fen.split(' ')[1]}
        onMove={done || move ? undefined : play} label="Learn chess board" targets={!done && !move && step.target ? [target] : []}
        highlights={reveal ? [origin] : []} arrows={reveal ? [{ from: origin, to: target, color: 'var(--board-hint)' }] : []} />
      <section className="panel section-panel lesson-panel">
        <div className="topic-label"><BookOpen size={16} /> Exercise {Math.min(index + 1, lesson.exercises.length)} of {lesson.exercises.length}</div>
        <h2>{done ? 'Ready to practice' : move ? 'Correct' : colorName(step.fen.split(' ')[1]) + ' to move'}</h2>
        <p>{done ? 'Finish the lesson with three related puzzles.' : step.note}</p>
        {error && <p className="feedback" role="status">{error}</p>}
        {reveal && <p className="hint"><Lightbulb size={16} /> Move {origin} to {target}.</p>}
        <div className="actions">
          {done ? <button className="button primary" onClick={onPractice}>Start three puzzles <ArrowRight size={16} /></button>
            : settings.training.hints && !move && <button className="button secondary" onClick={() => setReveal(!reveal)}><Lightbulb size={16} />{reveal ? 'Hide hint' : 'Hint'}</button>}
        </div>
      </section>
    </div>
  </>
}

function GuidedLine({ lesson, backLabel, onBack, onComplete }) {
  const settings = usePreferences()
  const side = lesson.white ? 'w' : 'b'
  const first = new Chess(lesson.fen).turn() === side ? 0 : 1
  const frames = useMemo(() => {
    const chess = new Chess(lesson.fen)
    return [{ fen: chess.fen() }, ...lesson.moves.map(san => {
      const move = chess.move(san)
      return { fen: chess.fen(), move }
    })]
  }, [lesson])
  const [ply, setPly] = useState(first)
  const [flash, setFlash] = useState('')
  const [replying, setReplying] = useState(false)
  const [reveal, setReveal] = useState(false)
  const done = ply >= lesson.moves.length
  const last = frames[ply].move

  function play(move) {
    if (move.lan !== frames[ply + 1].move.lan) {
      if (lesson.fen && new Chess(move.after).isStalemate()) {
        setFlash('That is stalemate. Black’s king has no legal move and is out of check.')
      } else {
        setFlash('Try the move that follows this lesson’s plan.')
      }
      return
    }
    const next = Math.min(ply + 2, lesson.moves.length)
    setFlash('Correct. You played ' + move.san + (next > ply + 1 ? ' and your opponent replied ' + lesson.moves[ply + 1] + '.' : '.'))
    setReveal(false)
    setPly(ply + 1)
    if (next === ply + 1) {
      onComplete()
      return
    }
    // Let your move land before the opponent replies.
    setReplying(true)
    setTimeout(() => {
      setPly(next)
      setReplying(false)
      if (next === lesson.moves.length) onComplete()
    }, 450)
  }

  return <>
    <button className="button ghost back" onClick={onBack}><ArrowLeft size={16} /> {backLabel}</button>
    <PageTitle title={lesson.name} subtitle={lesson.description} />
    <div className="study-grid">
      <Board fen={frames[ply].fen} orientation={side} last={last ? [last.from, last.to] : []}
        onMove={done || replying ? undefined : play} label={lesson.fen ? 'Endgame lesson chessboard' : 'Opening lesson chessboard'} />
      <div className="study-side">
        <section className="panel section-panel lesson-panel">
          <div className="topic-label"><BookOpen size={16} /> {lesson.eco
            ? lesson.eco + ' · ' + Math.min(Math.floor(ply / 2) + 1, Math.ceil(lesson.moves.length / 2)) + ' / ' + Math.ceil(lesson.moves.length / 2)
            : lesson.category}</div>
          <h2>{done ? 'Lesson complete' : colorName(side) + ' to move'}</h2>
          {flash && <p className="feedback" role="status">{flash}</p>}
          <p>{done ? lesson.summary || 'Try the line again from the start, or pick another opening.' : lesson.notes[ply]}</p>
          {reveal && !done && <p className="hint"><Lightbulb size={17} /> Play {lesson.moves[ply]}.</p>}
          <div className="actions">
            {!done && settings.training.hints && <button className="button secondary" onClick={() => setReveal(!reveal)}><CircleHelp size={16} />{reveal ? 'Hide move' : 'Show move'}</button>}
            <button className="button ghost" onClick={() => { setPly(first); setFlash(''); setReveal(false) }}><RotateCcw size={16} /> Restart</button>
          </div>
        </section>
        <section className="panel section-panel line-static"><small>Moves played</small>
          <strong>{lesson.moves.slice(0, ply).join(' ') || 'Starting position'}</strong></section>
      </div>
    </div>
  </>
}
