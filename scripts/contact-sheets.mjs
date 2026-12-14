import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const OUT = path.join(process.cwd(), 'screenshots', 'inventory')
fs.mkdirSync(OUT, { recursive: true })

const TILE_W = 420
const TILE_H = 540
const COLS = 4
const LABEL_H = 34

async function sheet(name, files) {
  const rows = Math.ceil(files.length / COLS)
  const width = COLS * TILE_W
  const height = rows * TILE_H
  const composites = []
  for (const [i, file] of files.entries()) {
    const x = (i % COLS) * TILE_W
    const y = Math.floor(i / COLS) * TILE_H
    const img = await sharp(file)
      .resize(TILE_W, TILE_H - LABEL_H, { fit: 'contain', background: '#ffffff' })
      .toBuffer()
    composites.push({ input: img, left: x, top: y })
    const label = path.basename(file).replace(/-800\.webp$/, '').replace(/\.webp$/, '')
    const svg = Buffer.from(
      `<svg width="${TILE_W}" height="${LABEL_H}"><rect width="100%" height="100%" fill="#111"/><text x="8" y="23" font-family="Arial" font-size="19" fill="#fff">${label}</text></svg>`
    )
    composites.push({ input: svg, left: x, top: y + TILE_H - LABEL_H })
    composites.push({
      input: Buffer.from(
        `<svg width="${TILE_W}" height="${TILE_H}"><rect x="0.5" y="0.5" width="${TILE_W - 1}" height="${TILE_H - 1}" fill="none" stroke="#999"/></svg>`
      ),
      left: x,
      top: y,
    })
  }
  await sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
    .composite(composites)
    .jpeg({ quality: 82 })
    .toFile(path.join(OUT, `${name}.jpg`))
  console.log(name, files.length)
}

const wall = (n) => path.join('public', 'images', 'wall', `wall-${n}`)
const wallFile = (n) => path.join('public', 'images', 'wall', n)

const wallNames = fs
  .readdirSync(path.join('public', 'images', 'wall'))
  .filter((f) => f.endsWith('-800.webp'))
  .sort()

const groups = {
  'wall-a': wallNames.slice(0, 12),
  'wall-b': wallNames.slice(12),
  'hero': fs
    .readdirSync(path.join('public', 'images', 'hero'))
    .filter((f) => f.endsWith('-800.webp'))
    .sort(),
  'wordmark': fs
    .readdirSync(path.join('public', 'images', 'wordmark'))
    .filter((f) => f.endsWith('.webp'))
    .sort(),
}

for (const [name, files] of Object.entries(groups)) {
  const dir = name === 'wordmark' ? 'public/images/wordmark' : name === 'hero' ? 'public/images/hero' : 'public/images/wall'
  await sheet(
    name,
    files.map((f) => path.join(dir, f))
  )
}
