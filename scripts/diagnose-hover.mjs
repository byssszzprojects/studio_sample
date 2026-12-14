import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const OUT = path.join(process.cwd(), 'screenshots', 'logo')
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ headless: false })
const page = await browser.newPage({ viewport: { width: 1436, height: 900 } })
await page.goto('http://127.0.0.1:5199/')
await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, { timeout: 30000 })
await page.waitForTimeout(2500)
await page.evaluate(() => window.scrollTo(0, 8000))
await page.waitForTimeout(1000)

const state = () =>
  page.evaluate(() => {
    const mark = document.querySelector('.brand-mark')
    if (!mark) return { missing: true }
    return [...mark.querySelectorAll('.brand-char')].map((c) => {
      const r = c.getBoundingClientRect()
      const s = getComputedStyle(c)
      return { t: c.textContent, x: Math.round(r.x), y: Math.round(r.y), h: Math.round(r.height), transform: s.transform }
    })
  })

await page.mouse.move(20, 300)
await page.waitForTimeout(300)
await page.screenshot({ path: path.join(OUT, 'hover-0-before.png'), clip: { x: 0, y: 0, width: 400, height: 120 } })
console.log('before', JSON.stringify(await state()))

await page.mouse.move(70, 38)
for (let i = 1; i <= 8; i += 1) {
  await page.waitForTimeout(100)
  await page.screenshot({ path: path.join(OUT, `hover-${i}.png`), clip: { x: 0, y: 0, width: 400, height: 120 } })
  console.log(i, JSON.stringify(await state()))
}
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, 'hover-settled.png'), clip: { x: 0, y: 0, width: 400, height: 120 } })
console.log('settled', JSON.stringify(await state()))
await page.mouse.move(500, 400)
await page.waitForTimeout(1200)
await page.screenshot({ path: path.join(OUT, 'hover-left.png'), clip: { x: 0, y: 0, width: 400, height: 120 } })
console.log('left', JSON.stringify(await state()))
console.log(
  'cursor',
  JSON.stringify(
    await page.evaluate(() => {
      const ring = document.querySelector('[class*="rounded-full"][class*="border-white"]')
      return ring ? { cls: ring.className, rect: ring.getBoundingClientRect().toJSON() } : null
    })
  )
)
await browser.close()
