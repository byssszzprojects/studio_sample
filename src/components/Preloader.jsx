import { useEffect, useState } from 'react'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import { irisClose, irisOpen } from './Iris'
import { site } from '../data/site'

function announceReady() {
  document.documentElement.dataset.ready = 'true'
  window.dispatchEvent(new Event('morrow:ready'))
}

export default function Preloader() {
  const reduced = usePrefersReducedMotion()
  const { stop, start } = useSmoothScroll()
  const [visible, setVisible] = useState(() => !reduced)
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (reduced) {
      irisOpen(0)
      setVisible(false)
      announceReady()
      return undefined
    }

    irisClose(0)
    stop()
    document.documentElement.style.overflow = 'hidden'

    let raf
    let openTimer
    const duration = 1450
    const began = performance.now()

    const tick = (now) => {
      const progress = Math.min((now - began) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(eased * 100))
      if (progress < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        /* 100: the blades open and the letter windows start sliding. */
        announceReady()
        irisOpen(1.2)
        openTimer = window.setTimeout(() => {
          setVisible(false)
          document.documentElement.style.overflow = ''
          start()
        }, 1240)
      }
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(openTimer)
      document.documentElement.style.overflow = ''
      start()
    }
  }, [reduced, start, stop])

  if (!visible) return null

  return (
    <div data-preloader className="pointer-events-none fixed inset-0 z-[8999]" aria-label="Loading Marek studio">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex items-baseline gap-2 font-mono text-paper">
          <span
            className="text-[clamp(26px,4vw,44px)] tabular-nums leading-none tracking-[0.04em]"
            aria-live="polite"
          >
            {String(count).padStart(3, '0')}
          </span>
          <span className="text-[9px] uppercase tracking-[0.18em] opacity-60">
            {site.name} / {site.city}
          </span>
        </div>
      </div>
    </div>
  )
}
