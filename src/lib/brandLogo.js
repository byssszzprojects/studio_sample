/**
 * One variable decides the whole brand handover:
 *
 *   hero    the big photo-wordmark owns the brand; no small mark is rendered
 *   flying  the wordmark is travelling to the corner; still no small mark
 *   docked  the wordmark has landed; the small mark is rendered in its place
 *
 * The landing spot is the always-present, empty #brand-slot, so the hero can
 * measure exactly where the small mark will sit at any screen size.
 */

export const BRAND = { HERO: 'hero', FLYING: 'flying', DOCKED: 'docked' }

/* Home starts with its hero wordmark; inner pages set docked on mount. */
let state = BRAND.HERO
const listeners = new Set()

export function setBrandState(next) {
  if (next !== BRAND.HERO && next !== BRAND.FLYING && next !== BRAND.DOCKED) return
  if (next === state) return
  state = next
  listeners.forEach((fn) => fn(state))
}

export function getBrandState() {
  return state
}

export function subscribeBrandState(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

let canvas = null

/**
 * Measure the slot and publish its width (and --brand-w for the header).
 * Returns the mark's real ink box — cap height, not the line box — so the
 * hero wordmark can land on the exact pixels the small mark occupies.
 */
export function brandMetrics() {
  if (typeof window === 'undefined') return null
  const slot = document.getElementById('brand-slot')
  if (!slot) return null

  const cs = window.getComputedStyle(slot)
  const size = parseFloat(cs.fontSize) || 28
  const lineHeight = parseFloat(cs.lineHeight) || size

  let cap = size * 0.727
  let ascent = size * 0.969
  let descent = size * 0.242
  let width = 0

  try {
    canvas = canvas || document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing
    const m = ctx.measureText('MAREK')
    if (m.actualBoundingBoxAscent > 0) {
      cap = m.actualBoundingBoxAscent
      ascent = m.fontBoundingBoxAscent || ascent
      descent = m.fontBoundingBoxDescent || descent
    }
    if (m.width > 0) width = m.width
  } catch {
    /* keep the estimates */
  }

  if (!width) width = parseFloat(slot.style.width) || size * 4.4

  /* The slot has no text: its width is the word's width. */
  slot.style.width = `${width}px`
  /* Round up with a pixel of slack: canvas and layout can differ by a
     fraction, and the header needs a real 32px gap past the mark. */
  document.documentElement.style.setProperty('--brand-w', `${Math.ceil(width) + 1}px`)

  const rect = slot.getBoundingClientRect()
  const halfLeading = (lineHeight - (ascent + descent)) / 2
  const baseline = rect.top + halfLeading + ascent

  return {
    left: rect.left,
    top: baseline - cap,
    baseline,
    width,
    height: cap,
  }
}
