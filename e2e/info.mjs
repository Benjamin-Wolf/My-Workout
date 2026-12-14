import { chromium } from 'playwright-core'
const port = process.env.E2E_PORT || 4203
const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage({ viewport: { width: 390, height: 844 } })
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
await p.goto(`http://localhost:${port}/`)
await p.getByRole('button', { name: 'Library' }).click()
await p.getByRole('button', { name: 'How to do Goblet Squat' }).click()
await p.waitForSelector('.info-photos img')
await p.waitForTimeout(800)
const ok = await p.$eval('.info-photos img', (i) => i.complete && i.naturalWidth > 0)
await p.screenshot({ path: process.env.OUT || 'info.png' })
console.log('image loaded:', ok, 'errors:', errs.length)
await b.close()
