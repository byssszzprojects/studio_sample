import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '../lib/motion'
import { setScrollState } from '../lib/scrollState'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'

const SmoothScrollContext = createContext({ lenis: null, reduced: false })

export function SmoothScrollProvider({ children }) {
  const reduced = usePrefersReducedMotion()
  const [lenis, setLenis] = useState(null)

  useEffect(() => {
    if (reduced) {
      document.documentElement.classList.add('reduced-motion')
      return undefined
    }

    const instance = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
      infinite: false,
    })

    const onScroll = (e) => {
      setScrollState({
        velocity: e.velocity,
        progress: e.progress,
        scroll: e.scroll,
        direction: e.direction,
      })
      ScrollTrigger.update()
    }

    const raf = (time) => instance.raf(time * 1000)

    instance.on('scroll', onScroll)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    setLenis(instance)

    /* Test hook: lets the scroll regression test jump without Lenis momentum
       fighting the programmatic scroll. Development only. */
    if (import.meta.env.DEV) {
      window.__lenis = instance
      window.__ScrollTrigger = ScrollTrigger
    }

    return () => {
      instance.off?.('scroll', onScroll)
      gsap.ticker.remove(raf)
      instance.destroy()
      setLenis(null)
      if (import.meta.env.DEV) {
        delete window.__lenis
        delete window.__ScrollTrigger
      }
      document.documentElement.classList.remove('reduced-motion')
    }
  }, [reduced])

  const value = useMemo(
    () => ({
      lenis,
      reduced,
      stop: () => lenis?.stop(),
      start: () => lenis?.start(),
      scrollTo: (target, opts) => {
        if (lenis) lenis.scrollTo(target, opts)
        else if (typeof target === 'number') window.scrollTo({ top: target })
      },
    }),
    [lenis, reduced]
  )

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext)
}
