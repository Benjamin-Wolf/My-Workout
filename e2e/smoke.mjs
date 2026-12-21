// Headless smoke test of the built app at an iPhone viewport, using the installed Edge.
// Run: npm run e2e   (builds to a temp dir, serves it, drives the UI, saves screenshots)
import { chromium } from 'playwright-core'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PORT = Number(process.env.E2E_PORT) || 4189
const out = mkdtempSync(join(tmpdir(), 'wk-e2e-'))
const shots = join(out, 'shots')
mkdirSync(shots)
const dist = join(out, 'dist')
execSync(`npx vite build --outDir "${dist}" --emptyOutDir`, { stdio: 'ignore' })
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
  shell: true,
  stdio: 'ignore',
})

// Always stop the preview server, even on an uncaught error elsewhere in the script.
const stopServer = () => { try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' }) } catch {} }
process.on('exit', stopServer)
process.on('uncaughtException', (e) => { console.error(e); process.exit(1) })
process.on('unhandledRejection', (e) => { console.error(e); process.exit(1) })

const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : detail ? '  -> ' + detail : ''}`)
}

let browser
try {
  for (let i = 0; i < 150; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  const channel = process.env.E2E_CHANNEL || 'msedge'
  browser = await chromium.launch({ channel })
  const ctx = await browser.newContext({
    viewport: process.env.E2E_VIEWPORT ? { width: Number(process.env.E2E_VIEWPORT.split('x')[0]), height: Number(process.env.E2E_VIEWPORT.split('x')[1]) } : { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('dialog', (d) => d.accept())
  const url = `http://127.0.0.1:${PORT}/`
  const nav = (tab) => page.locator('nav button', { hasText: tab }).click()
  const shot = (n) => page.screenshot({ path: join(shots, n + '.png') })
  // Drag a row to the left with the mouse (pointer events), like a finger swipe.
  const hold = async (loc, ms = 1100) => {
    const box = await loc.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(ms)
    await page.mouse.up()
  }
  const swipeLeft = async (pg, loc, dist = 120) => {
    await loc.scrollIntoViewIfNeeded()
    const b = await loc.boundingBox()
    const y = b.y + b.height / 2
    const x0 = b.x + b.width - 24
    await pg.mouse.move(x0, y)
    await pg.mouse.down()
    for (let i = 1; i <= 8; i++) await pg.mouse.move(x0 - (dist * i) / 8, y)
    await pg.mouse.up()
    await pg.waitForTimeout(300)
  }

  await page.goto(url)
  await page.getByText('Start empty workout').waitFor()
  await page.getByText('Push').first().waitFor()
  check('app loads, start screen shows built-in workouts', (await page.getByText('Push').count()) > 0)
  await shot('01-start')

  const shots_taken = {}
  // --- Log session 1 via empty workout
  const logSession = async (weight, reps, sets) => {
    await page.getByText('Start empty workout').click()
    if (!shots_taken.picker) { await page.waitForTimeout(450); await shot('01b-picker-empty'); shots_taken.picker = true }
    await page.getByPlaceholder('Search exercises').fill('Barbell Bench')
    if (!shots_taken.search) { await shot('01c-picker-search'); shots_taken.search = true }
    await page.locator('.sheet .pick').filter({ has: page.getByText('Barbell Bench Press', { exact: true }) }).click()
    for (let i = 0; i < sets; i++) {
      await page.getByLabel(/^Weight/).fill(String(weight))
      await page.getByLabel('Reps', { exact: true }).fill(String(reps))
      await page.getByRole('button', { name: 'Add set' }).click()
    }
  }
  await logSession(135, 12, 2)
  check('sets appear in Logged sets', (await page.locator('.log-row').filter({ hasText: /135\s*lb\s*×\s*12/ }).count()) >= 2)
  check('rest timer starts after adding a set', (await page.locator('.rest-clock').innerText()).match(/^\d:\d\d$/) !== null)
  await shot('02b-rest-timer')
  await page.getByRole('button', { name: 'Add 15 seconds' }).click()
  await page.getByRole('button', { name: 'Dismiss rest timer' }).click()
  check('rest timer can be dismissed', (await page.getByText('Starts after a set').count()) === 1 && (await page.locator('.rest-clock').innerText()) === '0:00')
  await swipeLeft(page, page.locator('.log-row').first())
  await shot('02c-swipe-open')
  await page.getByRole('button', { name: 'Delete set 1' }).click()
  check('swipe-to-delete removes a logged set', (await page.locator('.log-row').count()) === 1)
  await page.getByRole('button', { name: 'Add set' }).click()
  check('set can be re-added after delete', (await page.locator('.log-row').count()) === 2)
  await shot('02-logging')
  // rest timer survives a tab switch
  await nav('History')
  await nav('Workout')
  check('rest timer survives switching tabs', (await page.locator('.rest-clock').innerText()) !== '0:00')
  await page.getByRole('button', { name: 'Dismiss rest timer' }).click()

  // draft survives reload
  await page.reload()
  await page.getByText('Logged sets').waitFor()
  check('in-progress workout survives reload', (await page.locator('.log-row').filter({ hasText: /135\s*lb\s*×\s*12/ }).count()) >= 2)

  await page.getByRole('button', { name: 'Finish workout' }).click()
  await page.getByText('Start empty workout').waitFor()
  check('finish returns to start screen', true)

  // --- Session 2: suggestion should be +5 lb (all sets hit 12)
  await page.getByText('Start empty workout').click()
  await page.getByPlaceholder('Search exercises').fill('Barbell Bench')
  await page.locator('.sheet .pick').filter({ has: page.getByText('Barbell Bench Press', { exact: true }) }).click()
  const sugText = await page.getByText(/Suggested:/).innerText()
  check('suggestion shows progression (140 lb)', /140 lb/.test(sugText), sugText)
  check('inputs prefilled with suggestion', (await page.getByLabel(/^Weight/).inputValue()) === '140')
  await shot('03-suggestion')
  await page.getByRole('button', { name: 'Add set' }).click()
  check('a heavier set shows the personal-best flash', (await page.locator('.pr-flash').count()) === 1)
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await page.getByText('Start empty workout').waitFor()

  // --- History
  await nav('History')
  await page.getByText(/sets? ·/).first().waitFor()
  check('history lists 2 sessions', (await page.getByText(/sets? ·/).count()) === 2)
  await page.getByText(/sets? ·/).first().click()
  check('session expands with set detail', (await page.getByText('140 lb × 8').count()) + (await page.getByText('140 lb × 12').count()) > 0)
  await shot('04-history')
  await page.getByRole('button', { name: 'Barbell Bench Press history and stats' }).first().click()
  await page.getByText('Best set').waitFor()
  await page.waitForTimeout(500)
  check('exercise name opens its history and stats', (await page.getByText('All sessions').count()) === 1)
  await shot('04c-exercise-detail')
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Edit' }).first().click()
  await shot('04b-history-edit')
  await page.getByRole('button', { name: 'Cancel' }).first().click()

  // --- Progress
  await nav('Progress')
  await page.getByText('Top set weight').waitFor()
  await page.waitForTimeout(500)
  check('progress renders charts (canvas)', (await page.locator('canvas').count()) >= 2)
  await shot('05-progress')
  await nav('Library')
  await page.getByRole('button', { name: 'Longer rest' }).click()
  check('rest default is adjustable in settings (1:00 -> 1:15)', (await page.locator('.rs-step b').innerText()) === '1:15')
  await shot('05b-rest-settings')
  await page.evaluate(() => { document.querySelector('main').scrollTop = 600 })
  await nav('History')
  await nav('Library')
  await page.waitForTimeout(500)
  check('switching tabs keeps your scroll position', (await page.evaluate(() => document.querySelector('main').scrollTop)) > 300)
  await page.evaluate(() => { document.querySelector('main').scrollTop = 0 })

  // --- Timed exercise (plank logs seconds, not reps)
  await nav('Workout')
  await page.getByText('Start empty workout').click()
  await page.getByPlaceholder('Search exercises').fill('Plank')
  await page.locator('.sheet .pick').filter({ has: page.getByText('Plank', { exact: true }) }).click()
  check('timed exercise shows seconds and an optional added weight', (await page.getByLabel('Seconds', { exact: true }).count()) === 1 && (await page.getByLabel(/^Added weight/).count()) === 1)
  await page.getByRole('button', { name: 'Start stopwatch' }).click()
  await page.waitForTimeout(1300)
  await page.getByRole('button', { name: /^Stop/ }).click()
  check('stopwatch fills in the seconds', Number(await page.getByLabel('Seconds', { exact: true }).inputValue()) >= 1)
  await page.getByLabel('Seconds', { exact: true }).fill('45')
  await page.getByRole('button', { name: 'Add set' }).click()
  check('a timed set is logged in seconds', (await page.locator('.log-row').filter({ hasText: /45\s*sec/ }).count()) === 1)
  await page.getByLabel(/^Added weight/).fill('10')
  await page.getByRole('button', { name: 'Add set' }).click()
  check('a weighted hold shows its added weight', (await page.locator('.log-row').filter({ hasText: /\+10\s*lb/ }).count()) === 1)
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await page.getByText('Start empty workout').waitFor()

  // --- Template start
  await nav('Workout')
  await page.getByRole('button', { name: 'View Push workout' }).click()
  await page.getByRole('button', { name: 'Start workout' }).waitFor()
  check('tapping a workout opens its detail', (await page.locator('.tpl-ex').count()) >= 3)
  check('workout detail sheet is not inside the scrolling page', await page.evaluate(() => !document.querySelector('main [role=dialog]')))
  await page.waitForTimeout(450)
  await shot('05c-workout-detail')
  await page.locator('.sheet').getByRole('button', { name: 'Close' }).click()
  await page.locator('.card', { hasText: 'Push' }).first().getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByText('Exercises').first().waitFor()
  check('template starts with planned exercises', (await page.locator('.pick').count()) >= 3)
  await shot('06-template')
  await page.locator('.ex-row .xd-link', { hasText: 'Overhead Press' }).click()
  await page.getByText('No history yet').first().waitFor()
  check('exercise name in the plan opens its stats', (await page.locator('.xd-sheet').count()) === 1)
  await page.locator('.xd-sheet').getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.waitForTimeout(400)
  const scrolled = await page.locator('.sheet-list').evaluate(async (el) => { el.scrollTop = 400; return el.scrollTop })
  check('exercise picker list scrolls', scrolled > 0, String(scrolled))
  await page.locator('.sheet').getByRole('button', { name: 'Cancel' }).click()
  const planCount = await page.locator('.ex-row').count()
  await page.getByRole('button', { name: 'Change', exact: true }).click()
  await page.getByPlaceholder('Search exercises').fill('Back Squat')
  await page.locator('.sheet .pick').filter({ has: page.getByText('Back Squat', { exact: true }) }).click()
  check('workout exercise can be swapped mid-workout', (await page.locator('.ex-row').filter({ hasText: 'Back Squat' }).count()) === 1 && (await page.locator('.ex-row').count()) === planCount)
  await page.getByRole('button', { name: /^Remove exercise/ }).click()
  check('workout exercise can be removed mid-workout', (await page.locator('.ex-row').count()) === planCount - 1)
  await page.getByRole('button', { name: 'Discard' }).click()
  await page.getByText('Start empty workout').waitFor()
  await page.locator('.card', { hasText: 'Push' }).first().getByRole('button', { name: 'Copy and edit' }).click()
  await page.getByText('New workout').waitFor()
  await shot('06b-template-builder')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.locator('.card', { hasText: 'Push' }).first().getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByText('Exercises').first().waitFor()
  await page.locator('.ex-row .idx').first().click()
  await page.getByLabel(/^Weight/).fill('')
  await page.getByRole('button', { name: 'Add set' }).click()
  check('adding a set without a weight explains the fix', (await page.getByRole('alert').filter({ hasText: 'Enter a weight' }).count()) === 1)
  check('finish is explained while disabled', (await page.getByText('Log at least one set to finish').count()) === 1)
  await page.getByLabel(/^Weight/).fill('100')
  await page.getByLabel('Reps', { exact: true }).fill('5')
  await page.getByRole('button', { name: 'Add set' }).click()
  check('a logged set pulses the Add set button', (await page.locator('.add.pulse').count()) === 1)
  await page.getByRole('button', { name: 'Increase weight by 5' }).click()
  await shot('06c-template-active')
  await page.getByRole('button', { name: /^Discard/ }).click()
  check('discard needs a hold when sets are logged', (await page.getByText('Start empty workout').count()) === 0)
  await hold(page.getByRole('button', { name: /Discard/ }))
  await page.getByText('Start empty workout').waitFor()
  check('discard works after holding', true)

  // --- Library: custom exercise, unit toggle, backup
  await nav('Library')
  await page.getByLabel('Name', { exact: true }).fill('Zercher Squat')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByText('Zercher Squat').waitFor()
  check('custom exercise added', true)
  await page.getByLabel('Name', { exact: true }).fill('Temp Lift')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByText('Temp Lift').waitFor()
  await swipeLeft(page, page.locator('.sw', { hasText: 'Temp Lift' }).locator('.lib-item'))
  await page.getByRole('button', { name: 'Delete Temp Lift' }).click()
  await page.waitForTimeout(300)
  check('swipe-to-delete removes a custom exercise', (await page.getByText('Temp Lift').count()) === 0)
  check('built-in exercises are not swipeable', (await page.locator('.sw', { hasText: 'Barbell Bench Press' }).count()) === 0)
  await page.locator('.lib-seg button', { hasText: 'kg' }).click()
  await nav('History')
  await page.getByText(/sets? ·/).first().click()
  check('unit toggle converts display (kg)', (await page.getByText(/kg ×/).count()) > 0)
  await page.locator('.lib-seg').count()
  await nav('Library')
  await page.locator('.lib-seg button', { hasText: 'lb' }).click()
  const accentOf = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim())
  check('default accent is ember orange', (await accentOf()) === '#ff5a1f')
  await page.getByRole('radio', { name: 'Electric' }).click()
  check('accent picker recolors the app', (await accentOf()) === '#3ba7ff')
  await page.reload()
  await nav('Library')
  await page.getByRole('radio', { name: 'Electric' }).waitFor()
  check('accent choice persists after reload', (await accentOf()) === '#3ba7ff')
  await shot('07-library')
  const fillOf = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent-fill').trim())
  await page.getByRole('radio', { name: 'Blue → Purple → Red' }).click()
  check('gradient preset sets a gradient fill', (await fillOf()).startsWith('linear-gradient'))
  await nav('Progress')
  await page.waitForTimeout(500)
  await shot('08-gradient-progress')
  await nav('Workout')
  await shot('08b-gradient-workout')
  await nav('Library')
  await page.getByRole('radio', { name: 'Sage' }).click()
  check('matte preset is a flat color', (await fillOf()) === '#a3b899')
  await nav('Workout')
  await shot('08c-matte-workout')
  await nav('Library')
  await page.getByRole('radio', { name: 'Ember' }).click()

  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export backup' }).click(),
  ])
  const path = join(out, 'backup.json')
  await dl.saveAs(path)
  const backup = JSON.parse(readFileSync(path, 'utf8'))
  await page.getByText(/Last backup:/).waitFor()
  check('export records last backup date', true)
  check('export contains sessions + custom exercise', backup.sessions.length === 3 && backup.exercises.some((e) => e.name === 'Zercher Squat'))

  // import into a fresh browser context (empty DB)
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p2 = await ctx2.newPage()
  await p2.goto(url)
  await p2.locator('nav button', { hasText: 'Library' }).click()
  await p2.locator('input[type=file]').setInputFiles(path)
  await p2.getByText(/Imported 3 sessions/).waitFor()
  await p2.reload()
  await p2.locator('nav button', { hasText: 'History' }).click()
  await p2.getByText(/sets? ·/).first().waitFor()
  check('import restores sessions in a fresh profile', (await p2.getByText(/sets? ·/).count()) === 3)
  await swipeLeft(p2, p2.locator('.sess-head').first())
  await p2.getByRole('button', { name: /Delete session/ }).first().click()
  await p2.waitForTimeout(400)
  check('swipe-to-delete removes a history session', (await p2.getByText(/sets? ·/).count()) === 2)

  // bad file rejected
  await p2.locator('nav button', { hasText: 'Library' }).click()
  await p2.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') })
  await p2.getByText(/not a Workout Tracker backup/).waitFor()
  check('invalid backup file is rejected with a message', true)

  // --- Plan tab: create, start a day, finish it, end the plan
  await nav('Plan')
  await page.getByRole('button', { name: 'Create a plan' }).click()
  const wiz = page.getByRole('dialog', { name: 'New plan' })
  await wiz.waitFor()
  await page.waitForTimeout(300)
  const next = wiz.getByRole('button', { name: 'Next' })
  check('plan builder waits for an answer', await next.isDisabled())
  // iOS Safari draws the tab bar over fixed sheets inside <main>; sheets must live directly in <body>.
  check('plan builder sheet is not inside the scrolling page', await page.evaluate(() => !document.querySelector('main [role=dialog]')))
  await wiz.locator('.plan-days button', { hasText: '4' }).click()
  await shot('09a-plan-days')
  await next.click()
  await wiz.getByRole('button', { name: /^4 months/ }).click()
  await next.click()
  await wiz.getByRole('button', { name: /^Specific muscle groups/ }).click()
  check('specific focus needs at least one group', await next.isDisabled())
  await wiz.getByRole('button', { name: 'Legs', exact: true }).click()
  await shot('09a-plan-focus')
  await wiz.getByRole('button', { name: 'Legs', exact: true }).click()
  await wiz.getByRole('button', { name: /^Full body/ }).click()
  await next.click()
  await wiz.getByRole('button', { name: /^Gym/ }).click()
  await shot('09a-plan-equipment')
  await next.click()
  await wiz.getByRole('button', { name: /^No, start fresh/ }).click()
  await shot('09a-plan-history')
  await next.click()
  check('review shows the generated week', (await wiz.locator('.plan-rev').count()) === 4 && (await wiz.getByText('Upper A').count()) === 1)
  await shot('09a-plan-review')
  // Generated workouts can be edited before the plan starts.
  await wiz.getByRole('button', { name: 'Edit Upper A' }).click()
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByPlaceholder('Search exercises').fill('Face Pull')
  await page.locator('.sheet .pick').filter({ has: page.getByText('Face Pull', { exact: true }) }).click()
  await page.getByRole('button', { name: 'Save workout' }).click()
  check('a generated workout can be edited on the review step', (await wiz.locator('.plan-rev').first().innerText()).includes('Face Pull'))
  await wiz.getByRole('button', { name: 'Start plan' }).click()
  await page.getByText('Week 1 of 16').waitFor()
  check('plan lists this week\'s 4 days', (await page.locator('.plan-day').count()) === 4)
  await shot('09b-plan-tab')
  await page.getByRole('button', { name: 'Start Upper A' }).click()
  await page.locator('.ex-row').first().waitFor()
  check('plan day starts in Workout with its (edited) exercises', (await page.locator('.ex-row').count()) === 7)
  await page.locator('.ex-row', { hasText: 'Barbell Bench Press' }).locator('.idx').click()
  check('"start fresh" plan ignores past history', (await page.getByLabel(/^Weight/).inputValue()) === '' && (await page.locator('.sug').count()) === 0)
  // Plan workouts behave like any workout: swap and add exercises mid-session.
  await page.getByRole('button', { name: 'Change', exact: true }).click()
  await page.getByPlaceholder('Search exercises').fill('Dumbbell Bench')
  await page.locator('.sheet .pick').filter({ has: page.getByText('Dumbbell Bench Press', { exact: true }) }).click()
  check('plan workout exercise can be swapped', (await page.locator('.ex-row', { hasText: 'Dumbbell Bench Press' }).count()) === 1 && (await page.locator('.ex-row', { hasText: 'Barbell Bench Press' }).count()) === 0)
  await page.getByRole('button', { name: '+ Add exercise' }).click()
  await page.getByPlaceholder('Search exercises').fill('Hammer Curl')
  await page.locator('.sheet .pick').filter({ has: page.getByText('Hammer Curl', { exact: true }) }).click()
  check('plan workout exercise can be added', (await page.locator('.ex-row').count()) === 8)
  await page.getByLabel(/^Weight/).fill('30')
  await page.getByLabel('Reps', { exact: true }).fill('12')
  await page.getByRole('button', { name: 'Add set' }).click()
  await page.locator('.ex-row', { hasText: 'Dumbbell Bench Press' }).locator('.idx').click()
  await page.getByLabel(/^Weight/).fill('50')
  await page.getByLabel('Reps', { exact: true }).fill('10')
  await page.getByRole('button', { name: 'Add set' }).click()
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await page.locator('.plan-strip').waitFor()
  check('Workout tab shows the next plan day', (await page.locator('.plan-strip').innerText()).includes('Lower A'))
  await nav('History')
  await page.getByText(/sets? ·/).first().click()
  await page.waitForTimeout(300)
  const histText = await page.locator('main').innerText()
  check('history records the swapped and added exercises', histText.includes('Dumbbell Bench Press') && histText.includes('Hammer Curl'))
  await nav('Workout')
  await page.evaluate(() => document.querySelector('main').scrollTo(0, 0))
  await shot('09c-plan-strip')
  await nav('Plan')
  await page.getByText('Week 1 of 16').waitFor()
  check('finished plan day is checked off', (await page.locator('.plan-chk.ok').count()) === 1)
  // Plan workouts can be edited from the Plan tab (applies to every week).
  await page.getByRole('button', { name: 'Edit Lower A' }).click()
  await page.getByLabel('Workout name').fill('Leg Day')
  await page.getByRole('button', { name: 'Save workout' }).click()
  await page.getByText('Week 1 of 16').waitFor()
  check('a plan workout can be renamed from the Plan tab', (await page.locator('.plan-day', { hasText: 'Leg Day' }).count()) === 1)
  await shot('09d-plan-after')
  await hold(page.getByRole('button', { name: /End plan/ }))
  await page.getByRole('button', { name: 'Create a plan' }).waitFor()
  check('plan can be ended with a hold', true)

  // layout sanity: no horizontal overflow on any tab
  for (const t of ['Workout', 'Plan', 'History', 'Progress', 'Library']) {
    await nav(t)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    check(`no horizontal overflow on ${t}`, !overflow)
  }

  check('no console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '))
} catch (e) {
  check('script ran to completion', false, String(e).split('\n').slice(0, 6).join(' / '))
} finally {
  await browser?.close()
  try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' }) } catch {}
}
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed}/${results.length} passed. Screenshots: ${shots}`)
process.exit(failed ? 1 : 0)
