import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: false })
const page = await browser.newPage({ viewport: { width: 1436, height: 900 } })
await page.goto('http://127.0.0.1:5199/')
await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
  timeout: 30000,
})
await page.waitForTimeout(2500)

const sections = await page.evaluate(() => {
  const out = []
  for (const el of document.querySelectorAll('main section, main > div > section, main [data-wall-full]')) {
    const r = el.getBoundingClientRect()
    out.push({
      top: Math.round(r.top + window.scrollY),
      h: Math.round(r.height),
      cls: el.className?.toString().slice(0, 90),
      label: el.getAttribute('aria-label'),
    })
  }
  return out
})
console.log(JSON.stringify(sections, null, 1))

const probes = [0.2, 0.35, 0.5, 0.62, 0.75, 0.85, 0.95]
for (const p of probes) {
  const y = await page.evaluate((p) => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    return Math.round(max * p)
  }, p)
  await page.evaluate((y) => window.scrollTo(0, y), y)
  await page.waitForTimeout(800)
  const info = await page.evaluate(() => {
    const mark = document.querySelector('.brand-mark')
    if (!mark) return { missing: true, y: window.scrollY }
    const r = mark.getBoundingClientRect()
    const text = mark.querySelector('.brand-mark-text')
    const tr = text.getBoundingClientRect()
    const cs = getComputedStyle(mark)
    const chain = []
    let node = mark
    while (node && node !== document.documentElement) {
      const s = getComputedStyle(node)
      if (s.overflow !== 'visible' || s.clipPath !== 'none' || s.transform !== 'none' || s.filter !== 'none') {
        chain.push({
          tag: node.tagName,
          cls: node.className?.toString().slice(0, 60),
          overflow: s.overflow,
          clip: s.clipPath,
          transform: s.transform,
          filter: s.filter,
        })
      }
      node = node.parentElement
    }
    const hits = []
    for (const x of [40, 70, 100, 130, 160]) {
      const el = document.elementFromPoint(x, 38)
      hits.push(el ? `${el.tagName}.${(el.className?.baseVal ?? el.className)?.toString().slice(0, 40)}` : 'none')
    }
    return {
      y: window.scrollY,
      rect: { x: r.x, y: r.y, w: r.width, h: r.height },
      textRect: { x: tr.x, y: tr.y, w: tr.width, h: tr.height },
      scrollW: text.scrollWidth,
      opacity: cs.opacity,
      transform: cs.transform,
      z: cs.zIndex,
      count: document.querySelectorAll('.brand-mark').length,
      chain,
      hits,
    }
  })
  console.log(p, JSON.stringify(info))
}
await browser.close()
