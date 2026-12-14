import { useLayoutEffect, useRef } from 'react'
import SplitType from 'split-type'
import { gsap, EASE } from '../lib/motion'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'

/** Splits a display headline into lines and reveals them with GSAP. */
export default function SplitReveal({ children, className = '', as: Comp = 'h1', delay = 0, once = true }) {
  const ref = useRef(null)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    if (reduced) {
      gsap.set(ref.current, { opacity: 1 })
      return undefined
    }

    let split
    let cancelled = false

    const run = () => {
      if (cancelled || !ref.current) return
      split = new SplitType(ref.current, {
        types: 'lines',
        lineClass: 'split-line',
      })
      gsap.set(ref.current, { opacity: 1 })
      gsap.from(split.lines, {
        yPercent: 108,
        opacity: 0,
        duration: 0.9,
        delay,
        stagger: 0.09,
        ease: EASE,
        scrollTrigger: once ? { trigger: ref.current, start: 'top 88%', once: true } : undefined,
      })
    }

    if (document.fonts?.ready) document.fonts.ready.then(run)
    else run()

    return () => {
      cancelled = true
      split?.revert()
    }
  }, [delay, once, reduced])

  return (
    <Comp ref={ref} className={className} style={{ opacity: reduced ? 1 : 0 }}>
      {children}
    </Comp>
  )
}
