import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { createUpdates } from '../desktop/updates.mjs'

test('downloads once and waits for an explicit restart after analysis', async () => {
  const updater = new EventEmitter()
  const states = []
  const installerArguments = []
  let requests = 0
  let downloads = 0
  let busy = true
  const check = Promise.withResolvers()
  const download = Promise.withResolvers()
  updater.checkForUpdates = () => { requests++; return check.promise }
  updater.downloadUpdate = () => { downloads++; return download.promise }
  updater.quitAndInstall = (...args) => { installerArguments.push(args) }

  const updates = createUpdates({ version: '0.1.1', updater, isBusy: () => busy, onChange: state => states.push(state) })
  assert.equal(updater.autoDownload, false)
  assert.equal(updater.autoInstallOnAppQuit, false)

  const checking = updates.check()
  await updates.check()
  assert.equal(requests, 1)
  check.resolve({ isUpdateAvailable: true, updateInfo: { version: '0.1.2' } })
  await checking
  assert.equal(updates.getState().phase, 'available')
  assert.equal(downloads, 0)

  const downloading = updates.download()
  await updates.download()
  assert.equal(downloads, 1)
  updater.emit('download-progress', { percent: 42.5 })
  assert.equal(states.at(-1).progress, 42)
  download.resolve([])
  await downloading
  assert.equal(updates.getState().phase, 'ready')
  assert.deepEqual(installerArguments, [])

  updates.install()
  assert.equal(updates.getState().phase, 'ready')
  assert.deepEqual(installerArguments, [])
  busy = false
  updates.install()
  updates.install()
  assert.equal(updates.getState().phase, 'installing')
  assert.deepEqual(installerArguments, [[true, true]])
})

test('allows retrying an interrupted download', async () => {
  const updater = new EventEmitter()
  updater.checkForUpdates = async () => ({ isUpdateAvailable: true, updateInfo: { version: '0.1.2' } })
  updater.downloadUpdate = async () => { throw new Error('Connection lost') }
  const updates = createUpdates({ version: '0.1.1', updater, onChange() {} })

  await updates.check()
  await updates.download()
  assert.equal(updates.getState().phase, 'available')
  assert.match(updates.getState().error, /try again/i)

  updater.downloadUpdate = async () => []
  await updates.download()
  assert.deepEqual(updates.getState(), { version: '0.1.1', phase: 'ready', updateVersion: '0.1.2' })
})
