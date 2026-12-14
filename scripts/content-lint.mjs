/**
 * Content lint.
 *
 * Reads /src/content/*.json plus every user-visible string in src/ and:
 *  - fails on banned words and AI sentence structures,
 *  - warns about em dashes, flat rhythm, repeated openers and paragraphs with
 *    no concrete detail,
 *  - lists every [TODO: ...] and every "sample": true entry,
 *  - exits non-zero when anything in the fail list is found.
 *
 * Run: npm run lint:content   (also runs before `npm run build`)
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const CONTENT_DIR = path.join(ROOT, 'src', 'content')

const BANNED_WORDS = [
  'quietly',
  'quiet',
  'deliberate',
  'crafted',
  'curated',
  'authentic',
  'timeless',
  'tapestry',
  'journey',
  'elevate',
  'unlock',
  'seamless',
  'immersive',
  'storytelling',
  'capturing moments',
  'delve',
  'testament',
  'vibrant',
  'pivotal',
  'in a world where',
]

const BANNED_STRUCTURES = [
  { re: /\bnot just\b[^.]{0,80}\bbut\b/i, label: '"not just X but Y"' },
  { re: /\brather\b[^.]{0,40}\bthan\b/i, label: '"rather X than Y"' },
  { re: /\bfrom\b[^.]{0,40}\bto\b[^.]{0,40}\bto\b/i, label: '"from X to Y to Z"' },
  { re: /\bhere'?s the thing\b/i, label: '"Here\'s the thing"' },
  { re: /\b(experts|researchers|studies|scientists)\b[^.]{0,30}\b(say|show|agree|found)\b/i, label: 'vague attribution' },
  { re: /\bwhat (most people|nobody|no one) (miss|talks about|knows)\b/i, label: 'false exclusivity' },
  { re: /\b(you|we) (might|may) (ask|wonder)\b/i, label: 'self-asked question' },
]

const findings = []
const warnings = []
const todos = []
const samples = []

const rel = (file) => path.relative(ROOT, file).replace(/\\/g, '/')

function scanText(text, file, key) {
  const where = `${rel(file)}${key ? ` › ${key}` : ''}`
  const lower = text.toLowerCase()

  for (const word of BANNED_WORDS) {
    if (new RegExp(`\\b${word.replace(/ /g, '\\s+')}\\b`, 'i').test(lower)) {
      findings.push(`${where}: banned word "${word}"`)
    }
  }
  for (const { re, label } of BANNED_STRUCTURES) {
    if (re.test(text)) findings.push(`${where}: banned structure ${label}`)
  }
  if (/—/.test(text)) warnings.push(`${where}: em dash —`)
  if (/\?\s+[A-Z]/.test(text)) warnings.push(`${where}: question answered next`)

  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
  if (sentences.length >= 3) {
    const lens = sentences.map((s) => s.split(/\s+/).length)
    const mean = lens.reduce((a, b) => a + b, 0) / lens.length
    const spread = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length)
    if (spread < 2.2) warnings.push(`${where}: ${lens.length} sentences of near-equal length`)
    const openers = sentences.map((s) => s.split(/\s+/)[0].toLowerCase())
    const repeated = openers.find((o, i) => openers.indexOf(o) !== i && openers.filter((x) => x === o).length >= 2)
    if (repeated) warnings.push(`${where}: repeated sentence opener "${repeated}"`)
  }

  const noDetail =
    sentences.length > 0 &&
    sentences.every(
      (s) =>
        s.split(/\s+/).length >= 10 &&
        !/\d/.test(s) &&
        !/\b(in|at|from|near)\b\s+[A-Z]/.test(s) &&
        !/\b(35mm|120|ISO|f\/\d)\b/i.test(s)
    )
  if (noDetail) warnings.push(`${where}: no concrete detail (name, place, date, number, gear)`)
}

function walkContent(dir, prefix = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    const key = prefix ? `${prefix}.${entry.name}` : entry.name
    if (entry.isDirectory()) walkContent(full, key)
    else if (entry.name.endsWith('.json')) {
      const data = JSON.parse(fs.readFileSync(full, 'utf8'))
      const visit = (value, at) => {
        if (typeof value === 'string') {
          if (value.startsWith('[TODO:')) {
            todos.push(`${rel(full)} › ${at || '(root)'}: ${value}`)
            return
          }
          scanText(value, full, at)
        } else if (Array.isArray(value)) {
          value.forEach((item, i) => visit(item, `${at}[${i}]`))
        } else if (value && typeof value === 'object') {
          if (value.sample === true) samples.push(`${rel(full)}${at ? ` › ${at}` : ''}`)
          for (const [k, v] of Object.entries(value)) {
            if (k === 'sample') continue
            visit(v, at ? `${at}.${k}` : k)
          }
        }
      }
      visit(data, '')
    }
  }
}

/* Source scan: only strings a reader could see. */
const TAILWIND =
  /(^|\s)(h|w|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|grid|flex|text|font|border|bg|rounded|inset|translate|scale|rotate|opacity|duration|ease|sr|z|left|right|top|bottom|leading|tracking|uppercase|lowercase|items|justify|overflow|absolute|relative|fixed|sticky|block|inline|hidden|order|col|row|space|max|min|whitespace|truncate|select|pointer|will|tabular|aspect)-/
const CODEISH = /[{};=]|=>|\bconst\b|\bfunction\b|\breturn\b|\bclassName\b/

function scanSources() {
  const files = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'content') continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.(jsx?)$/.test(entry.name)) files.push(full)
    }
  }
  walk(path.join(ROOT, 'src'))

  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
    lines.forEach((line, i) => {
      for (const m of line.matchAll(/>\s*([^<>{}][^<>{}]*?)\s*</g)) {
        const text = m[1].replace(/\s+/g, ' ').trim()
        if (text.length < 4 || CODEISH.test(text) || TAILWIND.test(text)) continue
        scanText(text, file, `line ${i + 1}`)
      }
      for (const m of line.matchAll(/(['"])((?:\\.|(?!\1)[^\\]){4,}?)\1/g)) {
        const text = m[2]
        if (!/\s/.test(text)) continue
        if (CODEISH.test(text) || TAILWIND.test(text)) continue
        if (/^(\/|https?:|#|\d)/.test(text)) continue
        scanText(text, file, `line ${i + 1}`)
      }
    })
  }
}

walkContent(CONTENT_DIR)
scanSources()

/* Sample records live in the data layer, not only in content JSON. */
for (const file of ['src/data/projects.js', 'src/data/journal.js']) {
  const full = path.join(ROOT, file)
  if (!fs.existsSync(full)) continue
  const text = fs.readFileSync(full, 'utf8')
  const count = (text.match(/sample:\s*true/g) || []).length
  for (let i = 0; i < count; i += 1) samples.push(`${file} (sample: true #${i + 1})`)
}

/* Report. */
console.log(`content-lint: ${todos.length} TODO(s), ${samples.length} sample entr(ies)`)

if (todos.length) {
  console.log('\nTODOs to fill from the owner:')
  for (const t of todos) console.log(`  TODO ${t}`)
}

if (samples.length) {
  console.log('\nSample content (layout only):')
  for (const s of samples) console.log(`  ${s}`)
}

if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`)
  for (const w of warnings.slice(0, 40)) console.log(`  warn ${w}`)
}

if (findings.length) {
  console.log(`\nErrors (${findings.length}):`)
  for (const f of findings) console.log(`  error ${f}`)
  console.log('\ncontent-lint: FAILED')
  process.exit(1)
}

console.log('\ncontent-lint: passed')
