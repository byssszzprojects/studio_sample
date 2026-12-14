import journalContent from '../content/journal.json'
import { projects } from './projects'

/**
 * JOURNAL.
 *
 * One entry per photo group. The title and the sentence are read from
 * `/src/content/projects.json`, so a journal cover always carries the same
 * title and caption as its project. The body stays a TODO for the owner.
 */
const byFile = new Map(projects.map((project) => [project.file, project]))

const coverProject = byFile.get(journalContent.issue.coverFile) || projects[0]

export const issue = {
  ...journalContent.issue,
  cover: coverProject.cover,
  coverAlt: coverProject.caption,
  sample: true,
}

export const entries = journalContent.groups.map((group, i) => {
  const project = byFile.get(group.cover) || projects[i % projects.length]
  return {
    slug: `journal-${String(i + 1).padStart(2, '0')}`,
    number: String(i + 1).padStart(2, '0'),
    label: group.label,
    title: project.title,
    type: project.category,
    excerpt: project.caption,
    image: project.cover,
    alt: project.caption,
    body: ['[TODO: written by owner]'],
    projectSlug: project.slug,
    sample: true,
  }
})

export const contents = entries.map((entry) => ({
  number: entry.number,
  title: entry.title,
  label: entry.label,
  page: '',
}))
