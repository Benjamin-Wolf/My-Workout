// Visual screenshots of History / Progress / Library with seeded data (imported via the backup file input).
// Run: node e2e/screens.mjs   (E2E_PORT to override the port). Prints the screenshots folder.
import { chromium } from 'playwright-core'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PORT = Number(process.env.SCREENS_PORT) || 4231
const out = mkdtempSync(join(tmpdir(), 'wk-screens-'))
const shots = join(out, 'shots')
mkdirSync(shots)
const dist = join(out, 'dist')
execSync(`npx vite build --outDir "${dist}" --emptyOutDir`, { stdio: 'ignore' })
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { shell: true, stdio: 'ignore' })

// ~11 weeks of bench / squat / press history
const DAY = 86400000
const now = Date.now()
const sessions = []
for (let w = 11; w >= 0; w--) {
  for (const [dow, kind] of [[1, 'push'], [3, 'legs'], [5, 'push']]) {
    const t = now - w * 7 * DAY - (5 - dow) * DAY + 18 * 3600000 - (now % DAY)
    if (t > now) continue
    const n = 11 - w
    const bench = 55 + n * 1.4 + (dow === 5 ? -2.5 : 0) + (n % 4 === 3 ? -2.5 : 0)
    const sets = kind === 'push'
      ? [0, 1, 2].map((i) => ({ exerciseId: 'builtin-barbell-bench-press', weightKg: Math.round(bench / 2.5) * 2.5, reps: 8 - (i === 2 ? 1 : 0) + (n % 3 === 0 ? 1 : 0) }))
          .concat([0, 1, 2].map(() => ({ exerciseId: 'builtin-overhead-press', weightKg: 35 + n * 0.6, reps: 8 })))
          .concat([0, 1].map(() => ({ exerciseId: 'builtin-triceps-pushdown', weightKg: 30, reps: 12 })))
      : [0, 1, 2, 3].map((i) => ({ exerciseId: 'builtin-back-squat', weightKg: 80 + n * 2.5, reps: 6 + (i % 2) })).concat([0, 1, 2].map(() => ({ exerciseId: 'builtin-leg-press', weightKg: 140, reps: 10 })))
    sessions.push({ id: `seed-${w}-${dow}`, startedAt: t, endedAt: t + (48 + (n % 5) * 6) * 60000, sets })
  }
}
const backup = { app: 'workout-tracker', version: 1, exportedAt: now, unit: 'lb', exercises: [], sessions, templates: [] }
const file = join(out, 'seed.json')
writeFileSync(file, JSON.stringify(backup))

let browser
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  browser = await chromium.launch({ channel: process.env.E2E_CHANNEL || 'msedge' })
  const ctx = await browser.newContext({ viewport: { width: Number(process.env.VW) || 390, height: Number(process.env.VH) || 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  if (process.env.ACCENT) await page.addInitScript((id) => localStorage.setItem('accent', id), process.env.ACCENT)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('dialog', (d) => d.accept())
  const nav = (t) => page.locator('nav button', { hasText: t }).click()
  const shot = (n, full = false) => page.screenshot({ path: join(shots, n + '.png'), fullPage: full })
  const shotMain = async (n) => { // main scrolls internally: grow viewport to show it all
    const h = await page.evaluate(() => document.querySelector('main').scrollHeight + 70)
    await page.setViewportSize({ width: Number(process.env.VW) || 390, height: Math.min(h, 2600) })
    await shot(n)
    await page.setViewportSize({ width: Number(process.env.VW) || 390, height: Number(process.env.VH) || 844 })
  }

  await page.goto(`http://127.0.0.1:${PORT}/`)
  await page.getByText('Start empty workout').waitFor()
  await nav('History'); await page.waitForTimeout(300); await shot('h0-history-empty')
  await nav('Progress'); await page.waitForTimeout(300); await shot('p0-progress-empty')
  await nav('Library')
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByText(/Imported/).waitFor()
  await shot('l1-library-top')
  await page.getByLabel('Name', { exact: true }).fill('Zercher Squat')
  await page.getByRole('button', { name: 'Legs' }).click()
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.reload()
  await nav('Library'); await page.waitForTimeout(300)
  await shotMain('l2-library-full')
  await page.locator('main').evaluate((m) => (m.scrollTop = m.scrollHeight)); await page.waitForTimeout(200)
  await shot('l3-library-backup')

  await nav('History'); await page.waitForTimeout(400)
  await shot('h1-history')
  await page.locator('.sess-head').first().click(); await page.waitForTimeout(400)
  await shot('h2-history-expanded')
  await page.getByRole('button', { name: 'Edit set 1' }).first().click(); await page.waitForTimeout(300)
  await shot('h3-history-edit')
  await page.getByRole('button', { name: 'Cancel' }).first().click()

  await nav('Progress'); await page.waitForTimeout(700)
  await shot('p1-progress')
  const box = await page.locator('.prog-chart .u-over').first().boundingBox()
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2); await page.waitForTimeout(200)
  await shot('p2-progress-tooltip')
  await page.getByRole('button', { name: '1M', exact: true }).click(); await page.waitForTimeout(500)
  await shot('p3-progress-1M')
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await shotMain('p4-progress-full')
  console.log('errors:', errors.length ? errors.slice(0, 3) : 'none')
} finally {
  await browser?.close()
  try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' }) } catch {}
}
console.log(`Screenshots: ${shots}`)
