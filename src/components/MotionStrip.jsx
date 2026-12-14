import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { EASE, ScrollTrigger, gsap } from '../lib/motion'
import { homeStrip } from '../data/projects'
import { scrollState } from '../lib/scrollState'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import SmartImage from './SmartImage'
import home from '../content/home.json'

const COPIES = [0, 1, 2]
const NORMAL_SPEED = 40
const REDUCED_SPEED = 12
const GUTTER = 8
const HOVER_RATE = 0.35
const MAX_SKEW = 4

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

/** Keep the drag offset inside (-setWidth, 0] so it never runs away. */
const wrapOffset = (value, width) => {
  if (!width) return 0
  const rest = value % width
  return rest > 0 ? rest - width : rest
}

/**
 * IN MOTION — the constant drift lives in the Web Animations API, which the
 * browser runs on its own. JavaScript only touches drag, hover slowdown,
 * velocity feedback and the output counter. Nothing pauses the loop except
 * the PAUSE control.
 */
export default function MotionStrip() {
  const sectionRef = useRef(null)
  const viewportRef = useRef(null)
  const offsetRef = useRef(null)
  const trackRef = useRef(null)
  const setRef = useRef(null)
  const progressRef = useRef(null)
  const counterRef = useRef(null)
  const debugRef = useRef(null)
  const reduced = usePrefersReducedMotion()
  const { key: routeKey } = useLocation()
  const [paused, setPaused] = useState(false)
  const [debug] = useState(() => {
    if (typeof window === 'undefined') return false
    return new URLSearchParams(window.location.search).get('debug') === 'strip'
  })

  const state = useRef({
    anim: null,
    offsetX: 0,
    setWidth: 0,
    itemWidth: 0,
    duration: 1,
    rate: 1,
    hovering: false,
    dragging: false,
    userPaused: false,
    startX: 0,
    startOffset: 0,
    lastX: 0,
    lastT: 0,
    momentum: 0,
    moved: false,
    resets: 0,
    prevPos: 0,
  })

  /* Entrance: the frames rise out of a clip window, once. */
  useLayoutEffect(() => {
    if (reduced) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-strip-item]',
        { clipPath: 'inset(100% 0 0 0)' },
        {
          clipPath: 'inset(0% 0 0 0)',
          duration: 1,
          stagger: 0.06,
          ease: EASE,
          scrollTrigger: { trigger: sectionRef.current, start: 'top 82%', once: true },
        }
      )
    }, sectionRef)
    return () => ctx.revert()
  }, [reduced])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const offsetEl = offsetRef.current
    const track = trackRef.current
    const firstSet = setRef.current
    if (!viewport || !offsetEl || !track || !firstSet) return undefined
    const st = state.current
    const speed = reduced ? REDUCED_SPEED : NORMAL_SPEED

    const build = (keepProgress) => {
      const setWidth = firstSet.offsetWidth
      if (!setWidth) return
      if (keepProgress && st.anim && Math.abs(setWidth - st.setWidth) < 1) return
      const prev = st.anim
      const oldDuration = prev?.effect?.getTiming?.().duration || 0
      const progress =
        keepProgress && prev && oldDuration
          ? ((prev.currentTime || 0) % oldDuration) / oldDuration
          : 0
      if (prev) prev.cancel()

      const duration = Math.max(1, (setWidth / speed) * 1000)
      st.setWidth = setWidth
      st.itemWidth = (firstSet.firstElementChild?.offsetWidth || 0) + GUTTER
      st.duration = duration
      st.offsetX = wrapOffset(st.offsetX, setWidth)
      st.prevPos = 0

      const anim = track.animate(
        [
          { transform: 'translate3d(0,0,0)' },
          { transform: `translate3d(${-setWidth}px,0,0)` },
        ],
        { duration, iterations: Infinity, easing: 'linear' }
      )
      anim.playbackRate = st.rate
      if (progress) anim.currentTime = progress * duration
      st.anim = anim
    }
    build(false)

    /* The only JavaScript loop: rate smoothing, inertia and readouts. */
    let raf = 0
    let last = performance.now()
    let uiClock = 0
    let frames = 0

    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(Math.max((now - last) / 1000, 0.0001), 0.05)
      last = now
      const anim = st.anim

      let target = 1
      if (st.dragging || st.userPaused) target = 0
      else if (st.hovering) target = HOVER_RATE
      st.rate += (target - st.rate) * (1 - Math.exp(-dt * 6))
      if (st.rate < 0.0005) st.rate = 0

      if (anim) {
        if (Math.abs((anim.playbackRate ?? 1) - st.rate) > 0.0005) anim.playbackRate = st.rate
        if (anim.playState === 'paused' && !st.userPaused) anim.play()
      }

      if (!st.dragging && Math.abs(st.momentum) > 0.05) {
        st.offsetX += st.momentum * dt * 60
        st.momentum *= Math.pow(0.92, dt * 60)
      }
      st.offsetX -= clamp(scrollState.velocity || 0, -60, 60) * 0.35 * dt
      st.offsetX = wrapOffset(st.offsetX, st.setWidth)
      offsetEl.style.transform = `translate3d(${st.offsetX.toFixed(2)}px,0,0)`

      const duration = st.duration || 1
      const animX = anim
        ? -st.setWidth * (((anim.currentTime || 0) % duration) / duration)
        : 0
      const pos = st.offsetX + animX
      const visualVelocity = (pos - st.prevPos) / dt
      st.prevPos = pos

      if (Math.abs(visualVelocity) < 5000) {
        const skew = clamp(visualVelocity * 0.012, -MAX_SKEW, MAX_SKEW)
        const scale = 1 - Math.min(Math.abs(visualVelocity) / 5000, 0.03)
        track.style.setProperty('--strip-skew', `${skew.toFixed(2)}deg`)
        track.style.setProperty('--strip-scale', scale.toFixed(3))
      }

      uiClock += dt
      if (uiClock > 0.1) {
        uiClock = 0
        const width = st.setWidth || 1
        const posInSet = ((-pos % width) + width) % width
        const itemWidth = st.itemWidth || width / homeStrip.length
        const index = Math.min(
          homeStrip.length,
          Math.floor(posInSet / itemWidth) + 1
        )
        if (counterRef.current) {
          counterRef.current.textContent = `${String(index).padStart(2, '0')} / ${homeStrip.length}`
        }
        if (progressRef.current) {
          progressRef.current.style.width = `${Math.max(4, (posInSet / width) * 100)}%`
        }
        if (debugRef.current) {
          frames += 1
          const first = firstSet.firstElementChild
          const firstX = first ? first.getBoundingClientRect().left.toFixed(1) : '—'
          debugRef.current.textContent =
            `rate ${st.rate.toFixed(2)} · ${anim?.playState ?? 'none'} · ` +
            `offset ${st.offsetX.toFixed(1)} · x ${firstX} · resets ${st.resets} · f ${frames}`
        }
      }
    }
    raf = requestAnimationFrame(tick)

    /* Watchdog: if the real on-screen position freezes, force the loop back. */
    let watchX = null
    let watchT = performance.now()
    const watchdog = window.setInterval(() => {
      if (st.dragging || st.userPaused || document.hidden) {
        watchX = null
        return
      }
      const first = firstSet.firstElementChild
      if (!first) return
      const x = first.getBoundingClientRect().left
      if (watchX === null) {
        watchX = x
        watchT = performance.now()
        return
      }
      if (Math.abs(x - watchX) >= 8) {
        watchX = x
        watchT = performance.now()
        return
      }
      if (performance.now() - watchT >= 2000) {
        st.hovering = false
        st.dragging = false
        st.rate = 1
        if (st.anim) {
          st.anim.playbackRate = 1
          st.anim.play()
        }
        st.resets += 1
        console.warn('strip watchdog reset')
        watchX = x
        watchT = performance.now()
      }
    }, 1000)

    /* ---- input ---- */
    const onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      st.dragging = true
      st.startX = event.clientX
      st.startOffset = st.offsetX
      st.lastX = event.clientX
      st.lastT = performance.now()
      st.momentum = 0
      st.moved = false
      try {
        viewport.setPointerCapture?.(event.pointerId)
      } catch {
        /* capture is a nicety; pointermove on the window still works */
      }
      viewport.classList.add('is-dragging')
    }

    const onPointerMove = (event) => {
      if (!st.dragging) return
      const dx = event.clientX - st.startX
      st.offsetX = wrapOffset(st.startOffset + dx, st.setWidth)
      if (Math.abs(dx) > 6) st.moved = true
      const now = performance.now()
      const elapsed = now - st.lastT
      if (elapsed > 0) {
        st.momentum = clamp(((event.clientX - st.lastX) / elapsed) * 16, -80, 80)
      }
      st.lastX = event.clientX
      st.lastT = now
    }

    const endDrag = (event) => {
      if (!st.dragging) return
      st.dragging = false
      st.hovering = false
      viewport.classList.remove('is-dragging')
      try {
        if (event && event.pointerId != null) viewport.releasePointerCapture?.(event.pointerId)
      } catch {
        /* already released */
      }
    }

    const resume = () => {
      st.hovering = false
      st.dragging = false
      viewport.classList.remove('is-dragging')
      if (st.userPaused) return
      st.rate = 1
      if (st.anim) {
        st.anim.playbackRate = 1
        st.anim.play()
      }
    }

    const onWheel = (event) => {
      const dx =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.shiftKey
            ? event.deltaY
            : 0
      if (!dx) return
      event.preventDefault()
      st.offsetX = wrapOffset(st.offsetX - dx * 0.9, st.setWidth)
    }

    const onClickCapture = (event) => {
      if (!st.moved) return
      event.preventDefault()
      event.stopPropagation()
      st.moved = false
    }

    const onKeyDown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const step = st.itemWidth || 340
      st.offsetX = wrapOffset(
        st.offsetX + (event.key === 'ArrowLeft' ? step : -step),
        st.setWidth
      )
    }

    const onPointerEnter = () => {
      st.hovering = true
    }

    const onVisibility = () => {
      if (!document.hidden) resume()
    }
    const onFocus = () => resume()
    const onRefresh = () => {
      if (!st.anim || st.userPaused) return
      st.anim.play()
      st.anim.playbackRate = 1
      st.rate = 1
    }

    viewport.addEventListener('pointerdown', onPointerDown)
    viewport.addEventListener('pointermove', onPointerMove)
    viewport.addEventListener('pointerup', endDrag)
    viewport.addEventListener('pointercancel', endDrag)
    viewport.addEventListener('lostpointercapture', endDrag)
    viewport.addEventListener('pointerenter', onPointerEnter)
    viewport.addEventListener('pointerleave', resume)
    viewport.addEventListener('wheel', onWheel, { passive: false })
    viewport.addEventListener('click', onClickCapture, true)
    viewport.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('blur', resume)
    window.addEventListener('focus', resume)
    document.addEventListener('visibilitychange', onVisibility)
    ScrollTrigger.addEventListener('refresh', onRefresh)

    const ro = new ResizeObserver(() => build(true))
    ro.observe(firstSet)
    ro.observe(viewport)

    return () => {
      cancelAnimationFrame(raf)
      window.clearInterval(watchdog)
      ro.disconnect()
      st.anim?.cancel()
      st.anim = null
      st.dragging = false
      st.hovering = false
      viewport.classList.remove('is-dragging')
      viewport.removeEventListener('pointerdown', onPointerDown)
      viewport.removeEventListener('pointermove', onPointerMove)
      viewport.removeEventListener('pointerup', endDrag)
      viewport.removeEventListener('pointercancel', endDrag)
      viewport.removeEventListener('lostpointercapture', endDrag)
      viewport.removeEventListener('pointerenter', onPointerEnter)
      viewport.removeEventListener('pointerleave', resume)
      viewport.removeEventListener('wheel', onWheel)
      viewport.removeEventListener('click', onClickCapture, true)
      viewport.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('blur', resume)
      window.removeEventListener('focus', resume)
      document.removeEventListener('visibilitychange', onVisibility)
      ScrollTrigger.removeEventListener('refresh', onRefresh)
    }
  }, [reduced, routeKey])

  const togglePause = () => {
    const st = state.current
    st.userPaused = !st.userPaused
    setPaused(st.userPaused)
  }

  return (
    <section
      ref={sectionRef}
      data-strip
      className="relative z-30 bg-paper pb-24 pt-12 md:pt-16"
      aria-label="Selected frames"
    >
      <div className="page-shell flex items-end justify-between border-b border-ink pb-3">
        <div>
          <p className="mono-sm text-muted">01 / Selected frames</p>
          <h2 className="display mt-2 text-[40px] md:text-[64px]">{home.motionHeading}</h2>
        </div>
        <div className="flex items-center gap-4">
          <p className="mono-sm hidden text-muted sm:block">Drag →</p>
          <button
            type="button"
            data-strip-pause
            onClick={togglePause}
            aria-pressed={paused}
            className="mono-sm border-b border-dotted border-ink pb-0.5 text-ink transition-colors hover:text-muted"
          >
            {paused ? 'PLAY ▶' : 'PAUSE ❚❚'}
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        data-strip-viewport
        tabIndex={0}
        role="region"
        aria-label="Selected frames. Drag, scroll or use the arrow keys"
        data-cursor="drag"
        className="mt-6 cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing"
      >
        <div ref={offsetRef} className="strip-offset">
          <div ref={trackRef} className="strip-track flex w-max">
            {COPIES.map((copy) => (
              <div
                key={copy}
                ref={copy === 0 ? setRef : undefined}
                aria-hidden={copy !== 0}
                className="flex shrink-0 gap-2 pr-2"
              >
                {homeStrip.map((item) => (
                  <Link
                    key={`${copy}-${item.slug}`}
                    to={`/work/${item.slug}`}
                    tabIndex={copy === 0 ? 0 : -1}
                    data-strip-item
                    data-cursor="view"
                    className="group block w-[75vw] max-w-[340px] shrink-0"
                  >
                    <div className="strip-media overflow-hidden">
                      <SmartImage
                        id={item.id}
                        alt={item.alt}
                        ratio={item.ratio}
                        sizes="(min-width: 768px) 340px, 75vw"
                        imgClassName="transition-transform duration-500 ease-editorial group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-dotted border-ink pt-2">
                      <span data-strip-caption className="font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-ink">
                        {item.caption}
                      </span>
                      <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                        {item.meta}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="page-shell mt-4 flex items-center gap-4">
        <div className="relative h-px flex-1 bg-ink/15">
          <div
            ref={progressRef}
            className="absolute inset-y-0 left-0 bg-ink"
            style={{ width: '4%' }}
          />
        </div>
        <p ref={counterRef} className="mono-sm shrink-0 text-muted">
          01 / {homeStrip.length}
        </p>
      </div>

      {debug && (
        <div className="page-shell mt-3">
          <p
            ref={debugRef}
            className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted"
          >
            strip debug
          </p>
        </div>
      )}
    </section>
  )
}
