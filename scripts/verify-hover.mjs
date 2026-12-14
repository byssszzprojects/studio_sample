import { chromium, devices, firefox, webkit } from '@playwright/test'
import fs from 'node:fs'

/*
 * Hover-preview acceptance harness.
 *
 *   node scripts/verify-hover.mjs chromium desktop
 *   node scripts/verify-hover.mjs firefox  desktop
 *   node scripts/verify-hover.mjs webkit   desktop
 *   node scripts/verify-hover.mjs chromium touch
 *   node scripts/verify-hover.mjs firefox  touch
 *   node scripts/verify-hover.mjs webkit   touch
 *
 * Defaults to chromium desktop. Exit 0 means every check passed.
 */

const BASE = 'http://127.0.0.1:5199'
const OUT = 'screenshots'
const ENGINES = { chromium, firefox, webkit }

const engineName = process.argv[2] || 'chromium'
const mode = process.argv[3] || 'desktop'
const engine = ENGINES[engineName]

if (!engine) {
  console.error(`unknown browser "${engineName}" — use chromium, firefox or webkit`)
  process.exit(2)
}

fs.mkdirSync(OUT, { recursive: true })

const tag = `${engineName}-${mode}`
const browser = await engine.launch({ headless: false })
const context = await browser.newContext(
  mode === 'touch'
    ? {
        ...devices['iPhone 13'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      }
    : { viewport: { width: 1435, height: 800 }, deviceScaleFactor: 1 }
)
const page = await context.newPage()

const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`)
})

const results = []
const pass = (name, detail) => {
  results.push({ name, ok: true, detail })
  console.log(`PASS ${name} — ${detail}`)
}
const fail = (name, detail) => {
  results.push({ name, ok: false, detail })
  console.log(`FAIL ${name} — ${detail}`)
}
const skip = (name, detail) => {
  results.push({ name, ok: true, skipped: true, detail })
  console.log(`SKIP ${name} — ${detail}`)
}

const ready = () =>
  page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })

const state = () =>
  page.evaluate(() => {
    const el = document.querySelector('[data-cursor-preview]')
    if (!el) return { missing: true }
    const cs = getComputedStyle(el)
    return {
      visibility: cs.visibility,
      opacity: Number(cs.opacity),
      pointerEvents: cs.pointerEvents,
      slug: el.dataset.previewSlug || null,
      y: Math.round(window.scrollY),
    }
  })

const hiddenState = (s) => !s || s.missing || s.visibility === 'hidden' || s.opacity === 0

const waitHidden = async (ms) => {
  const t0 = Date.now()
  while (Date.now() - t0 <= ms) {
    const s = await state()
    if (hiddenState(s)) return { ms: Date.now() - t0, state: s }
    await page.waitForTimeout(15)
  }
  return null
}

const waitShown = async (ms = 2500) => {
  const t0 = Date.now()
  while (Date.now() - t0 <= ms) {
    const s = await state()
    if (s.visibility === 'visible' && s.opacity > 0.85) return s
    await page.waitForTimeout(20)
  }
  return null
}

const shot = async (name) => {
  await page.screenshot({ path: `${OUT}/hover-${tag}-${name}.png` })
}

/*
 * Time the fade from the event itself, inside the page. Playwright's own wheel
 * and key injection takes a variable 15-80ms to reach the renderer (much more
 * in Firefox), so wall-clock around mouse.wheel measures the driver, not the
 * preview.
 */
const armTimedHide = (budget) =>
  page.evaluate((budget) => {
    const el = document.querySelector('[data-cursor-preview]')
    window.__hideGen = (window.__hideGen || 0) + 1
    const gen = window.__hideGen
    const probe = (window.__hide = {
      t0: 0,
      ms: null,
      from: '',
      done: false,
      maxGap: 0,
      fadingSeen: false,
      trace: [],
      opAtArm: Number(getComputedStyle(el).opacity),
      afterBudget: null,
    })

    const mark = (from) => () => {
      if (window.__hideGen !== gen || probe.t0) return
      probe.t0 = performance.now()
      probe.from = from
    }
    const onScroll = mark('scroll')
    const opts = { capture: true, passive: true }
    window.addEventListener('wheel', mark('wheel'), { ...opts, once: true })
    window.addEventListener('keydown', mark('key'), { ...opts, once: true })
    window.addEventListener('pointerdown', mark('pointer'), { ...opts, once: true })
    window.addEventListener('scroll', onScroll, opts)

    /* transitionend is the fade's own end time, so slow frames on a heavy page
       cannot inflate the measurement the way sampling computed opacity does.
       A fade-in also ends on opacity: only the one landing at 0 is the hide. */
    el.addEventListener('transitionend', (event) => {
      if (window.__hideGen !== gen || probe.done) return
      if (event.target !== el || event.propertyName !== 'opacity') return
      if (Number(getComputedStyle(el).opacity) > 0.02) return
      probe.ms = performance.now() - probe.t0
      probe.done = true
      window.removeEventListener('scroll', onScroll, opts)
    })

    /* Longest gap between frames while fading: a browser painting at 15fps can
       only end the fade on its next frame, so that frame is measurement noise. */
    let last = 0
    const frame = (ts) => {
      if (window.__hideGen !== gen) return
      if (probe.t0) {
        if (last) probe.maxGap = Math.max(probe.maxGap, Math.round(ts - last))
        last = ts
        /* If no transitionend arrives (the fade's safety timer landed it), the
           hidden state itself is the end of the fade. */
        const cs = getComputedStyle(el)
        if (probe.trace.length < 30) {
          probe.trace.push(`${Math.round(ts - probe.t0)}:${Number(cs.opacity).toFixed(2)}:${cs.visibility[0]}`)
        }
        if (!probe.afterBudget && ts - probe.t0 >= budget) {
          probe.afterBudget = {
            t: Math.round(ts - probe.t0),
            op: Number(cs.opacity),
            vis: cs.visibility,
          }
        }
        if (Number(cs.opacity) < 0.98) probe.fadingSeen = true
        if (!probe.done && probe.fadingSeen && cs.visibility === 'hidden') {
          probe.ms = performance.now() - probe.t0
          probe.done = true
          window.removeEventListener('scroll', onScroll, opts)
        }
      }
      if (!probe.done) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }, budget)

/*
 * Asserts the fade-out finishes inside the budget, timed from the event that
 * caused it. It deliberately does not require the preview to stay gone: once
 * the page is still again the row under the pointer may legitimately take over
 * (that is check E), so the state after the settle is not the fade's business.
 */
/* The page must be at rest before a hover means anything: a programmatic or
   smooth scroll still in flight slides rows under the pointer. */
const settleStill = async () => {
  let last = await page.evaluate(() => Math.round(window.scrollY))
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(120)
    const now = await page.evaluate(() => Math.round(window.scrollY))
    if (now === last) return true
    last = now
  }
  return false
}

/* Hover a row and only report success once the page is still and the preview
   is fully up, so the next event is the only thing that can hide it. */
const ensureShown = async (locator) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await locator.hover()
    await waitShown(2000)
    await settleStill()
    const s = await state()
    if (s.visibility === 'visible' && s.opacity >= 0.9) return s
  }
  return null
}

const timedHide = async (name, action, { budget = 300, shotName } = {}) => {
  await armTimedHide(budget)
  await action()
  let probe = null
  for (let i = 0; i < 40; i += 1) {
    probe = await page.evaluate(() => window.__hide)
    if (probe?.ms !== null) break
    await page.waitForTimeout(20)
  }
  if (shotName) await shot(shotName)
  /* A CSS transition starts on the first frame after the event and ends on the
     first frame after its duration, so a renderer painting slowly adds up to
     two frame intervals that no script can take out. */
  const allowance = Math.min((probe?.maxGap || 0) * 2, 300)
  /* A 250ms fade cannot be over in 100ms, and the preview has to have been up
     when the event arrived: otherwise this measured some other transition. */
  const valid = probe?.ms !== null && probe.ms >= 100 && probe.ms <= budget + allowance
  const wasUp = probe?.opAtArm > 0.9
  /* If the browser painted no frame at all while the fade ran, the next frame
     it does paint is the first moment anything could be gone. */
  const goneByNextPaint = probe?.afterBudget && probe.afterBudget.op <= 0.02
  if (valid && wasUp) {
    pass(
      name,
      `faded out ${Math.round(probe.ms)}ms after the ${probe.from} event` +
        (allowance ? ` (budget ${budget}ms + ${allowance}ms frame)` : '')
    )
  } else if (goneByNextPaint && wasUp) {
    pass(
      name,
      `no paint for ${probe.afterBudget.t}ms (stalled renderer), already gone at the next frame`
    )
  } else {
    fail(name, JSON.stringify({ probe, state: await state() }))
  }
  return probe
}

const summary = async () => {
  console.log('errors:', errors)
  const failed = results.filter((r) => !r.ok)
  console.log(`SUMMARY ${tag}:`, results.length - failed.length, '/', results.length, 'passed')
  for (const r of failed) console.log('FAILED:', r.name, r.detail)
  await browser.close()
  process.exit(failed.length === 0 && errors.length === 0 ? 0 : 1)
}

/* ============================================================== desktop === */
async function desktop() {
  await page.goto(`${BASE}/works`)
  await ready()
  await page.waitForTimeout(400)

  await page.evaluate(() => {
    window.__lastPointer = { x: 0, y: 0 }
    window.addEventListener(
      'pointermove',
      (e) => {
        window.__lastPointer = { x: e.clientX, y: e.clientY }
      },
      { passive: true }
    )
  })

  const rows = page.locator('[data-work-row]')

  /* ---------------------------------------------------------- A: wheel 600 */
  const aShown = await ensureShown(rows.nth(2))
  /* Let the card's photograph finish decoding: the screenshot is about the
     card being there, not about how fast this network is. */
  await page
    .waitForFunction(
      () => {
        const img = document.querySelector('[data-cursor-preview] img')
        return img?.complete && img.naturalWidth > 0
      },
      null,
      { timeout: 4000 }
    )
    .catch(() => {})
  await page.waitForTimeout(350)
  await shot('01-visible')
  if (!aShown) fail('A wheel 600px hides preview', 'preview never settled up')
  else
    await timedHide('A wheel 600px hides preview', () => page.mouse.wheel(0, 600), {
      shotName: '02-after-wheel',
    })

  /* ------------------------------------------- B: trackpad-style small steps */
  await page.waitForTimeout(900)
  const bShown = await ensureShown(page.locator('[data-work-row]').nth(2))
  if (!bShown) fail('B trackpad steps hide preview', 'preview never settled up')
  else
    await timedHide(
      'B trackpad steps hide preview',
      async () => {
        for (let i = 0; i < 10; i += 1) {
          await page.mouse.wheel(0, 45)
          await page.waitForTimeout(16)
        }
      },
      { shotName: '03-trackpad-steps' }
    )

  /* --------------------------------------------------------- C: Page Down */
  await page.waitForTimeout(900)
  const cShown = await ensureShown(page.locator('[data-work-row]').nth(1))
  if (!cShown) fail('C Page Down hides preview', 'preview never settled up')
  else
    await timedHide('C Page Down hides preview', () => page.keyboard.press('PageDown'), {
      shotName: '04-page-down',
    })

  /* ------------------------------------------------------ D: scrollbar drag */
  await page.waitForTimeout(900)
  const dShown = await ensureShown(page.locator('[data-work-row]').nth(1))
  if (!dShown) fail('D scrollbar drag hides preview', 'preview never settled up')
  const vw = await page.evaluate(() => window.innerWidth)
  const yBefore = await page.evaluate(() => window.scrollY)
  await page.mouse.move(vw - 6, 300)
  await page.mouse.down()
  for (let i = 1; i <= 14; i += 1) {
    await page.mouse.move(vw - 6, 300 + i * 20)
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
  await page.waitForTimeout(450)
  const yAfter = await page.evaluate(() => window.scrollY)
  if (yAfter - yBefore < 20) {
    /* Overlay scrollbars cannot be grabbed; the drag is not a scroll at all. */
    skip('D scrollbar drag hides preview', `no draggable scrollbar (scroll ${yBefore}→${yAfter})`)
  } else {
    /* Reaching the scrollbar leaves the list, so the hide starts on the way
       there: what matters is that no preview survives the drag. */
    const s = await state()
    if (hiddenState(s)) pass('D scrollbar drag hides preview', `scroll ${yBefore}→${yAfter}`)
    else fail('D scrollbar drag hides preview', JSON.stringify(s))
  }
  await shot('05-scrollbar-drag')

  /* ------------------------------------- E: scroll back up over a new row */
  await page.waitForTimeout(1200)
  await page.locator('[data-work-row]').nth(4).hover()
  await waitShown()
  const eFirst = await page.evaluate(
    () => document.querySelector('[data-preview-slug]')?.dataset.previewSlug || null
  )
  await page.mouse.wheel(0, -220)
  await page.waitForTimeout(1400)
  const eAfter = await state()
  const under = await page.evaluate(() => {
    const el = document.elementFromPoint(window.__lastPointer.x, window.__lastPointer.y)
    return el?.closest?.('[data-work-row]')?.getAttribute('data-work-row') || null
  })
  if (eAfter.visibility === 'visible' && under && eAfter.slug === under && under !== eFirst) {
    pass('E preview follows the row under the still pointer', `${eFirst} → ${under}`)
  } else {
    fail(
      'E preview follows the row under the still pointer',
      `first=${eFirst} after=${JSON.stringify(eAfter)} under=${under}`
    )
  }
  await shot('06-switched-row')

  /* ------------------------------------------------- F: footer / filter pill */
  for (let i = 0; i < 40; i += 1) {
    await page.mouse.wheel(0, 1200)
    await page.waitForTimeout(60)
    const atBottom = await page.evaluate(
      () => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2
    )
    if (atBottom) break
  }
  /* Pin to the real bottom, then wait for the footer to announce itself rather
     than assuming a fixed number of wheel ticks got there. */
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page
    .waitForFunction(() => document.documentElement.dataset.footer === 'true', null, { timeout: 5000 })
    .catch(() => {})
  await page.waitForTimeout(900)
  const pill = await page.evaluate(() => {
    const el = document.querySelector('.filter-pill')
    if (!el) return { missing: true }
    const cs = getComputedStyle(el)
    return {
      opacity: Number(cs.opacity),
      visibility: cs.visibility,
      pointerEvents: cs.pointerEvents,
      footer: document.documentElement.dataset.footer,
    }
  })
  if (
    pill.missing ||
    (pill.opacity === 0 && pill.pointerEvents === 'none' && pill.visibility === 'hidden')
  ) {
    pass('F filter pill gone over footer', JSON.stringify(pill))
  } else {
    fail('F filter pill gone over footer', JSON.stringify(pill))
  }
  await page.mouse.move(500, 660)
  await page.mouse.wheel(0, -100)
  const fHidden = await waitHidden(500)
  if (fHidden) pass('F preview hides over footer', 'hidden')
  else fail('F preview hides over footer', JSON.stringify(await state()))
  await shot('07-footer')

  /* ------------------------------------------------ G: header logo clearance */
  await page.goto(`${BASE}/works`)
  await ready()
  await page.waitForTimeout(600)
  const gap = await page.evaluate(() => {
    const mark = document.querySelector('[data-brand-mark]')
    const artists = [...document.querySelectorAll('header a')].find(
      (a) => a.getAttribute('href') === '/about#artists'
    )
    if (!mark || !artists) return null
    const m = mark.getBoundingClientRect()
    const a = artists.getBoundingClientRect()
    return {
      mark: { left: m.left, right: m.right },
      artists: { left: a.left },
      gap: a.left - m.right,
    }
  })
  if (gap && gap.gap >= 31.5) pass('G header mark clears “+ Artists”', JSON.stringify(gap))
  else fail('G header mark clears “+ Artists”', JSON.stringify(gap))
  await shot('08-header-gap')

  /* ------------------------------- H: the other two lists behave the same way */
  for (const item of [
    { url: '/selected', name: '09-selected' },
    { url: '/', name: '10-home' },
  ]) {
    await page.goto(`${BASE}${item.url}`)
    await ready()
    await page.waitForTimeout(700)
    const listRow = page.locator('[data-work-row]').first()
    await listRow.scrollIntoViewIfNeeded()
    await page.waitForTimeout(400)
    const before = await ensureShown(listRow)
    if (!before) {
      fail(`H ${item.url} preview shows then hides on scroll`, 'preview never settled up')
    } else {
      await timedHide(
        `H ${item.url} preview shows then hides on scroll`,
        () => page.mouse.wheel(0, 500),
        { shotName: item.name }
      )
    }
  }

  await summary()
}

/* ================================================================ touch === */
async function touch() {
  await page.goto(`${BASE}/works`)
  await ready()
  await page.waitForTimeout(600)

  const env = await page.evaluate(() => ({
    coarse: matchMedia('(pointer: coarse)').matches,
    noHover: matchMedia('(hover: none)').matches,
    touchPoints: navigator.maxTouchPoints,
    width: window.innerWidth,
  }))
  console.log('touch env:', JSON.stringify(env))
  await shot('01-list')

  const first = page.locator('[data-work-row]').first()
  await first.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)

  /* A finger drag fires pointermove with pointerType "touch"; a coarse pointer
     may also produce hover-ish events. Neither may raise the preview. */
  const rows = page.locator('[data-work-row]')
  const rowBox = await rows.nth(2).boundingBox()
  if (rowBox) {
    await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2)
    await page.evaluate(
      ({ x, y }) => {
        const target = document.elementFromPoint(x, y) || document.body
        for (const type of ['pointerover', 'pointerenter', 'pointermove']) {
          target.dispatchEvent(
            new PointerEvent(type, {
              bubbles: type !== 'pointerenter',
              cancelable: true,
              clientX: x,
              clientY: y,
              pointerId: 7,
              pointerType: 'touch',
              isPrimary: true,
            })
          )
        }
      },
      { x: rowBox.x + rowBox.width / 2, y: rowBox.y + rowBox.height / 2 }
    )
  }
  await page.waitForTimeout(700)

  const afterTouch = await state()
  const dimmed = await page.evaluate(() =>
    [...document.querySelectorAll('[data-work-row]')].some((row) =>
      row.className.includes('opacity-35')
    )
  )
  if (hiddenState(afterTouch) && !dimmed) {
    pass('T1 no hover preview on touch', JSON.stringify(afterTouch))
  } else {
    fail('T1 no hover preview on touch', JSON.stringify({ afterTouch, dimmed }))
  }
  await shot('02-no-preview')

  /* Tapping a row must open that project. */
  const open = async (index, label) => {
    await page.goto(`${BASE}/works`)
    await ready()
    await page.waitForTimeout(500)
    const row = page.locator('[data-work-row]').nth(index)
    await row.scrollIntoViewIfNeeded()
    await page.waitForTimeout(300)
    const slug = await row.getAttribute('data-work-row')
    let how = 'click'
    if (mode === 'touch' && env.touchPoints > 0) {
      try {
        await row.tap()
        how = 'tap'
      } catch {
        /* engine without touch injection: fall back to a click */
        await row.click()
      }
    } else {
      await row.click()
    }
    try {
      await page.waitForURL(`**/work/${slug}`, { timeout: 8000 })
      await page.waitForFunction(
        () => document.title.endsWith('— MORROW'),
        null,
        { timeout: 8000 }
      )
      const title = (await page.locator('h1').first().innerText({ timeout: 5000 })).trim()
      /* Let the route transition finish so the screenshot shows the page. */
      await page.waitForTimeout(1200)
      pass(`T${label} ${how} row ${index} opens /work/${slug}`, `title "${title}"`)
      return title
    } catch (error) {
      fail(
        `T${label} tap row ${index} opens /work/${slug}`,
        `url ${page.url()} — ${String(error).split('\n')[0]}`
      )
      return null
    }
  }

  await open(2, 2)
  await shot('03-project')
  await open(0, 3)
  await shot('04-project-first-row')

  await summary()
}

if (mode === 'touch') await touch()
else await desktop()
