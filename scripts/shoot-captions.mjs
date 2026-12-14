import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { chromium } from 'playwright'

const BASE = 'http://127.0.0.1:5199'
const OUT = path.join(process.cwd(), 'screenshots', 'captions')
fs.mkdirSync(OUT, { recursive: true })

/* One photograph from each visible category. */
const PICKS = [
  { slug: 'project-01', file: 'portrait-01.webp', label: 'Portrait' },
  { slug: 'project-09', file: 'fashion-09.webp', label: 'Fashion' },
  { slug: 'project-13', file: 'street-13.webp', label: 'Street' },
  { slug: 'project-16', file: 'architecture-16.webp', label: 'Architecture' },
  { slug: 'project-19', file: 'travel-19.webp', label: 'Landscape' },
  { slug: 'project-22', file: 'still-22.webp', label: 'Still life' },
]

const CELL_W = 1240
const CELL_H = 592
const PAD = 24
const PHOTO_W = 400
const PHOTO_H = 520
const PHOTO_Y = 48
const TEXT_X = PAD + PHOTO_W + 28
const TEXT_W = CELL_W - TEXT_X - PAD

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1436, height: 1200 } })

const cells = []

for (const pick of PICKS) {
  await page.goto(`${BASE}/work/${pick.slug}`)
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 30000,
  })
  await page.waitForFunction(
    () => {
      const img = document.querySelector('[data-project-cover] img')
      return img && img.complete && img.naturalWidth > 0
    },
    null,
    { timeout: 20000 }
  )
  await page.waitForTimeout(900)

  const photo = await page.locator('[data-project-cover] img').screenshot()
  const heading = await page.locator('[data-project-heading]').screenshot()
  const label = await page.locator('[data-project-caption-label]').screenshot()
  const sentence = await page.locator('[data-project-caption-text]').screenshot()
  const detail = await page.locator('[data-project-caption-detail]').screenshot()

  const photoBuf = await sharp(photo)
    .resize(PHOTO_W, PHOTO_H, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer()

  const headingBuf = await sharp(heading).resize({ width: TEXT_W }).png().toBuffer()
  const headingH = (await sharp(headingBuf).metadata()).height
  const labelBuf = await sharp(label).png().toBuffer()
  const labelH = (await sharp(labelBuf).metadata()).height
  const sentenceBuf = await sharp(sentence).png().toBuffer()
  const sentenceH = (await sharp(sentenceBuf).metadata()).height
  const detailBuf = await sharp(detail).png().toBuffer()
  const detailH = (await sharp(detailBuf).metadata()).height

  const rightH = headingH + 12 + labelH + 8 + sentenceH + 10 + detailH
  const rightY = Math.round(PHOTO_Y + (PHOTO_H - rightH) / 2)

  const tag = Buffer.from(
    `<svg width="${CELL_W}" height="30" xmlns="http://www.w3.org/2000/svg">` +
      `<text x="${PAD}" y="20" font-family="JetBrains Mono, monospace" font-size="13" fill="#777">` +
      `${pick.file} · ${pick.label}` +
      `</text></svg>`
  )

  const cell = await sharp({
    create: { width: CELL_W, height: CELL_H, channels: 3, background: '#F3F2F0' },
  })
    .composite([
      { input: tag, top: 0, left: 0 },
      { input: photoBuf, top: PHOTO_Y, left: PAD },
      { input: headingBuf, top: rightY, left: TEXT_X },
      { input: labelBuf, top: rightY + headingH + 12, left: TEXT_X },
      { input: sentenceBuf, top: rightY + headingH + 12 + labelH + 8, left: TEXT_X },
      {
        input: detailBuf,
        top: rightY + headingH + 12 + labelH + 8 + sentenceH + 10,
        left: TEXT_X,
      },
    ])
    .png()
    .toBuffer()

  const cellFile = path.join(OUT, `caption-${pick.file.replace('.webp', '')}.png`)
  await fs.promises.writeFile(cellFile, cell)
  cells.push({ ...pick, cell, cellFile })
  console.log('cell', cellFile)
}

await browser.close()

const GAP = 24
const sheetW = PAD * 2 + CELL_W * 2 + GAP
const sheetH = PAD * 2 + CELL_H * 3 + GAP * 2

const sheet = await sharp({
  create: { width: sheetW, height: sheetH, channels: 3, background: '#FFFFFF' },
})
  .composite(
    cells.map((cell, i) => ({
      input: cell.cell,
      left: PAD + (i % 2) * (CELL_W + GAP),
      top: PAD + Math.floor(i / 2) * (CELL_H + GAP),
    }))
  )
  .png()
  .toBuffer()

const sheetFile = path.join(OUT, 'caption-sheet.png')
await fs.promises.writeFile(sheetFile, sheet)
console.log('sheet', sheetFile)
