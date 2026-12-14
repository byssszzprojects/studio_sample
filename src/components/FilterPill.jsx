import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap } from '../lib/motion'
import { useFilter } from '../context/FilterProvider'

export default function FilterPill() {
  const { preset, count, total, cycle, reset, isFiltered } = useFilter()
  const pillRef = useRef(null)

  useEffect(() => {
    const el = pillRef.current
    if (!el) return undefined
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' })

    const onMove = (e) => {
      const r = el.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.08
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.12
      xTo(Math.max(-8, Math.min(8, dx)))
      yTo(Math.max(-8, Math.min(8, dy)))
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(el)
    }
  }, [])

  return (
    <aside
      className="filter-pill fixed bottom-4 left-1/2 z-40 -translate-x-1/2 sm:bottom-6"
      aria-label="Filter work"
    >
      <div
        ref={pillRef}
        className="flex h-11 items-center rounded-pill bg-accent pl-2 pr-1.5 text-paper sm:h-12 sm:pl-2.5"
      >
        <button
          type="button"
          onClick={cycle}
          aria-label={`Filter: ${preset.a}. Activate to cycle filters.`}
          className="rounded-pill py-1.5"
        >
          <span className="block rounded-pill border border-paper/50 px-2.5 py-1 font-mono text-[8px] uppercase leading-none tracking-[0.1em] sm:text-[9px]">
            {preset.a}
          </span>
        </button>

        <button
          type="button"
          onClick={reset}
          aria-label={
            isFiltered
              ? `Clear filter, show all ${total} projects`
              : `Showing all ${total} projects`
          }
          className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-accent-deep text-paper transition-colors duration-300 hover:bg-ink sm:ml-2.5 sm:h-9 sm:w-9"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={count}
              initial={{ y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -6, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="font-mono text-[10px] leading-none tracking-[0.02em]"
            >
              {String(count).padStart(2, '0')}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </aside>
  )
}
