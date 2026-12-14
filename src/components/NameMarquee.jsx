import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../lib/motion'
import { scrollState } from '../lib/scrollState'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import { allTags } from '../data/projects'

/* Only tags that appear in image-inventory.md. No client or artist names. */
const ROW_ONE = allTags
const ROW_TWO = [...allTags].reverse()

function Row({ names, direction }) {
  const trackRef = useRef(null)
  const setRef = useRef(null)
  const pausedRef = useRef(false)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    if (reduced) return undefined
    const track = trackRef.current
    const set = setRef.current
    if (!track || !set) return undefined

    let offset = 0
    let speed = 0
    let last = 0
    let width = 0

    const measure = () => {
      width = set.offsetWidth
    }
    measure()
    window.addEventListener('resize', measure)

    const tick = (time) => {
      if (!last) last = time
      const dt = Math.min(Math.max(time - last, 0.001), 0.05)
      last = time

      const boost = Math.min(Math.abs(scrollState.velocity) * 2.4, 420)
      const target = pausedRef.current ? 0 : (60 + boost) * direction
      speed += (target - speed) * Math.min(1, dt * 4)
      offset -= speed * dt

      if (width > 0) {
        while (offset <= -width) offset += width
        while (offset > 0) offset -= width
      }

      track.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`
    }

    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', measure)
    }
  }, [direction, reduced])

  const items = [...names, ...names]

  return (
    <div
      className="marquee-row"
      onPointerEnter={() => {
        pausedRef.current = true
      }}
      onPointerLeave={() => {
        pausedRef.current = false
      }}
    >
      <div ref={trackRef} className="marquee-track">
        <div ref={setRef} className="marquee-set">
          {items.map((name, i) => (
            <span key={`${name}-${i}`} className="marquee-item" aria-hidden={i >= names.length}>
              <span className="marquee-name">{name}</span>
              <span className="marquee-plus" aria-hidden="true">
                +
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function NameMarquee() {
  return (
    <section className="marquee" aria-label="Tags">
      <div className="marquee-rule">
        <Row names={ROW_ONE} direction={1} />
        <Row names={ROW_TWO} direction={-1} />
      </div>
    </section>
  )
}
