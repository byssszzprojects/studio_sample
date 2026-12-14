import { projects } from './projects'
import photos from './photos.json'

/**
 * The wall and the hero orbit.
 *
 * Every tile is one wall photograph and one project from
 * `/src/content/projects.json`. The hover caption is that project's title, so
 * the wall, Selected Works, In Motion and the hero readout always agree.
 */
const projectByFile = new Map(projects.map((project) => [project.file, project]))

export const wallTiles = photos.wall
  .map((photo) => {
    const project = projectByFile.get(photo.file)
    return {
      ...photo,
      slug: project?.slug || '',
      title: project?.title || '',
      caption: project?.title || '',
    }
  })
  .filter((tile) => tile.slug)

/**
 * No spare image is swapped in on decode failure: a spare would put a
 * different photograph under this tile's title.
 */
export const wallSpares = []

/** The nine wall frames that travel around the wordmark, in project order. */
export const orbitPortraits = projects.slice(0, 9).map((project) => {
  const photo = photos.wall.find((item) => item.file === project.file)
  return {
    ...photo,
    slug: project.slug,
    title: project.title,
    city: project.city,
    year: project.year,
    type: project.type,
  }
})
