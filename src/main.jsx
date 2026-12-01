import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDownToLine, ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, ChevronRight, Crown, History, House, Puzzle, Settings as Gear, Target, X } from 'lucide-react'
import { orderedDrills, sample, schedule } from './study-data.mjs'
import { Overview, Games, ImportDialog, Empty, PageTitle } from './Overview.jsx'
import { Review, Practice, PracticeMenu, PracticeWaiting, Openings, Endgames } from './Study.jsx'
import { AccountCard, AccountDialog } from './Account.jsx'
import { PuzzleHome, PuzzleSession, filterName } from './Puzzles.jsx'
import { UpdatesButton } from './Updates.jsx'
import { PlayerStats } from './Stats.jsx'
import { Settings } from './Settings.jsx'
import { Preferences } from './preferences.jsx'
import { readSettings } from './settings.mjs'
import { buildCoachProfile, prioritizePractice } from './coach.mjs'
import { mergeGames, restoreStudy, trackAccount } from './accounts.mjs'
import { recordTrackPuzzle, trackPuzzleRecord } from './puzzle-data.mjs'
import './style.css'

const storageKey = 'chess-study-v1'
const navigation = [
  { id: 'home', label: 'Overview', icon: House },
  { id: 'games', label: 'Your games', icon: History },
  { id: 'practice', label: 'Practice', icon: Target },
  { id: 'puzzles', label: 'Puzzles', icon: Puzzle },
  { id: 'openings', label: 'Openings', icon: BookOpen },
  { id: 'endgames', label: 'Endgames', icon: Crown },
  { id: 'stats', label: 'Stats', icon: ChartNoAxesColumnIncreasing }
]
function readStudy() {
  // The save file is the source of truth; older versions kept everything in localStorage.
  for (const read of [() => window.study.loadStudy(), () => localStorage.getItem(storageKey)]) {
    try {
      const text = read()
      if (text) return restoreStudy(JSON.parse(text))
    } catch {}
  }
  return restoreStudy()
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
  const [trainingRoute, setTrainingRoute] = useState(null)
  const [showImport, setShowImport] = useState(false)
  const [showAccount, setShowAccount] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [message, setMessage] = useState('')
  const [job, setJob] = useState(null)
  const [progress, setProgress] = useState(null)
  const [storageError, setStorageError] = useState(false)
  const stopping = useRef(false)
  const running = useRef(false)
  const syncInProgress = useRef(false)
  const startupSync = useRef(null)

  const latest = useRef(null)
  const workspace = useRef(null)
  const { settings } = study
  const coach = useMemo(() => buildCoachProfile(study), [study.account, study.games, study.reports, study.puzzles, study.completed, study.settings, study.onboarding])
  useEffect(() => setStudy(previous => previous.coachProfile === coach ? previous : { ...previous, coachProfile: coach }), [coach])
  useLayoutEffect(() => {
    const root = document.documentElement
    const system = matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const theme = settings.interface.theme === 'system' ? (system.matches ? 'dark' : 'light') : settings.interface.theme
      root.dataset.theme = theme
      window.study?.appearance?.(theme)
    }
    root.dataset.boardTheme = settings.board.theme
    root.dataset.accent = settings.interface.accent
    root.dataset.sidebar = settings.interface.compact ? 'compact' : 'full'
    root.dataset.motion = settings.interface.reduceMotion ? 'reduced' : 'normal'
    root.dataset.pieceAnimation = settings.board.animation
    root.style.setProperty('--ui-scale', settings.interface.scale / 100)
    applyTheme()
    if (settings.interface.theme === 'system') system.addEventListener('change', applyTheme)
    return () => system.removeEventListener('change', applyTheme)
  }, [settings.board, settings.interface])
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

  const sectionLabel = tab === 'settings' ? 'Settings' : navigation.find(item => item.id === tab).label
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
      } else if (event.key === ',') {
        event.preventDefault()
        navigate('settings')
      } else if (event.key.toLowerCase() === 'i' && !job && !syncing) {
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
  const practiceMode = practiceScope?.startsWith('mode:') ? practiceScope.slice(5) : null
  const queue = practiceScope === 'all' || practiceMode ? prioritizePractice(drills, study.attempts, coach, practiceMode)
    : allDrills.filter(drill => drill.game.id === practiceScope)
  const activeDrill = queue.find(drill => drill.id === drillId) || queue[0]
  const practiceGame = practiceScope && practiceScope !== 'all' ? study.games.find(game => game.id === practiceScope) : null
  const due = drills.filter(drill => (study.attempts[drill.id]?.dueAt || 0) <= Date.now()).length

  function navigate(id) {
    setTab(id)
    setGameId(null)
    setDrillId(null)
    setPracticeScope(null)
    setPuzzleFilter(null)
    setTrainingRoute(null)
  }

  function openPuzzles(filter) {
    navigate('puzzles')
    setPuzzleFilter(filter)
  }

  function openLesson(section, id) {
    navigate(section)
    setTrainingRoute(id)
  }

  function openCoachPractice(mode) {
    navigate('practice')
    if (mode && drills.some(drill => drill.game.timeClass === mode)) setPracticeScope('mode:' + mode)
  }

  function recordPuzzleResult(puzzle, won, options) {
    const timing = { ...options, now: Date.now() }
    const next = recordTrackPuzzle(study.puzzles, puzzle, won, timing)
    setStudy(previous => previous.username === study.username
      ? { ...previous, puzzles: recordTrackPuzzle(previous.puzzles, puzzle, won, timing) } : previous)
    return trackPuzzleRecord(next, options.track, options.seed)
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

  // Refresh the tracked account on launch, including profiles saved before Stats existed.
  useEffect(() => {
    const oldest = Math.min(study.syncedAt || 0, study.account?.publicStats?.fetchedAt || 0)
    if (!study.username || Date.now() - oldest < 3 * 3600000) return
    startupSync.current = setTimeout(() => { importByName(study.username, true).catch(() => {}) }, 1500)
    return () => clearTimeout(startupSync.current)
  }, [])

  async function syncAccount(name, fromAccountDialog = false) {
    try {
      await importByName(name)
      if (fromAccountDialog) setShowAccount(false)
    }
    catch (error) { setMessage(cleanError(error)) }
  }

  async function importByName(name, quiet = false) {
    if (!quiet) clearTimeout(startupSync.current)
    if (syncInProgress.current) {
      if (quiet) return
      throw new Error('An account sync is already in progress. Try again when it finishes.')
    }
    syncInProgress.current = true
    setSyncing(true)
    if (!quiet) setMessage('')
    const username = name.trim().toLowerCase()
    try {
      const remembered = study.username === username || Object.hasOwn(study.profiles, '@' + username)
      const account = await window.study.profile(username).catch(error => {
        if (!remembered) throw error
        return null
      })
      setStudy(previous => trackAccount(previous, username, account))

      let syncMessage
      try {
        const { games } = await window.study.importGames(username)
        setStudy(previous => mergeGames(previous, games))
        syncMessage = games.length ? `Synced ${games.length} games for ${username}.` : `No recent standard games found for ${username}.`
        if (!account?.publicStats) syncMessage += ' Chess.com stats could not be refreshed.'
      } catch (error) {
        syncMessage = `Account saved. Games could not be synced. ${cleanError(error)}`
      }

      if (!quiet) {
        setShowImport(false)
        if (tab !== 'stats') navigate('games')
        setMessage(syncMessage)
      }
    } finally {
      syncInProgress.current = false
      setSyncing(false)
    }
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

  return <Preferences.Provider value={settings}><div className="app-shell">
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
      <button className={'nav settings-button' + (tab === 'settings' ? ' active' : '')} aria-label="Settings" title="Settings (Ctrl+,)"
        aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => navigate('settings')}><Gear size={17} /><span>Settings</span></button>
      {window.study?.updates && <UpdatesButton updates={window.study.updates} busy={syncing || !!job} saveBeforeRestart={saveBeforeRestart} />}
    </aside>
    <main className="workspace" ref={workspace}>
      <div className="topbar">
        <div className="crumb">{sectionLabel}{currentGame && <> <ChevronRight size={14} /> {currentGame.opponent}</>}</div>
        <button className="button secondary" onClick={() => setShowImport(true)} disabled={!!job || syncing} title="Import games (Ctrl+I)"><ArrowDownToLine size={16} /> Import games</button>
      </div>
      <div className="content">
        {(message || storageError) && <div className="notice" role="status">
          {storageError ? 'Your study progress could not be saved to disk.' : message}
          {!storageError && <button className="icon-button" aria-label="Dismiss message" onClick={() => setMessage('')}><X size={16} /></button>}
        </div>}
        {tab === 'home' && <Overview games={activeGames} reports={study.reports} drills={drills} coach={coach} onboarding={study.onboarding} attempts={study.attempts}
          onOnboarding={onboarding => setStudy(previous => ({ ...previous, onboarding }))}
          due={due} username={study.username} onImport={() => setShowImport(true)} onSample={trySample}
          onGames={() => navigate('games')} onGame={openGame} onPractice={() => navigate('practice')} onCoachPractice={openCoachPractice}
          onOpenings={() => navigate('openings')} onLesson={openLesson}
          puzzles={study.puzzles} completed={study.completed} account={study.account}
          onPuzzles={openPuzzles} />}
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
          ? <PracticeMenu games={study.games.slice(0, 25)} reports={study.reports} drills={allDrills} attempts={study.attempts} coach={coach}
            due={due} job={job} progress={progress} onAll={() => practiceGameById('all')} onMode={openCoachPractice} onOpen={practiceGameById}
            onAnalyze={game => { practiceGameById(game.id); void runAnalysis([game]) }} onImport={() => setShowImport(true)} onSample={trySample} />
          : activeDrill
            ? <Practice key={activeDrill.id} drill={activeDrill} attempts={study.attempts} game={practiceGame} mode={practiceMode}
              queue={queue} onSelect={setDrillId} onRecord={solved => record(activeDrill, solved)}
              onNext={nextDrill} onGame={() => openGame(activeDrill.game)} onBack={() => practiceGameById(null)} />
            : <PracticeWaiting game={practiceGame} report={practiceGame && study.reports[practiceGame.id]}
              progress={job?.id === practiceScope ? progress : null} analyzing={job?.id === practiceScope} busy={!!job}
              onAnalyze={() => practiceGame && runAnalysis([practiceGame])} onBack={() => practiceGameById(null)}
              onGame={() => practiceGame && openGame(practiceGame)} />)}
        {tab === 'puzzles' && (puzzleFilter
          ? <PuzzleSession key={study.username + JSON.stringify(puzzleFilter)} filter={puzzleFilter} record={study.puzzles} coach={coach}
            onRecord={recordPuzzleResult} onBack={() => puzzleFilter.kind === 'lesson' ? openLesson('openings', 'learn') : setPuzzleFilter(null)}
            onFinishLesson={() => { completeLesson(puzzleFilter.value); openLesson('openings', 'learn') }} />
          : <PuzzleHome record={study.puzzles} coach={coach} onStart={setPuzzleFilter} />)}
        {tab === 'openings' && <Openings key={study.username + trainingRoute} coach={coach} initialLesson={trainingRoute} complete={study.completed} onComplete={completeLesson}
          onPuzzles={() => openPuzzles({ kind: 'phase', value: 'opening' })} onLearningPuzzles={openPuzzles} />}
        {tab === 'endgames' && <Endgames key={study.username + trainingRoute} coach={coach} initialLesson={trainingRoute} complete={study.completed} onComplete={completeLesson}
          onPuzzles={value => openPuzzles({ kind: value === 'endgame' ? 'phase' : 'theme', value })} />}
        {tab === 'stats' && <PlayerStats study={study} coach={coach} drills={allDrills} busy={syncing || !!job}
          onConnect={() => setShowImport(true)} onSync={() => syncAccount(study.username)} onManage={() => setShowAccount(true)} />}
        {tab === 'settings' && <Settings settings={settings} onChange={(section, values) => setStudy(previous => ({
          ...previous, settings: readSettings({ ...previous.settings, [section]: values })
        }))} />}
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
      onSync={() => syncAccount(study.username, true)} onSwitch={name => syncAccount(name, true)}
      onChange={() => { setShowAccount(false); setShowImport(true) }} onClose={() => setShowAccount(false)} />}
    {showImport && <ImportDialog username={study.username} onImport={importByName} onClose={() => setShowImport(false)} />}
  </div></Preferences.Provider>
}

createRoot(document.getElementById('root')).render(<App />)
