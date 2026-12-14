/**
 * Builds the local photo library used by the hero prints, the statement and the
 * image wall. Everything is downloaded from Pexels (Pexels License: free for
 * commercial use, no attribution required), cropped to a fixed set of editorial
 * ratios, and written as AVIF + WebP at 800 / 1200 / 1600 px wide.
 *
 *   npm run photos
 *
 * Output:
 *   public/images/wall/*.avif|webp    24 wall photographs
 *   public/images/hero/*.avif|webp     7 hero contact-sheet prints
 *   public/images/CREDITS.json         photographer / source / licence per photo
 *   src/data/photos.json               dimensions + alt text for the components
 *
 * Run it only when adding or replacing photographs: the generated files are
 * committed so the site never hotlinks an image CDN.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const PUBLIC = path.join(ROOT, 'public')
const WALL_DIR = path.join(PUBLIC, 'images', 'wall')
const HERO_DIR = path.join(PUBLIC, 'images', 'hero')
const WIDTHS = [800, 1200, 1600]
const RATIOS = ['2/3', '3/4', '4/5', '1/1', '3/2']
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'

/** Query plan: reads as 8 portraits, 4 fashion, 3 street, 3 interiors, 3 travel, 3 still life. */
const WALL_QUERIES = [
  { category: 'portrait', query: 'black and white portrait', want: 3 },
  { category: 'portrait', query: 'portrait film photography', want: 3 },
  { category: 'portrait', query: 'woman portrait natural light', want: 2 },
  { category: 'fashion', query: 'fashion editorial', want: 2 },
  { category: 'fashion', query: 'fashion model studio', want: 2 },
  { category: 'street', query: 'street photography film', want: 3 },
  { category: 'architecture', query: 'minimal interior architecture', want: 2 },
  { category: 'architecture', query: 'concrete architecture', want: 1 },
  { category: 'travel', query: 'coast landscape film', want: 3 },
  { category: 'still', query: 'still life photography', want: 2 },
  { category: 'still', query: 'objects still life studio', want: 1 },
]

const HERO_QUERIES = [
  { category: 'hero', query: 'portrait studio light', want: 4 },
  { category: 'hero', query: 'editorial portrait', want: 3 },
]

const PAGE_URL = (slug, id) => `https://www.pexels.com/photo/${slug}-${id}/`

function asRatio(value) {
  const [w, h] = value.split('/').map(Number)
  return w / h
}

function nearestRatio(width, height) {
  const aspect = width / height
  return RATIOS.reduce((best, ratio) =>
    Math.abs(asRatio(ratio) - aspect) < Math.abs(asRatio(best) - aspect) ? ratio : best
  )
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/* Pexels rejects Node's fetch fingerprint, so requests go through curl. */
function curl(url) {
  return execFileSync('curl', ['-sL', '-m', '45', '-H', `User-Agent: ${UA}`, url], {
    maxBuffer: 60 * 1024 * 1024,
  })
}

const CACHE_DIR = path.join(ROOT, '.tmp', 'pexels')

/** Search pages are cached and retried: Pexels throttles bursts of requests. */
async function fetchText(url) {
  await fs.mkdir(CACHE_DIR, { recursive: true })
  const cacheFile = path.join(CACHE_DIR, `${Buffer.from(url).toString('base64url')}.html`)
  try {
    const cached = await fs.readFile(cacheFile, 'utf8')
    if (cached.includes('__NEXT_DATA__')) return cached
  } catch {
    /* not cached yet */
  }

  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const body = curl(url).toString('utf8')
    if (body.includes('__NEXT_DATA__')) {
      await fs.writeFile(cacheFile, body)
      return body
    }
    process.stdout.write(`  retry ${attempt}/6 ${decodeURIComponent(url)}\n`)
    await sleep(attempt * 3000)
  }
  throw new Error(`Blocked or empty: ${url}`)
}

async function search(query, page = 1) {
  const url = `https://www.pexels.com/search/${encodeURIComponent(query)}/?page=${page}`
  const html = await fetchText(url)
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!match) throw new Error(`No photo data for “${query}”`)
  const data = JSON.parse(match[1])
  return data.props.pageProps.initialData.data.map((entry) => entry.attributes)
}

async function download(url) {
  const buffer = curl(url)
  if (buffer.length < 4096) throw new Error(`Truncated image: ${url}`)
  return buffer
}

async function writePhoto({ photo, index, category, dir, prefix, wantedRatios }) {
  const ratio = wantedRatios[index % wantedRatios.length]
  const [rw, rh] = ratio.split('/').map(Number)
  const source = await download(
    `https://images.pexels.com/photos/${photo.id}/pexels-photo-${photo.id}.jpeg?auto=compress&cs=tinysrgb&w=2000`
  )
  const base = `${prefix}-${String(index + 1).padStart(2, '0')}`
  const widths = {}

  for (const width of WIDTHS) {
    const height = Math.round((width * rh) / rw)
    const pipeline = sharp(source).resize(width, height, {
      fit: 'cover',
      position: category === 'portrait' || category === 'hero' ? 'top' : 'centre',
    })
    await pipeline
      .clone()
      .avif({ quality: 52, effort: 4 })
      .toFile(path.join(dir, `${base}-${width}.avif`))
    await pipeline
      .clone()
      .webp({ quality: 78 })
      .toFile(path.join(dir, `${base}-${width}.webp`))
    widths[width] = { width, height }
  }

  const biggest = widths[WIDTHS[WIDTHS.length - 1]]
  const photographer = [photo.user?.first_name, photo.user?.last_name].filter(Boolean).join(' ')

  return {
    record: {
      file: base,
      category,
      alt: (photo.alt || photo.description || photo.title || 'Morrow studio photograph').trim(),
      ratio,
      width: biggest.width,
      height: biggest.height,
      widths,
    },
    credit: {
      file: base,
      files: WIDTHS.flatMap((width) => [`${base}-${width}.webp`, `${base}-${width}.avif`]),
      photographer: photographer || photo.user?.username || 'Pexels contributor',
      source: 'Pexels',
      originalUrl: PAGE_URL(photo.slug, photo.id),
      imageUrl: `https://images.pexels.com/photos/${photo.id}/pexels-photo-${photo.id}.jpeg`,
      licence: 'Pexels License — free for commercial use, no attribution required',
    },
  }
}

async function collect(plan, skipIds) {
  const picked = []
  for (const entry of plan) {
    const results = await search(entry.query)
    await sleep(900)
    let taken = 0
    for (const photo of results) {
      if (taken >= entry.want) break
      if (!photo?.id || skipIds.has(String(photo.id))) continue
      if (!photo.image?.download_link) continue
      skipIds.add(String(photo.id))
      picked.push({ photo, category: entry.category })
      taken += 1
    }
    if (taken < entry.want) {
      throw new Error(`Only found ${taken}/${entry.want} for “${entry.query}”`)
    }
  }
  return picked
}

const RATIOS_BY_CATEGORY = {
  portrait: ['4/5', '2/3', '3/4'],
  fashion: ['4/5', '2/3'],
  street: ['3/2', '4/5'],
  architecture: ['3/2', '4/5'],
  travel: ['3/2', '2/3'],
  still: ['1/1', '4/5'],
}

async function main() {
  await fs.mkdir(WALL_DIR, { recursive: true })
  await fs.mkdir(HERO_DIR, { recursive: true })

  const used = new Set()
  const wallPicks = await collect(WALL_QUERIES, used)
  const heroPicks = await collect(HERO_QUERIES, used)

  const credits = []
  const wall = []
  const hero = []

  for (let i = 0; i < wallPicks.length; i += 1) {
    const { photo, category } = wallPicks[i]
    const allowed = RATIOS_BY_CATEGORY[category] || [nearestRatio(photo.width, photo.height)]
    const chosen = allowed[i % allowed.length]
    const { record, credit } = await writePhoto({
      photo,
      index: i,
      category,
      dir: WALL_DIR,
      prefix: category,
      wantedRatios: [chosen],
    })
    wall.push({ ...record, category })
    credits.push(credit)
    process.stdout.write(`wall ${i + 1}/${wallPicks.length} ${record.file}\n`)
  }

  for (let i = 0; i < heroPicks.length; i += 1) {
    const { photo } = heroPicks[i]
    const { record, credit } = await writePhoto({
      photo,
      index: i,
      category: 'hero',
      dir: HERO_DIR,
      prefix: 'print',
      wantedRatios: ['4/5'],
    })
    hero.push({ ...record, frame: ['12A', '13', '13A', '14', '14A', '15', '15A'][i] })
    credits.push(credit)
    process.stdout.write(`hero ${i + 1}/${heroPicks.length} ${record.file}\n`)
  }

  await fs.writeFile(
    path.join(PUBLIC, 'images', 'CREDITS.json'),
    `${JSON.stringify(
      {
        note: 'Replace all placeholder photos with the studio’s own work before launch.',
        licence: 'Pexels License — free for commercial use, no attribution required.',
        photographs: credits,
      },
      null,
      2
    )}\n`
  )

  await fs.writeFile(
    path.join(ROOT, 'src', 'data', 'photos.json'),
    `${JSON.stringify({ wall, hero }, null, 2)}\n`
  )

  console.log(`\n${credits.length} photographs · ${credits.length * WIDTHS.length * 2} files`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
