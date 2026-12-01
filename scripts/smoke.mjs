import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron, expect } from '@playwright/test'
import { Chess } from 'chess.js'
import { lessons } from '../src/study-data.mjs'

const profile = await mkdtemp(join(tmpdir(), 'chess-study-'))
const errors = []
const app = await _electron.launch({ args: ['.'], env: { ...process.env, CHESS_STUDY_TEST_PROFILE: profile } })

try {
  const page = await app.firstWindow()
  page.on('pageerror', error => errors.push(error.message))
  // The app starts in Georgian; these checks read the English interface.
  await page.locator('.language-switch button[lang="en"]').click()
  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening)/ })).toBeVisible()
  await expect(page.locator('.hero-board img').first()).toHaveJSProperty('complete', true)
  assert.ok(await page.locator('.hero-board img').first().evaluate(image => image.naturalWidth > 0))
  await mkdir('test-results', { recursive: true })
  await page.screenshot({ path: 'test-results/overview.png' })

  await page.getByRole('button', { name: 'Your games' }).click()
  await page.getByRole('button', { name: 'Try a sample' }).click()
  await expect(page.getByRole('heading', { name: 'Study example' })).toBeVisible()
  await page.getByRole('button', { name: 'Jump to the biggest mistake' }).click()
  await expect(page.getByText('After Nf6, Stockfish replies Qxf7#.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: /^Stronger line/ }).click()
  await page.getByRole('button', { name: 'Next move' }).click()
  await page.getByRole('button', { name: 'Return to game' }).click()
  await page.screenshot({ path: 'test-results/review.png' })

  const report = await page.evaluate(() => JSON.parse(localStorage.getItem('chess-study-v1')).reports['sample-scholar'])
  const correct = report.moments[0].accepted[0]
  await page.getByRole('button', { name: 'Practice position' }).click()
  await expect(page.getByRole('heading', { name: 'Black to move' })).toBeVisible()
  await page.getByRole('button', { name: 'Hint', exact: true }).click()
  await expect(page.getByText('Before you move, look for the opponent’s forcing checks', { exact: false })).toBeVisible()
  const drillBoard = page.locator('.board[aria-label="Practice chessboard"]')
  for (const square of [correct.slice(0, 2), correct.slice(2, 4)]) {
    await drillBoard.getByRole('button', { name: new RegExp('^' + square + '( |$)') }).click()
  }
  await expect(page.getByText('Good find.', { exact: false })).toBeVisible()
  await expect(page.getByText('0 due · 1 saved position')).toBeVisible()
  const attemptCount = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('chess-study-v1')).attempts)
    .filter(attempt => attempt.streak === 1).length)
  assert.equal(attemptCount, 1)

  await page.getByRole('button', { name: 'Openings', exact: true }).click()
  await page.getByRole('button', { name: /Italian Game/ }).click()
  const lessonBoard = page.locator('.board[aria-label="Opening lesson chessboard"]')
  const chess = new Chess()
  for (const san of lessons[0].moves) {
    const move = chess.move(san)
    if (move.color !== 'w') continue
    for (const square of [move.from, move.to]) {
      await lessonBoard.getByRole('button', { name: new RegExp('^' + square + '( |$)') }).click()
    }
  }
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible()
  await page.getByRole('button', { name: 'All openings' }).click()
  await expect(page.getByRole('button', { name: /Italian Game.*Completed/ })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Openings', exact: true }).click()
  await expect(page.getByRole('button', { name: /Italian Game.*Completed/ })).toBeVisible()

  await page.getByRole('button', { name: 'Endgames', exact: true }).click()
  await page.getByRole('button', { name: /Avoid a promotion stalemate/ }).click()
  const endgameBoard = page.locator('.board[aria-label="Endgame lesson chessboard"]')
  await endgameBoard.getByRole('button', { name: 'c7 white pawn' }).click()
  await endgameBoard.getByRole('button', { name: 'c8', exact: true }).click()
  await page.getByRole('button', { name: 'queen', exact: true }).click()
  await expect(page.getByText('That is stalemate.', { exact: false })).toBeVisible()
  await endgameBoard.getByRole('button', { name: 'c7 white pawn' }).click()
  await endgameBoard.getByRole('button', { name: 'c8', exact: true }).click()
  await page.getByRole('button', { name: 'rook', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible()

  if (process.argv.includes('--live')) {
    await page.getByRole('button', { name: 'Import games', exact: true }).first().click()
    await page.getByRole('textbox', { name: 'Chess.com username' }).fill('hikaru')
    await page.getByRole('dialog').getByRole('button', { name: 'Import games', exact: true }).click()
    await expect(page.getByText('Synced 25 games for hikaru.')).toBeVisible({ timeout: 30000 })
    await expect(page.getByRole('button', { name: 'Analyze 25 games' })).toBeVisible()
    await page.locator('.game-row').first().click()
    await page.getByRole('button', { name: 'Analyze game' }).click()
    await expect.poll(async () => page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('chess-study-v1'))
      return data.reports[data.games[0].id]?.scores.length || 0
    }), { message: 'A live-imported game should have a full analysis report', timeout: 45000 }).toBeGreaterThan(1)
  }

  assert.deepEqual(errors, [])
  console.log('Desktop smoke test passed' + (process.argv.includes('--live') ? ' with live Chess.com import' : '') + '.')
} finally {
  await app.close()
  await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
