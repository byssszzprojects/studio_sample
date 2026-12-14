import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from '../lib/motion'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import { pointer, subscribePointer } from '../lib/pointer'
import { fadePreview, previewFading } from '../lib/previewFade'

const HIDDEN = { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }

/**
 * The floating preview that trails the pointer over a work list.
 *
 * It never unmounts: hiding fades it out (opacity + clip-path over 0.25s) and
 * only then sets visibility:hidden, so a late "show" can never be overwritten
 * by an earlier "hide" tween.
 */
export default function CursorPreview({ show, slug, width = 560, className = '', children }) {
  const rootRef = useRef(null)
  const followRef = useRef(null)
  const innerRef = useRef(null)
  const quick = useRef(null)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    const el = followRef.current
    if (!el || reduced) return undefined
    quick.current = {
      x: gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3' }),
    }
    return () => {
      quick.current = null
      gsap.killTweensOf(el)
    }
  }, [reduced])

  /* Follow the pointer while the preview is up. */
  useEffect(() => {
    if (!show) return undefined

    const place = (x, y) => {
      const el = followRef.current
      if (!el) return
      const w = el.offsetWidth
      const h = el.offsetHeight
      const safeBottom = 96
      const nextX = Math.min(Math.max(x + 26, 16), window.innerWidth - w - 16)
      let nextY = y + 20
      if (nextY + h > window.innerHeight - safeBottom) nextY = y - h / 2
      nextY = Math.min(Math.max(nextY, 16), window.innerHeight - h - safeBottom)
      if (quick.current) {
        quick.current.x(nextX)
        quick.current.y(nextY)
      } else {
        gsap.set(el, { x: nextX, y: nextY })
      }
    }

    if (pointer.seen) place(pointer.x, pointer.y)
    return subscribePointer((event) => place(event.clientX, event.clientY))
  }, [show, reduced])

  /* Show: reverse the fade. Hide: fade out first, then stop being painted.
     A hide may already be running from the list controller (it fires on the
     scroll event itself), in which case leave that tween alone. */
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (!show && previewFading()) return
    fadePreview(el, show, reduced)
  }, [show, reduced])

  useEffect(
    () => () => {
      if (rootRef.current) gsap.killTweensOf(rootRef.current)
    },
    []
  )

  /* A different row under the pointer wipes the picture in from the bottom. */
  useEffect(() => {
    const el = innerRef.current
    if (!el || reduced || !show) return
    gsap.fromTo(
      el,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'power3.out', overwrite: true }
    )
  }, [slug, show, reduced])

  return (
    <div
      aria-hidden="true"
      style={{ width }}
      className="pointer-events-none fixed left-0 top-0 z-30"
    >
      {/* The clip lives on this element, inside the transform, so the box that
          gets clipped travels with the pointer instead of staying at 0,0. */}
      <div ref={followRef} className="will-change-transform">
        <div
          ref={rootRef}
          data-cursor-preview
          data-preview-slug={slug || ''}
          style={{ ...HIDDEN, visibility: 'hidden' }}
        >
          <div className="grid">
            <div ref={innerRef} className={`[grid-area:1/1] ${className}`}>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
