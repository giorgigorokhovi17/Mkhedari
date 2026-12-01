import React, { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, RefreshCw, X } from 'lucide-react'

export function UpdatesButton({ updates, busy, saveBeforeRestart }) {
  const [state, setState] = useState(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    let active = true
    let receivedChange = false
    const unsubscribe = updates.onChange(next => {
      receivedChange = true
      setState(next)
    })
    updates.getState().then(next => {
      if (active && !receivedChange) setState(next)
    }).catch(() => {
      if (active) setError('Could not contact the app updater.')
    })
    return () => { active = false; unsubscribe() }
  }, [updates])

  useEffect(() => {
    if (open) dialog.current.showModal()
  }, [open])

  async function run(action) {
    setError('')
    try {
      if (action === 'install' && !saveBeforeRestart()) {
        setError('Your study progress could not be saved. Try again before restarting.')
        return
      }
      await updates[action]()
    } catch {
      setError('Could not contact the app updater. Try again.')
    }
  }

  const phase = state?.phase
  const canCheck = ['idle', 'current', 'failed'].includes(phase)
  const updateVersion = state?.updateVersion
  const status = {
    idle: 'Check for a newer version.',
    unavailable: state?.reason,
    checking: 'Checking for updates…',
    current: 'You’re on the latest version.',
    available: `Version ${updateVersion} is available.`,
    downloading: `Downloading version ${updateVersion}…`,
    ready: `Version ${updateVersion} is ready to install.`,
    installing: 'Installing and restarting…'
  }[phase]

  return <>
    <button className="nav updates-button" type="button" aria-label="Check for updates" title="Check for updates"
      onClick={() => { setOpen(true); if (canCheck) void run('check') }}>
      <RefreshCw size={17} aria-hidden="true" /><span>Check for updates</span>
    </button>
    {open && <dialog ref={dialog} aria-labelledby="updates-title" onCancel={event => { event.preventDefault(); setOpen(false) }}>
      <div className="section-head"><h2 id="updates-title">App updates</h2>
        <button className="icon-button" type="button" aria-label="Close updates" onClick={() => setOpen(false)}><X size={21} /></button>
      </div>
      {state && <small className="muted">Installed version {state.version}</small>}
      {status && <p role="status">{status}</p>}
      {phase === 'downloading' && <progress className="update-progress" max={100} value={state.progress} aria-label="Update download progress" />}
      {(error || state?.error) && <p className="error" role="alert">{error || state.error}</p>}
      {phase === 'ready' && busy && <p>Wait for the current import or analysis to finish before restarting.</p>}
      <div className="actions">
        {canCheck && <button className="button secondary" type="button" onClick={() => run('check')}><RefreshCw size={16} /> Check again</button>}
        {phase === 'available' && <button className="button primary" type="button" onClick={() => run('download')}><ArrowDownToLine size={16} /> Download update</button>}
        {phase === 'ready' && <button className="button primary" type="button" disabled={busy} onClick={() => run('install')}><RefreshCw size={16} /> Restart and update</button>}
      </div>
    </dialog>}
  </>
}
