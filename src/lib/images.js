const U = 'https://images.unsplash.com/photo-'

/**
 * A source is "direct" when it is already a full URL or a path inside /public.
 * Direct sources bypass the Unsplash transform and srcset helpers, which makes
 * it easy to drop in your own photographs without touching component code.
 */
export function isDirectSource(id = '') {
  return /^(https?:)?\/\//.test(id) || id.startsWith('/') || id.startsWith('data:')
}

export function imageUrl(id, width = 1200, quality = 80) {
  if (isDirectSource(id)) return id
  return `${U}${id}?auto=format&fit=crop&w=${width}&q=${quality}`
}

export function imageSrcSet(id, widths = [480, 800, 1200, 1600], quality = 80) {
  if (isDirectSource(id)) return undefined
  return widths.map((w) => `${imageUrl(id, w, quality)} ${w}w`).join(', ')
}

export function lowResUrl(id) {
  if (isDirectSource(id)) return undefined
  return `${U}${id}?auto=format&fit=crop&w=32&q=25`
}

export function fallbackUrl(id, ratio = '4/5', width = 1200) {
  const seed = id.replace(/[^a-z0-9]/gi, '').slice(-8)
  const [w, h] = ratio.split('/').map(Number)
  const height = Math.round((width * h) / w)
  return `https://picsum.photos/seed/morrow${seed}/${width}/${height}`
}

export const ratioClasses = {
  '4/5': 'aspect-[4/5]',
  '3/2': 'aspect-[3/2]',
  '3/4': 'aspect-[3/4]',
  '1/1': 'aspect-square',
  '2/3': 'aspect-[2/3]',
  '16/9': 'aspect-video',
}
