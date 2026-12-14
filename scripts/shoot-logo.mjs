import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const OUT = path.join(process.cwd(), 'screenshots', 'logo')
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ headless: false })
for (const width of [1436, 390]) {
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } })
  await page.goto('http://127.0.0.1:5199/')
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })
  await page.waitForTimeout(2500)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(1200)

  const positions = await page.evaluate(() => {
    const find = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return Math.round(r.top + window.scrollY)
    }
    const max = document.documentElement.scrollHeight - window.innerHeight
    const picks = {
      hero: 0,
      wall: find('.wall'),
      'big-image': find('.wall-full'),
      statement: find('.statement'),
      strip: find('[aria-label="Selected frames"]'),
      'selected-works': find('[aria-label="Selected frames"]') + 800,
      marquee: find('.marquee'),
      journal: find('[aria-label="Journal"]'),
      contact: find('[aria-label="Contact"]'),
      footer: max,
    }
    return picks
  })
  console.log(width, positions)

  for (const [name, top] of Object.entries(positions)) {
    if (top === null) continue
    const y = name === 'big-image' || name === 'strip' ? top + 200 : top
    await page.evaluate((y) => window.scrollTo(0, y), y)
    await page.waitForTimeout(700)
    await page.screenshot({
      path: path.join(OUT, `${width}-${name}.png`),
      clip: { x: 0, y: 0, width, height: 120 },
    })
    const info = await page.evaluate(() => {
      const mark = document.querySelector('.brand-mark')
      if (!mark) return { missing: true }
      const r = mark.getBoundingClientRect()
      const text = mark.querySelector('.brand-mark-text')
      const tr = text.getBoundingClientRect()
      const chars = [...mark.querySelectorAll('.brand-char')].map((c) => {
        const cr = c.getBoundingClientRect()
        return { t: c.textContent, x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height) }
      })
      return {
        scrollY: window.scrollY,
        rect: { x: r.x, y: r.y, w: r.width, h: r.height },
        text: { x: tr.x, w: tr.width, h: tr.height },
        chars,
        cursor: !!document.querySelector('.has-custom-cursor'),
      }
    })
    console.log(name, JSON.stringify(info))
  }
  await page.close()
}
await browser.close()
