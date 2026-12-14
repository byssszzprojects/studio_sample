import projectContent from '../content/projects.json'
import photos from './photos.json'
import { photoFile } from '../lib/photos'

/**
 * PROJECTS.
 *
 * `/src/content/projects.json` is the single source of truth for every title
 * and caption on the site. Each entry names one file in /public/images/wall,
 * and the title and caption describe only what is visible in that file.
 *
 * Client, city, location, year and detail remain "[TODO]" until the owner
 * supplies them. Nothing here invents a job, a client or a story.
 */
const wallByFile = new Map(photos.wall.map((photo) => [photo.file, photo]))

const typeLabel = (type) => type.charAt(0).toUpperCase() + type.slice(1)

export const projects = projectContent.projects.map((entry, i) => {
  const number = String(i + 1).padStart(2, '0')
  const photo = wallByFile.get(entry.file)
  const cover = photo ? photoFile(photo, 1200, 'webp') : ''
  const ratio = photo?.ratio || '4/5'

  return {
    ...entry,
    id: number,
    slug: `project-${number}`,
    category: typeLabel(entry.type),
    cover,
    coverRatio: ratio,
    images: [{ id: cover, ratio, alt: entry.caption }],
    frameCount: 1,
    photographer: '[TODO]',
    credits: [['Photography', '[TODO]']],
    note: entry.detail,
    summary: entry.caption,
    sample: true,
    featured: i < 8,
  }
})

export const featuredProjects = projects.filter((project) => project.featured)

/* Only categories that are visible in the photograph. No format words. */
const TAG_ORDER = [
  'Portrait',
  'Fashion',
  'Street',
  'Architecture',
  'Landscape',
  'Still life',
  'Studio',
]
export const allTags = TAG_ORDER.filter((tag) =>
  projects.some((project) => project.tags.includes(tag))
)

export function getProject(slug) {
  return projects.find((project) => project.slug === slug)
}

export function getAdjacent(slug) {
  const i = projects.findIndex((project) => project.slug === slug)
  if (i === -1) return { prev: null, next: null }
  return {
    prev: projects[(i - 1 + projects.length) % projects.length],
    next: projects[(i + 1) % projects.length],
  }
}

/** In Motion uses the same cover and the same title as Selected Works. */
export const homeStrip = projects.map((project) => ({
  slug: project.slug,
  id: project.cover,
  ratio: project.coverRatio,
  alt: project.caption,
  caption: project.title,
  meta: project.type.toUpperCase(),
}))

/** The 35mm strip on the Film page, built from the same local files. */
export const filmFrames = projects
  .filter((_, i) => i % 2 === 0)
  .slice(0, 12)
  .map((project, i) => {
    const photo = wallByFile.get(project.file)
    return {
      id: photo ? photoFile(photo, 800, 'webp') : project.cover,
      number: String(46 + Math.floor(i / 2)),
      alt: project.caption,
    }
  })
