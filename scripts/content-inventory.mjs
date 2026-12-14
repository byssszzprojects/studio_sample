/**
 * Builds content-inventory.csv from the strings actually present in the
 * source: JSX text nodes, JS string literals, HTML text and meta tags.
 *
 * Run: node scripts/content-inventory.mjs
 * Output: content-inventory.csv (project root) + a per-source count summary.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const OUT = 'content-inventory.csv'

/* Functional labels a UI needs. Anything else is treated as written content. */
const UI = [
  /^(home|works|selected|journal|about|contact|film|studio|artists|all|news|menu)$/i,
  /^(loading…?|open menu|close menu|filter work|drag|drag →|play ▶|pause ❚❚|selected frames|contents|entries)$/i,
  /^(camera|stock|process|frames|project|photographer|client|location|year|credits|prev|next|previous|write|email|hours|availability|elsewhere|based|working|languages|sitemap|social)$/i,
  /^(open|close|read|view|next|prev|previous|all works|all entries|back|back to top|send|submit|copied)$/i,
  /^(read the full entry|read →|view the project|view project|close the entry|open the issue|close the issue)$/i,
  /^(list|grid|all for selected|previous|next|contents|entries)$/i,
  /^(error \/ 404|loading|drag or scroll)$/i,
]

const isUi = (text) =>
  UI.some((re) => re.test(text.trim())) ||
  /^(instagram|are\.na|vimeo|newsletter|e-?mail|hours|location|year|client|credits|photographer|project|story|based|working|languages|social|sitemap|live|studio|contact|process|camera|stock|frames|availability|elsewhere|write)$/i.test(
    text.trim()
  )

const files = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(jsx?|json|html|md)$/.test(entry.name)) files.push(full)
  }
}
walk(path.join(ROOT, 'src'))
for (const extra of ['index.html', 'README.md']) {
  if (fs.existsSync(path.join(ROOT, extra))) files.push(path.join(ROOT, extra))
}

const rows = []
const seen = new Set()

const typeFor = (line, text) => {
  if (/alt=/.test(line)) return 'alt'
  if (/aria-label=/.test(line)) return 'label'
  if (/placeholder=/.test(line)) return 'label'
  if (/<meta|<title>/.test(line)) return 'meta'
  if (/<h[1-6]/.test(line)) return 'heading'
  if (/<button|<a /.test(line)) return 'button'
  if (/to=/.test(line)) return 'nav'
  return 'body'
}

const TAILWIND =
  /(^|\s)(h|w|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|grid|flex|text|font|border|bg|rounded|inset|translate|scale|rotate|opacity|duration|ease|sr|z|left|right|top|bottom|leading|tracking|uppercase|lowercase|items|justify|overflow|absolute|relative|fixed|sticky|block|inline|hidden|order|col|row|space|max|min|whitespace|truncate|select|pointer|will|tabular|aspect)-/
const CSS_VALUE = /^(inset|translate|rotate|scale|cubic-bezier|matrix|polygon|none|auto|hidden|visible|100%|0%|inherit|linear|ease)/
const CODEISH = /[{};=]|=>|\bconst\b|\bfunction\b|\breturn\b/

const add = (file, lineNo, raw, lineText) => {
  const text = raw.replace(/\s+/g, ' ').trim()
  if (text.length < 3) return
  if (/^(https?:|\/|\.\/|\.\.\/)/.test(text)) return
  if (!/[a-zA-Z]{2}/.test(text)) return
  if (TAILWIND.test(text)) return
  if (CSS_VALUE.test(text)) return
  if (/^\(min-width|^xMidYMid|sans-serif|ui-monospace|^\[data-|^\d+px/.test(text)) return
  if (CODEISH.test(text)) return
  if (/^[a-z0-9._#(),%\s-]+$/.test(text) && text.split(' ').every((w) => w.length < 22)) return
  if (/^(import|export|from|const|return|function|document|window|Math|Number)/.test(text)) return
  if (/^\d+$/.test(text)) return
  const key = `${file}:${lineNo}:${text}`
  if (seen.has(key)) return
  seen.add(key)
  const isDoc = file.endsWith('.md')
  rows.push({
    file: path.relative(ROOT, file).replace(/\\/g, '/'),
    line: lineNo,
    text,
    type: isDoc ? 'body' : typeFor(lineText, text),
    source: isDoc ? 'invented' : isUi(text) ? 'ui' : 'invented',
    status: isDoc ? 'review' : isUi(text) ? 'keep' : 'todo',
  })
}

const stringRe = /(['"])((?:\\.|(?!\1)[^\\]){3,}?)\1/g

for (const file of files) {
  const src = fs.readFileSync(file, 'utf8')
  const lines = src.split(/\r?\n/)
  lines.forEach((lineText, i) => {
    const lineNo = i + 1
    /* JSX text between tags. */
    for (const m of lineText.matchAll(/>\s*([^<>{}][^<>{}]*?)\s*</g)) add(file, lineNo, m[1], lineText)
    /* Quoted strings (data files, copy objects). */
    for (const m of lineText.matchAll(stringRe)) {
      const value = m[2]
      if (!/\s/.test(value)) continue
      if (/className|require|import |=>/.test(lineText) && !/['"`][A-Z][^'"`]*\s/.test(value)) continue
      add(file, lineNo, value, lineText)
    }
    /* Plain prose lines in markdown. */
    if (file.endsWith('.md') && /^[A-Za-z"“]/.test(lineText) && !lineText.startsWith('#')) {
      add(file, lineNo, lineText, lineText)
    }
  })
}

const csv = ['id,file,line,text,type,source,status']
rows.forEach((r, i) => {
  const id = `${String(i + 1).padStart(4, '0')}`
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
  csv.push([id, esc(r.file), r.line, esc(r.text), r.type, r.source, r.status].join(','))
})
fs.writeFileSync(path.join(ROOT, OUT), `${csv.join('\n')}\n`)

const counts = rows.reduce((acc, r) => {
  acc[r.source] = (acc[r.source] || 0) + 1
  return acc
}, {})
const byType = rows.reduce((acc, r) => {
  acc[r.type] = (acc[r.type] || 0) + 1
  return acc
}, {})
console.log('wrote', OUT, 'rows:', rows.length)
console.log('by source:', JSON.stringify(counts))
console.log('by type:', JSON.stringify(byType))
