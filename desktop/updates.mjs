// True when `next` (like "0.4.0") is a later version than `current`.
export function isNewer(next, current) {
  const parts = text => String(text).split(/[.+-]/).slice(0, 3).map(part => Number.parseInt(part, 10) || 0)
  const [a, b] = [parts(next), parts(current)]
  for (let index = 0; index < 3; index++) if (a[index] !== b[index]) return a[index] > b[index]
  return false
}

// `updater` installs updates itself (the installed app). `manual` only finds the latest version and
// opens its download page, for the portable copy, which cannot replace its own file.
export function createUpdates({ version, updater, manual, unavailable, isBusy, onChange }) {
  const base = manual && !updater ? { manual: true } : {}
  let state = updater || manual ? { version, phase: 'idle', ...base } : { version, phase: 'unavailable', reason: unavailable }

  function setPhase(phase, details = {}) {
    state = { version, phase, ...base, ...details }
    onChange(state)
  }

  function installFailed() {
    setPhase('ready', { updateVersion: state.updateVersion, error: 'Could not start the update. Try again.' })
  }

  if (updater) {
    updater.autoDownload = false
    updater.autoInstallOnAppQuit = false
    updater.disableWebInstaller = true
    updater.on('error', error => {
      console.error('App update:', error.message)
      if (state.phase === 'installing') installFailed()
    })
    updater.on('download-progress', ({ percent }) => {
      const progress = Math.max(0, Math.min(100, Math.floor(percent)))
      if (state.phase === 'downloading' && Number.isFinite(progress) && progress !== state.progress) {
        setPhase('downloading', { updateVersion: state.updateVersion, progress })
      }
    })
  }

  return {
    getState: () => state,
    async check() {
      if (!['idle', 'current', 'failed'].includes(state.phase)) return
      setPhase('checking')
      if (!updater) {
        try {
          const latest = await manual.latest()
          if (isNewer(latest, version)) setPhase('available', { updateVersion: latest })
          else setPhase('current')
        } catch {
          setPhase('failed', { error: 'Could not check for updates. Try again in a moment.' })
        }
        return
      }
      try {
        const result = await updater.checkForUpdates()
        if (result?.isUpdateAvailable) setPhase('available', { updateVersion: result.updateInfo.version })
        else if (result) setPhase('current')
        else setPhase('unavailable', { reason: 'Updates are unavailable in this build.' })
      } catch {
        setPhase('failed', { error: 'Could not check for updates. Try again in a moment.' })
      }
    },
    async download() {
      if (state.phase !== 'available') return
      const { updateVersion } = state
      if (!updater) {
        await manual.open()
        return
      }
      setPhase('downloading', { updateVersion })
      try {
        await updater.downloadUpdate()
        setPhase('ready', { updateVersion })
      } catch {
        setPhase('available', { updateVersion, error: 'Could not download the update. Try again.' })
      }
    },
    install() {
      if (state.phase !== 'ready') return
      const { updateVersion } = state
      if (isBusy()) {
        setPhase('ready', { updateVersion, error: 'Wait for the current import or analysis to finish before restarting.' })
        return
      }
      setPhase('installing', { updateVersion })
      try {
        updater.quitAndInstall(true, true)
      } catch {
        installFailed()
      }
    }
  }
}
