/**
 * Builds the small photo pool that cycles inside the MORROW letter windows.
 *
 *   npm run wordmark
 *
 * Sources are the studio's local Pexels-licensed photographs (see
 * public/images/CREDITS.json), already downloaded by `npm run photos`.
 * Output is a fixed 900px-wide WebP per photo in /public/images/wordmark,
 * so the wordmark never hotlinks a CDN and the pool stays tiny.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC = path.join(ROOT, 'public', 'images', 'wall')
const OUT = path.join(ROOT, 'public', 'images', 'wordmark')

/* 12 photographs: mostly portraits, a few detail shots, naturally mixed
   colour and black and white. `square` crops the detail shots. */
const POOL = [
  { file: 'portrait-01', square: false },
  { file: 'portrait-03', square: false },
  { file: 'portrait-05', square: false },
  { file: 'portrait-07', square: false },
  { file: 'portrait-08', square: false },
  { file: 'fashion-09', square: false },
  { file: 'fashion-10', square: false },
  { file: 'fashion-11', square: false },
  { file: 'fashion-12', square: false },
  { file: 'still-23', square: true },
  { file: 'still-24', square: true },
  { file: 'architecture-18', square: true },
]

await fs.mkdir(OUT, { recursive: true })

const credits = []

for (let i = 0; i < POOL.length; i += 1) {
  const { file, square } = POOL[i]
  const name = `wordmark-${String(i + 1).padStart(2, '0')}`
  const width = 900
  const height = square ? 900 : 1125
  const input = path.join(SRC, `${file}-1200.webp`)

  await sharp(input)
    .resize(width, height, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(path.join(OUT, `${name}.webp`))

  credits.push({ name: `${name}.webp`, source: `${file}-1200.webp` })
}

await fs.writeFile(
  path.join(OUT, 'CREDITS.json'),
  JSON.stringify(
    {
      licence: 'Pexels License — free for commercial use, no attribution required.',
      source: 'Derived from the studio library in /public/images/wall. See /public/images/CREDITS.json.',
      photographs: credits,
    },
    null,
    2
  )
)

console.log(`wordmark pool: ${credits.length} photos → public/images/wordmark`)
