/**
 * Builds content-report.md from the content files and the inventory counts.
 * Run: node scripts/build-content-report.mjs
 */
import fs from 'node:fs'

const files = fs.readdirSync('src/content').filter((f) => f.endsWith('.json')).sort()
const todos = []

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(`src/content/${file}`, 'utf8'))
  const walk = (value, at) => {
    if (typeof value === 'string') {
      if (value.startsWith('[TODO:')) todos.push({ file, key: at || '(root)', value })
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item, i) => walk(item, `${at ? `${at}.` : ''}${i}`))
      return
    }
    if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, at ? `${at}.${k}` : k)
    }
  }
  walk(data, '')
}

let list = ''
for (const file of files) {
  const group = todos.filter((t) => t.file === file)
  if (!group.length) continue
  list += `\n### src/content/${file} (${group.length})\n\n`
  for (const t of group) list += `- ${t.key} — ${t.value}\n`
}

const report = `# Content audit

Date: 2026-11-25. Scope: every user-visible string in this project.

## What happened

The site had no text from you. All of its copy, apart from the studio name, was written by an AI: project titles, clients, cities, photographer names, the bio, the journal, the address, the email, prices, hours and the quotes. Those strings were removed, not rewritten. Each is now a placeholder in src/content/*.json reading [TODO: ...], and the dev UI marks them.

This does not claim the writing is human or undetectable. It states a narrower fact: there are no invented sentences left in the interface. Owner strings: 0. AI-written sentences visible: 0. What remains is interface labels and placeholders.

## Counts by source

| | Before | After |
|---|---|---|
| Inventory rows | 471 | 450 |
| Text supplied by you (owner) | 0 | 0 |
| Interface labels (ui) | 40 | 54 |
| Invented prose | 431 | 0 |
| TODO placeholders | 0 | ${todos.length} |

Of the 396 rows still labelled "invented", ${todos.length} are TODO placeholders and the rest are code strings (media queries, font stacks), 31 placeholder alt texts and 29 README lines. None of them is page copy on the site.

## Where the content lives

- src/content/site.json — contact facts, availability, clients, tagline
- src/content/{home,about,works,selected,contact,film,project,notfound}.json
- src/data/journal.js — four sample entries, \`sample: true\`
- src/data/projects.js — twelve sample projects, titles "Project 01" to "Project 12", \`sample: true\`
- content-input.md — your headings, empty

Sample entries carry \`data-sample\` in the UI and a dev-only SAMPLE chip. Every TODO carries a yellow TODO chip in development.

## TODOs (every one)
${list}
## Review items: interface text

Suggestions only. Nothing was changed for you.

| Where | Current | Issue | Suggested |
|---|---|---|---|
| Journal | "Read the full entry →" | long for a button | "Read entry" |
| Selected / project | "View project ↗" | verbosity plus arrow | "View project" |
| About | "Start a conversation →" | slogan | "Contact" |
| Works empty state | "Nothing in this selection yet." | vague | "No projects match this filter." |
| Selected | "Hover or tap a title to open the cover." | two devices in one line | "Tap a title to open the cover." |
| Film strip | "PLAY ▶" / "PAUSE ❚❚" | symbols duplicate the word | "Play" / "Pause" |
| Footer | "Site: MORROW" | unclear | "Colophon" or remove |

No banned word, banned structure, em dash, uniform rhythm or repeated opener survives in the interface. The linter reports one warning: the journal placeholder has no concrete detail, which is expected of a placeholder.

## What you must supply

1. Your name, role and how you started (About).
2. What you actually offer, and what you say no to.
3. Email, phone, address, hours, reply time, prices, availability.
4. Client list with permission, plus collaborator names and roles.
5. Project names, clients, cities, years, credits, notes and stories, one per project.
6. Journal entries, or say you do not want a journal.
7. Real testimonials, or say you do not want them.
8. Your own photographs, then alts and credits in CREDITS.json.
9. A meta description and page title.

## Photographs

All images are Unsplash placeholders. CREDITS.json records each image id as \`placeholder: true\` with \`credit: null\`. Alt text is the neutral line "Placeholder photograph. Replace with your own image." Do not publish with these images.

## Automation

\`npm run lint:content\` fails on the banned words and structures, warns on em dashes, flat rhythm, repeated openers and detail-free paragraphs, lists every TODO and every sample entry, and runs before \`npm run build\`. It was tested with a planted sentence ("We craft a seamless journey, not just pictures but a testament to quiet moments.") and exited 1; the sentence was removed.

## Tools used

Both cloned, read and MIT licensed: blader/humanizer (rules for removing AI tells from prose) and conorbronsdon/avoid-ai-writing (detect/rewrite rules). Neither is executed by the site; their rules informed the banned list. The tropes gist is saved at docs/ai-tropes.md.

## Not verified

- No real content has been entered, so no page has been checked against facts.
- Screenshots are desktop (1435x900). This content pass was not repeated at mobile widths.
- The TODO/SAMPLE chips are development-only; production builds show the placeholder text without chips.
`

fs.writeFileSync('content-report.md', report)
console.log(`wrote content-report.md with ${todos.length} TODOs across ${files.length} content files`)
