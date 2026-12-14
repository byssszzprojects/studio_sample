import { useLayoutEffect, useRef } from 'react'
import { gsap, EASE } from '../lib/motion'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'

export default function Reveal({
  children,
  className = '',
  y = 26,
  delay = 0,
  duration = 0.8,
  as: Comp = 'div',
  start = 'top 88%',
}) {
  const ref = useRef(null)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    if (reduced) {
      gsap.set(ref.current, { opacity: 1, y: 0 })
      return undefined
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          ease: EASE,
          scrollTrigger: { trigger: ref.current, start, once: true },
        }
      )
    }, ref)
    return () => ctx.revert()
  }, [delay, duration, reduced, start, y])

  return (
    <Comp ref={ref} className={className} style={{ opacity: reduced ? 1 : 0 }}>
      {children}
    </Comp>
  )
}
