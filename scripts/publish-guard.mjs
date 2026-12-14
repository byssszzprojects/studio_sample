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

/**
 * Reads a flag and reports what the build environment actually provided.
 * CI runners often add spaces around the value, so normalize first.
 *
 * The gate opens on "1" only. Words such as "true" or "yes" stay closed, so a
 * stray flag in a committed .env file cannot allow a demo build.
 *
 * Set sensitive: true for secrets. The value is then never printed.
 */
function readFlag(name, { sensitive = false } = {}) {
  const raw = process.env[name]
  if (raw === undefined) return { state: 'missing', value: '', on: false, sensitive }
  const value = raw.trim().replace(/^['"]|['"]$/g, '')
  if (!value) return { state: 'empty', value: '', on: false, sensitive }
  return { state: 'set', value, on: value === '1', sensitive }
}

/** One log line that never leaks a secret value. */
function describeFlag(flag) {
  const name = flag.name
  if (flag.sensitive) {
    return `${name} is ${flag.state === 'missing' ? 'not set' : 'set'} -> ${flag.on ? 'accepted' : 'not the accepted value'}`
  }
  if (flag.state === 'missing') return `${name} is not set in this environment`
  if (flag.state === 'empty') return `${name} is set but empty`
  return `${name}="${flag.value}" -> ${flag.on ? 'accepted' : 'not the accepted value (use 1)'}`
}

const flag = readFlag('ALLOW_SAMPLE')
flag.name = 'ALLOW_SAMPLE'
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
console.log(`publish-guard: ${describeFlag(flag)}`)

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
if (flag.state !== 'set') {
  console.error(
    'publish-guard: the variable must be present when `npm run build` runs. ' +
      'For Cloudflare, add it to the build configuration (Build variables and secrets), not to runtime variables.'
  )
}
process.exit(1)
