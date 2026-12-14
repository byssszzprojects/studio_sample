import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const OUT = path.join(process.cwd(), 'screenshots', 'content')
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ headless: false })

for (const size of [
  { width: 1436, height: 900 },
  { width: 390, height: 844 },
]) {
  const page = await browser.newPage({ viewport: size })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(String(err)))

  await page.goto('http://127.0.0.1:5199/')
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })
  await page.waitForTimeout(2200)

  const sections = await page.evaluate(() => {
    const find = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      return Math.round(el.getBoundingClientRect().top + window.scrollY)
    }
    return {
      hero: 0,
      wall: find('.wall'),
      'big-image': find('[data-wall-full]'),
      strip: find('[data-strip]'),
      'selected-works': find('[data-work-row]') - 80,
      marquee: find('.marquee'),
      journal: find('[aria-label="Journal"]'),
    }
  })

  for (const [name, top] of Object.entries(sections)) {
    if (top === null) continue
    await page.evaluate((y) => window.scrollTo(0, y), top)
    await page.waitForTimeout(900)
    await page.screenshot({ path: path.join(OUT, `${size.width}-home-${name}.png`) })
  }

  /* Hover the middle wall tile so its caption is visible. */
  await page.evaluate((y) => window.scrollTo(0, y), sections.wall)
  await page.waitForTimeout(700)
  const tile = page.locator('[data-wall-tile]').nth(12)
  if (await tile.count()) {
    await tile.hover({ force: true })
    await page.waitForTimeout(700)
    await page.screenshot({ path: path.join(OUT, `${size.width}-home-wall-caption.png`) })
  }

  await page.goto('http://127.0.0.1:5199/selected')
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(OUT, `${size.width}-selected.png`) })
  await page.evaluate(() => window.scrollTo(0, 900))
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(OUT, `${size.width}-selected-list.png`) })

  await page.goto('http://127.0.0.1:5199/work/project-13')
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(OUT, `${size.width}-project-13.png`) })

  await page.goto('http://127.0.0.1:5199/journal')
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(OUT, `${size.width}-journal-top.png`) })
  const entriesTop = await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Journal entries"]')
    return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : 0
  })
  await page.evaluate((y) => window.scrollTo(0, y), entriesTop)
  await page.waitForTimeout(700)
  await page.screenshot({ path: path.join(OUT, `${size.width}-journal-entries.png`) })

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    offenders: [...document.querySelectorAll('main *')]
      .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 2)
      .slice(0, 8)
      .map((el) => `${el.tagName}.${String(el.className).slice(0, 60)}`),
  }))
  console.log(size.width, 'overflow', JSON.stringify(overflow))
  console.log(size.width, 'errors', JSON.stringify(errors.slice(0, 6)))
  await page.close()
}

await browser.close()
