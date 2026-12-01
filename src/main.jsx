import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDownToLine, ArrowRight, BookOpen, ChevronRight, Crown, History, House, Puzzle, Target, X } from 'lucide-react'
import { orderedDrills, sample, schedule } from './study-data.mjs'
import { Overview, Games, ImportDialog, Empty, PageTitle } from './Overview.jsx'
import { Review, Practice, PracticeMenu, PracticeWaiting, Openings, Endgames } from './Study.jsx'
import { AccountCard, AccountDialog } from './Account.jsx'
import { PuzzleHome, PuzzleSession, filterName } from './Puzzles.jsx'
import { UpdatesButton } from './Updates.jsx'
import { recordPuzzle } from './puzzle-data.mjs'
import './style.css'

const storageKey = 'chess-study-v1'
const navigation = [
  { id: 'home', label: 'Overview', icon: House },
  { id: 'games', label: 'Your games', icon: History },
  { id: 'practice', label: 'Practice', icon: Target },
  { id: 'puzzles', label: 'Puzzles', icon: Puzzle },
  { id: 'openings', label: 'Openings', icon: BookOpen },
  { id: 'endgames', label: 'Endgames', icon: Crown }
]
const initial = { username: '', games: [], reports: {}, attempts: {}, completed: {}, profiles: {} }

function readStudy() {
  // The save file is the source of truth; older versions kept everything in localStorage.
  for (const read of [() => window.study.loadStudy(), () => localStorage.getItem(storageKey)]) {
    try {
      const text = read()
      if (text) return { ...initial, ...JSON.parse(text) }
    } catch {}
  }
  return initial
}

const shell = new URLSearchParams(location.search)
const platform = shell.get('platform') || 'web'
document.documentElement.classList.add('platform-' + platform)
if (shell.get('mica') === '1') document.documentElement.classList.add('mica')
document.documentElement.style.setProperty('--titlebar-height', (Number(shell.get('titlebar')) || 38) + 'px')

function TitleBar({ section, detail }) {
  return <header className="titlebar">
    <img className="titlebar-icon" src="./icon.png" alt="" />
    <span className="titlebar-title">Mkhedari</span>
    <span className="titlebar-section">{section}{detail && <> · {detail}</>}</span>
  </header>
}

function cleanError(error) {
  return error.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '')
}

function App() {
  const [study, setStudy] = useState(readStudy)
  const [tab, setTab] = useState('home')
  const [gameId, setGameId] = useState(null)
  const [drillId, setDrillId] = useState(null)
  const [practiceScope, setPracticeScope] = useState(null)
  const [puzzleFilter, setPuzzleFilter] = useState(null)
  const [showImport, setShowImport] = useState(false)
  const [showAccount, setShowAccount] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [message, setMessage] = useState('')
  const [job, setJob] = useState(null)
  const [progress, setProgress] = useState(null)
  const [storageError, setStorageError] = useState(false)
  const stopping = useRef(false)
  const running = useRef(false)

  const latest = useRef(null)
  const workspace = useRef(null)
  useEffect(() => { workspace.current?.scrollTo({ top: 0 }) }, [tab, gameId, practiceScope, puzzleFilter, drillId])
  useEffect(() => {
    const text = JSON.stringify(study)
    latest.current = text
    try { localStorage.setItem(storageKey, text) } catch {}
    const timer = setTimeout(() => {
      window.study.saveStudy(text).then(() => setStorageError(false), () => setStorageError(true))
      if (latest.current === text) latest.current = null
    }, 300)
    return () => clearTimeout(timer)
  }, [study])
  useEffect(() => {
    const flush = () => { if (latest.current) window.study.saveStudyNow(latest.current) }
    window.addEventListener('beforeunload', flush)
    return () => window.removeEventListener('beforeunload', flush)
  }, [])
  useEffect(() => window.study.onProgress(setProgress), [])

  const sectionLabel = navigation.find(item => item.id === tab).label
  useEffect(() => {
    document.title = 'Mkhedari – ' + sectionLabel
  }, [sectionLabel])

  useEffect(() => {
    function onKey(event) {
      if (!event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return
      const index = Number(event.key) - 1
      if (index >= 0 && index < navigation.length) {
        event.preventDefault()
        navigate(navigation[index].id)
      } else if (event.key.toLowerCase() === 'i' && !job) {
        event.preventDefault()
        setShowImport(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const currentGame = study.games.find(game => game.id === gameId)
  const activeGames = study.games.some(game => game.timeClass !== 'sample')
    ? study.games.filter(game => game.timeClass !== 'sample') : study.games
  const drills = orderedDrills(activeGames, study.reports, study.attempts)
  const allDrills = orderedDrills(study.games, study.reports, study.attempts)
  const queue = practiceScope === 'all' ? drills : allDrills.filter(drill => drill.game.id === practiceScope)
  const activeDrill = queue.find(drill => drill.id === drillId) || queue[0]
  const practiceGame = practiceScope && practiceScope !== 'all' ? study.games.find(game => game.id === practiceScope) : null
  const due = drills.filter(drill => (study.attempts[drill.id]?.dueAt || 0) <= Date.now()).length

  function navigate(id) {
    setTab(id)
    setGameId(null)
    setDrillId(null)
    setPracticeScope(null)
    setPuzzleFilter(null)
  }

  function openPuzzles(filter) {
    navigate('puzzles')
    setPuzzleFilter(filter)
  }

  function recordPuzzleResult(puzzle, won) {
    const next = recordPuzzle(study.puzzles, puzzle, won)
    setStudy(previous => ({ ...previous, puzzles: recordPuzzle(previous.puzzles, puzzle, won) }))
    return next
  }

  function openGame(game) {
    setTab('games')
    setGameId(game.id)
  }

  function openDrill(id) {
    navigate('practice')
    setPracticeScope(id.slice(0, id.lastIndexOf('#')))
    setDrillId(id)
  }

  function practiceGameById(id) {
    setPracticeScope(id)
    setDrillId(null)
  }

  async function loadProfile(username) {
    try {
      const account = await window.study.profile(username)
      setStudy(previous => previous.username === username ? { ...previous, account } : previous)
    } catch {}
  }

  useEffect(() => {
    if (study.username && study.account?.username?.toLowerCase() !== study.username) void loadProfile(study.username)
  }, [study.username])

  // Pick up new games for the tracked account when the app opens.
  useEffect(() => {
    if (!study.username || Date.now() - (study.syncedAt || 0) < 3 * 3600000) return
    const timer = setTimeout(() => { importByName(study.username, true).catch(() => {}) }, 1500)
    return () => clearTimeout(timer)
  }, [])

  async function syncAccount(name) {
    setSyncing(true)
    setMessage('')
    try {
      await importByName(name)
      setShowAccount(false)
    }
    catch (error) { setMessage(cleanError(error)) }
    finally { setSyncing(false) }
  }

  async function importByName(name, quiet = false) {
    const { username, games } = await window.study.importGames(name)
    setStudy(previous => {
      const profiles = { ...previous.profiles }
      if (previous.username && previous.username !== username) {
        profiles['@' + previous.username] = {
          games: previous.games.filter(game => game.timeClass !== 'sample'),
          reports: previous.reports, attempts: previous.attempts, account: previous.account, syncedAt: previous.syncedAt
        }
      }
      const account = previous.username === username ? previous : profiles['@' + username] || initial
      const examples = previous.games.filter(game => game.timeClass === 'sample')
      const merged = new Map([...account.games, ...examples, ...games].map(game => [game.id, game]))
      const allGames = [...merged.values()].sort((first, second) => (second.endTime || 0) - (first.endTime || 0))
      const ids = new Set(allGames.map(game => game.id))
      const sampleReports = Object.entries(previous.reports).filter(([id]) => id === sample.id)
      const sampleAttempts = Object.entries(previous.attempts).filter(([id]) => id.startsWith(sample.id + '#'))
      const reports = { ...account.reports, ...Object.fromEntries(sampleReports) }
      const attempts = { ...account.attempts, ...Object.fromEntries(sampleAttempts) }
      delete profiles['@' + username]
      return {
        ...previous, username, profiles, games: allGames, syncedAt: Date.now(),
        account: previous.username === username ? previous.account : account.account || null,
        reports: Object.fromEntries(Object.entries(reports).filter(([id]) => ids.has(id))),
        attempts: Object.fromEntries(Object.entries(attempts).filter(([id]) => ids.has(id.slice(0, id.lastIndexOf('#')))))
      }
    })
    void loadProfile(username)
    if (quiet) return
    setShowImport(false)
    navigate('games')
    setMessage(games.length ? 'Synced ' + games.length + ' games for ' + username + '.' : 'No recent standard games found for ' + username + '.')
  }

  async function runAnalysis(games, batch = false) {
    if (!games.length || running.current) return
    running.current = true
    stopping.current = false
    setMessage('')
    let completed = 0
    const errors = []
    try {
      for (const [index, game] of games.entries()) {
        if (stopping.current) break
        setJob({ id: game.id, index, total: games.length, batch })
        setProgress(null)
        try {
          const report = await window.study.analyze(game.pgn, game.color)
          completed += 1
          setStudy(previous => previous.games.some(item => item.id === game.id) ? {
            ...previous, reports: { ...previous.reports, [game.id]: report }
          } : previous)
        } catch (error) {
          errors.push(cleanError(error))
        }
      }
      if (errors.length) {
        setMessage(batch ? completed + ' analyzed, ' + errors.length + ' failed. ' + errors[0] : errors[0])
      } else if (batch) {
        setMessage(completed + (completed === 1 ? ' game analyzed.' : ' games analyzed.') + (stopping.current ? ' Batch stopped.' : ''))
      }
    } finally {
      setProgress(null)
      setJob(null)
      running.current = false
    }
  }

  function trySample() {
    setStudy(previous => previous.games.some(game => game.id === sample.id) ? previous
      : { ...previous, games: [...previous.games, sample] })
    openGame(sample)
    if (!study.reports[sample.id]) void runAnalysis([sample])
  }

  function record(drill, solved) {
    setDrillId(drill.id)
    setStudy(previous => ({ ...previous, attempts: {
      ...previous.attempts, [drill.id]: schedule(previous.attempts[drill.id], solved)
    } }))
  }

  function nextDrill() {
    const next = queue.find(drill => drill.id !== activeDrill.id && (study.attempts[drill.id]?.dueAt || 0) <= Date.now())
      || queue.find(drill => drill.id !== activeDrill.id)
    if (next) setDrillId(next.id)
  }

  function completeLesson(id) {
    setStudy(previous => ({ ...previous, completed: { ...previous.completed, [id]: Date.now() } }))
  }

  function saveBeforeRestart() {
    const saved = window.study.saveStudyNow(JSON.stringify(study))
    setStorageError(!saved)
    return saved
  }

  return <div className="app-shell">
    <TitleBar section={sectionLabel} detail={currentGame?.opponent || (tab === 'puzzles' && puzzleFilter ? filterName(puzzleFilter) : null)} />
    <div className="layout">
    <aside className="sidebar">
      <div className="brand"><img className="brand-logo" src="./icon.png" alt="" />
        <span>Mkhedari<small lang="ka">მხედრის კვალი: ისწავლე შენი თამაშებიდან</small></span>
      </div>
      <nav aria-label="Main navigation">{navigation.map(({ id, label, icon: Icon }, index) =>
        <button key={id} className={tab === id ? 'nav active' : 'nav'} onClick={() => navigate(id)}
          title={label + ' (Ctrl+' + (index + 1) + ')'}
          aria-label={label} aria-current={tab === id ? 'page' : undefined}><Icon size={18} /><span>{label}</span>
          {id === 'practice' && due > 0 && <span className="nav-count">{due}</span>}
        </button>
      )}</nav>
      <AccountCard username={study.username} account={study.account} onOpen={() => setShowAccount(true)}
        gameCount={study.games.filter(game => game.timeClass !== 'sample').length} />
      {window.study?.updates && <UpdatesButton updates={window.study.updates} busy={syncing || !!job} saveBeforeRestart={saveBeforeRestart} />}
    </aside>
    <main className="workspace" ref={workspace}>
      <div className="topbar">
        <div className="crumb">{navigation.find(item => item.id === tab).label}{currentGame && <> <ChevronRight size={14} /> {currentGame.opponent}</>}</div>
        <button className="button secondary" onClick={() => setShowImport(true)} disabled={!!job} title="Import games (Ctrl+I)"><ArrowDownToLine size={16} /> Import games</button>
      </div>
      <div className="content">
        {(message || storageError) && <div className="notice" role="status">
          {storageError ? 'Your study progress could not be saved to disk.' : message}
          {!storageError && <button className="icon-button" aria-label="Dismiss message" onClick={() => setMessage('')}><X size={16} /></button>}
        </div>}
        {tab === 'home' && <Overview games={activeGames} reports={study.reports} drills={drills}
          due={due} username={study.username} onImport={() => setShowImport(true)} onSample={trySample}
          onGames={() => navigate('games')} onGame={openGame} onPractice={() => navigate('practice')}
          onOpenings={() => navigate('openings')} onEndgames={() => navigate('endgames')}
          puzzles={study.puzzles} completed={study.completed} account={study.account}
          onPuzzles={() => openPuzzles({ kind: 'mix' })} />}
        {tab === 'games' && (currentGame
          ? <Review key={currentGame.id} game={currentGame} report={study.reports[currentGame.id]}
            progress={job?.id === currentGame.id ? progress : null} busy={!!job}
            onBack={() => setGameId(null)} onAnalyze={() => runAnalysis([currentGame])}
            onPractice={ply => openDrill(currentGame.id + '#' + ply)} />
          : <Games games={study.games} reports={study.reports} username={study.username}
            onGame={openGame} onImport={() => setShowImport(true)} onSample={trySample}
            job={job} progress={progress} onBatch={runAnalysis} onStop={() => {
              stopping.current = true
              setMessage('Stopping after the current game.')
            }} />)}
        {tab === 'practice' && (!practiceScope
          ? <PracticeMenu games={study.games.slice(0, 25)} reports={study.reports} drills={allDrills} attempts={study.attempts}
            due={due} job={job} progress={progress} onAll={() => practiceGameById('all')} onOpen={practiceGameById}
            onAnalyze={game => { practiceGameById(game.id); void runAnalysis([game]) }} onImport={() => setShowImport(true)} onSample={trySample} />
          : activeDrill
            ? <Practice key={activeDrill.id} drill={activeDrill} attempts={study.attempts} game={practiceGame}
              queue={queue} onSelect={setDrillId} onRecord={solved => record(activeDrill, solved)}
              onNext={nextDrill} onGame={() => openGame(activeDrill.game)} onBack={() => practiceGameById(null)} />
            : <PracticeWaiting game={practiceGame} report={practiceGame && study.reports[practiceGame.id]}
              progress={job?.id === practiceScope ? progress : null} analyzing={job?.id === practiceScope} busy={!!job}
              onAnalyze={() => practiceGame && runAnalysis([practiceGame])} onBack={() => practiceGameById(null)}
              onGame={() => practiceGame && openGame(practiceGame)} />)}
        {tab === 'puzzles' && (puzzleFilter
          ? <PuzzleSession key={JSON.stringify(puzzleFilter)} filter={puzzleFilter} record={study.puzzles}
            onRecord={recordPuzzleResult} onBack={() => setPuzzleFilter(null)} />
          : <PuzzleHome record={study.puzzles} onStart={setPuzzleFilter} />)}
        {tab === 'openings' && <Openings games={activeGames} complete={study.completed} onComplete={completeLesson}
          onPuzzles={() => openPuzzles({ kind: 'phase', value: 'opening' })} />}
        {tab === 'endgames' && <Endgames complete={study.completed} onComplete={completeLesson}
          onPuzzles={value => openPuzzles({ kind: value === 'endgame' ? 'phase' : 'theme', value })} />}
      </div>
      {job?.batch && tab !== 'games' && <div className="batch-float" role="status">
        <span className="spinner" /> Analyzing game {job.index + 1} of {job.total}
        <button className="button ghost" onClick={() => navigate('games')}>View progress <ArrowRight size={15} /></button>
      </div>}
    </main>
    </div>
    {showAccount && <AccountDialog username={study.username} account={study.account}
      games={study.games.filter(game => game.timeClass !== 'sample').length}
      analyzed={study.games.filter(game => game.timeClass !== 'sample' && study.reports[game.id]).length}
      syncedAt={study.syncedAt} others={Object.keys(study.profiles).map(key => key.slice(1))} busy={syncing || !!job}
      onSync={() => syncAccount(study.username)} onSwitch={name => syncAccount(name)}
      onChange={() => { setShowAccount(false); setShowImport(true) }} onClose={() => setShowAccount(false)} />}
    {showImport && <ImportDialog username={study.username} onImport={importByName} onClose={() => setShowImport(false)} />}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
