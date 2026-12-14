import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import {
  brandMetrics,
  getBrandState,
  setBrandState,
  subscribeBrandState,
} from '../lib/brandLogo'

/**
 * The landing spot plus the small MAREK that occupies it.
 *
 * The slot is always in the page and always empty: it is only measured. The
 * mark itself is conditionally rendered — it does not exist in the DOM until
 * brandState is "docked" (or on any inner page).
 */
export default function BrandMark() {
  const anchorRef = useRef(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { lenis } = useSmoothScroll()
  const state = useSyncExternalStore(subscribeBrandState, getBrandState, getBrandState)

  /* Every route change re-seeds the state: only "/" starts in the hero, all
     inner pages start docked. The hero then refines it from scroll progress. */
  useLayoutEffect(() => {
    setBrandState(pathname === '/' ? 'hero' : 'docked')
  }, [pathname])

  /* On "/" the mark must not exist before the wordmark has docked (0.6). */
  const docked = pathname !== '/' || state === 'docked'

  /* Keep the slot and --brand-w exact through fonts and resizes. */
  useLayoutEffect(() => {
    const publish = () => brandMetrics()
    publish()
    document.fonts?.ready?.then(publish).catch(() => {})
    document.fonts?.addEventListener?.('loadingdone', publish)
    const timer = window.setTimeout(publish, 400)
    window.addEventListener('resize', publish)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', publish)
      document.fonts?.removeEventListener?.('loadingdone', publish)
    }
  }, [])

  /* The mark never animates its glyphs out of the box. A previous letter-roll
     moved them through an overflow:hidden mask, which could leave a letter
     clipped (only "REK" visible) whenever the tween was interrupted. Keeping
     the word intact is more important than the hover flourish. */

  const onClick = (event) => {
    event.preventDefault()
    if (pathname === '/') {
      if (lenis) lenis.scrollTo(0, { duration: 1.4 })
      else window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    navigate('/')
  }

  return (
    <>
      <div id="brand-slot" className="brand-slot" aria-hidden="true" />
      {docked ? (
        <a
          ref={anchorRef}
          href="/"
          data-brand-mark
          data-cursor="logo"
          aria-label="Marek home"
          onClick={onClick}
          className="brand-mark"
        >
          <span className="brand-mark-text">MAREK</span>
        </a>
      ) : null}
    </>
  )
}
