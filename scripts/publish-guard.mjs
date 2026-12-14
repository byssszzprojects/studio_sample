/**
 * Refuses to publish while the site still contains sample content or TODOs.
 *
 * Demo builds may override this with ALLOW_SAMPLE=1.
 * Without it, any "sample": true flag or [TODO: ...] string fails the build.
 */
import fs from 'node:fs'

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

const allow = process.env.ALLOW_SAMPLE === '1'

console.log(`publish-guard: ${samples} sample flag(s), ${todos} TODO string(s)`)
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
process.exit(1)
