import React, { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, RefreshCw, X } from 'lucide-react'
import { t, translateText } from './i18n.mjs'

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
      if (active) setError(t('Could not contact the app updater.'))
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
        setError(t('Your study progress could not be saved. Try again before restarting.'))
        return
      }
      await updates[action]()
    } catch {
      setError(t('Could not contact the app updater. Try again.'))
    }
  }

  const phase = state?.phase
  const canCheck = ['idle', 'current', 'failed'].includes(phase)
  const updateVersion = state?.updateVersion
  const status = {
    idle: t('Check for a newer version.'),
    unavailable: translateText(state?.reason),
    checking: t('Checking for updates…'),
    current: t('You’re on the latest version.'),
    available: state?.manual ? t('Version {version} is available. This portable copy can’t update itself: download the new version from GitHub, or install Mkhedari to get updates inside the app.', { version: updateVersion })
      : t('Version {version} is available.', { version: updateVersion }),
    downloading: t('Downloading version {version}…', { version: updateVersion }),
    ready: t('Version {version} is ready to install.', { version: updateVersion }),
    installing: t('Installing and restarting…')
  }[phase]

  return <>
    <button className={'side-tool' + (['available', 'ready'].includes(phase) ? ' has-dot' : '')} type="button" aria-label={t('Check for updates')} title={t('Check for updates')}
      onClick={() => { setOpen(true); if (canCheck) void run('check') }}>
      <RefreshCw size={18} aria-hidden="true" />
    </button>
    {open && <dialog ref={dialog} aria-labelledby="updates-title" onCancel={event => { event.preventDefault(); setOpen(false) }}>
      <div className="section-head"><h2 id="updates-title">{t('App updates')}</h2>
        <button className="icon-button" type="button" aria-label={t('Close')} onClick={() => setOpen(false)}><X size={21} /></button>
      </div>
      {state && <small className="muted">{t('Installed version {version}', { version: state.version })}</small>}
      {status && <p role="status">{status}</p>}
      {phase === 'downloading' && <progress className="update-progress" max={100} value={state.progress} aria-label={t('Update download progress')} />}
      {(error || state?.error) && <p className="error" role="alert">{error || translateText(state.error)}</p>}
      {phase === 'ready' && busy && <p>{t('Wait for the current import or analysis to finish before restarting.')}</p>}
      <div className="actions">
        {canCheck && <button className="button secondary" type="button" onClick={() => run('check')}><RefreshCw size={16} /> {t('Check again')}</button>}
        {phase === 'available' && <button className="button primary" type="button" onClick={() => run('download')}><ArrowDownToLine size={16} /> {t(state?.manual ? 'Open download page' : 'Download update')}</button>}
        {phase === 'ready' && <button className="button primary" type="button" disabled={busy} onClick={() => run('install')}><RefreshCw size={16} /> {t('Restart and update')}</button>}
      </div>
    </dialog>}
  </>
}
