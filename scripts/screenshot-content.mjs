import { chromium } from '@playwright/test'
import fs from 'node:fs'

const BASE = 'http://127.0.0.1:5199'

const routes = [
  { path: '/', name: '01-home', full: false },
  { path: '/works', name: '02-works', full: true },
  { path: '/work/project-01', name: '03-project', full: true },
  { path: '/selected', name: '04-selected', full: true },
  { path: '/journal', name: '05-journal', full: true },
  { path: '/about', name: '06-about', full: true },
  { path: '/contact', name: '07-contact', full: true },
]

const widths = [
  { width: 1435, height: 900 },
  { width: 390, height: 844 },
]

const browser = await chromium.launch({ headless: true })

for (const size of widths) {
  const out = `screenshots/content/${size.width}`
  fs.mkdirSync(out, { recursive: true })
  const context = await browser.newContext({ viewport: size })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })

  for (const route of routes) {
    await page.goto(`${BASE}${route.path}`, { waitUntil: 'load' })
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
      timeout: 30000,
    })
    await page.waitForTimeout(1800)
    /* Walk the page so scroll-triggered reveals fire before a full-page shot. */
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 180))
      }
    })
    await page.waitForTimeout(600)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${out}/${route.name}.png`, fullPage: route.full })
    const todos = await page.evaluate(
      () => document.body.innerText.match(/\[TODO:/g)?.length || 0
    )
    console.log(`${size.width} ${route.name}: TODO text = ${todos}`)
  }

  console.log(`${size.width} errors:`, errors)
  await context.close()
}

await browser.close()
