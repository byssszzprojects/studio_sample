/**
 * Refuses to publish while the site still contains sample content or TODOs.
 *
 * Demo builds may override this with ALLOW_SAMPLE=1.
 * Without it, any "sample": true flag or [TODO: ...] string fails the build.
 *
 * The flag is read from process.env, so it must exist in the environment of
 * `npm run build` (CI build variables), not in the runtime environment of the
 * deployed site.
 */
import fs from 'node:fs'

/* Values that turn the flag on. Anything else keeps the guard closed. */
const TRUTHY = ['1', 'true', 'yes', 'on']

/**
 * Reads a flag and reports what the build environment actually provided.
 * CI runners often add spaces, quotes or a different case, so normalize first.
 */
function readFlag(name) {
  const raw = process.env[name]
  if (raw === undefined) return { state: 'missing', value: '', on: false }
  const value = raw.trim().replace(/^['"]|['"]$/g, '').toLowerCase()
  if (!value) return { state: 'empty', value: '', on: false }
  return { state: 'set', value, on: TRUTHY.includes(value) }
}

const flag = readFlag('ALLOW_SAMPLE')
const allow = flag.on

const dir = 'src/content'
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'))

let todos = 0
let samples = 0
const perFile = []

for (const file of files) {
  const text = fs.readFileSync(`${dir}/${file}`, 'utf8')
  const todoCount = (text.match(/\[TODO:/g) || []).length
  const sampleCount = (text.match(/"sample":\s*true/g) || []).length
  todos += todoCount
  samples += sampleCount
  if (todoCount || sampleCount) perFile.push(`  ${dir}/${file}: ${todoCount} TODO, ${sampleCount} sample`)
}

console.log(`publish-guard: ${samples} sample flag(s), ${todos} TODO string(s)`)

if (flag.state === 'missing') {
  console.log('publish-guard: ALLOW_SAMPLE is not set in this environment')
} else if (flag.state === 'empty') {
  console.log('publish-guard: ALLOW_SAMPLE is set but empty')
} else {
  console.log(`publish-guard: ALLOW_SAMPLE="${flag.value}" -> ${allow ? 'accepted' : 'not a truthy value'}`)
}

for (const line of perFile) console.log(line)

if (!samples && !todos) {
  console.log('publish-guard: no sample content or TODOs, safe to publish')
  process.exit(0)
}

if (allow) {
  console.log('publish-guard: ALLOW_SAMPLE=1, sample content allowed for this demo build')
  process.exit(0)
}

console.error('publish-guard: blocked. Replace the sample content, or set ALLOW_SAMPLE=1 for a demo build.')
if (flag.state === 'missing') {
  console.error(
    'publish-guard: the variable must be present when `npm run build` runs. ' +
      'For Cloudflare, add it to the build configuration (Build variables and secrets), not to runtime variables.'
  )
}
process.exit(1)
