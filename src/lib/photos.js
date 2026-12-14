import photos from '../data/photos.json'

export const WIDTHS = [800, 1200, 1600]

export function photoDir(photo) {
  return photo.category === 'hero' ? '/images/hero' : '/images/wall'
}

export function photoFile(photo, width, ext) {
  return `${photoDir(photo)}/${photo.file}-${width}.${ext}`
}

/** AVIF first, WebP as the fallback — both are local files, never a CDN. */
export function photoSrcSet(photo, ext) {
  return WIDTHS.map((width) => `${photoFile(photo, width, ext)} ${width}w`).join(', ')
}

export { photos }
