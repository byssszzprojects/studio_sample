import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { gsap, ScrollTrigger } from '../lib/motion'
import { photoFile, photoSrcSet } from '../lib/photos'
import { orbitPortraits } from '../data/wall'
import { site } from '../data/site'
import home from '../content/home.json'
import { scrollState } from '../lib/scrollState'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import { irisSet } from './Iris'
import PhotoWordmark from './PhotoWordmark'
import {
  brandMetrics,
  getBrandState,
  setBrandState,
  subscribeBrandState,
} from '../lib/brandLogo'

/* The readout counts the real orbit, never a written-in number. */
const TOTAL_FRAMES = orbitPortraits.length
const STEP = (Math.PI * 2) / orbitPortraits.length
const BASE_SPEED = 0.06

const APERTURES = ['F/1.4', 'F/2', 'F/2.8', 'F/4', 'F/5.6', 'F/8', 'F/11', 'F/16', 'F/22']
const SHUTTERS = ['1/60', '1/125', '1/250', '1/500']

/* min(viewport − 64px, 1100px) wide, at most 34vh tall. */
const WORD_FIT = { maxWidth: 1100, maxHeightVh: 0.34, gutter: 32 }
const WORD_TOP = 0.46
const PHOTO_CLEARANCE = 24

/**
 * APERTURE — nine sharp portraits orbit an opaque MAREK wordmark.
 * Depth is scale and z-order only: no blur, no opacity fade, no filters.
 */
export default function HeroViewfinder() {
  const navigate = useNavigate()
  const sectionRef = useRef(null)
  const wordRef = useRef(null)
  const wordInnerRef = useRef(null)
  const apertureRef = useRef(null)
  const shutterRef = useRef(null)
  const flashRef = useRef(null)
  const photoRefs = useRef([])
  const reduced = usePrefersReducedMotion()

  const layout = useRef({
    cx: 0,
    cy: 0,
    rx: 0,
    ry: 0,
    photoW: 0,
    photoH: 0,
    wordH: 0,
    bandTop: 0,
    bandBottom: 0,
    count: orbitPortraits.length,
  })
  const angle = useRef(0)
  const snap = useRef({ v: 0 })
  const speedMul = useRef({ v: 1 })
  const hoverVals = useRef(orbitPortraits.map(() => ({ v: 1 })))
  const frontRef = useRef(0)
  const pressed = useRef(null)
  const phaseRef = useRef('open')
  const triggerRef = useRef(null)
  const { lenis } = useSmoothScroll()
  const lenisRef = useRef(null)
  lenisRef.current = lenis
  const brandState = useSyncExternalStore(subscribeBrandState, getBrandState, getBrandState)
  const wordHidden = brandState === 'docked' && !reduced

  const [front, setFront] = useState(0)
  const [hovered, setHovered] = useState(null)
  const [frame, setFrame] = useState(4)

  /* The hero's own content box, which a scrollbar gutter can make narrower
     than the window. */
  const wordFit = useMemo(
    () => ({ ...WORD_FIT, measureWidth: () => sectionRef.current?.clientWidth || 0 }),
    []
  )

  const measure = useCallback(() => {
    if (typeof window === 'undefined') return
    const vw = window.innerWidth
    const vh = window.innerHeight
    const mobile = vw < 768
    const count = mobile ? 7 : orbitPortraits.length
    const wordH = wordRef.current?.offsetHeight || vh * 0.2
    const minW = 0.11 * vw
    const ceiling = vh * 0.62

    let photoW = (mobile ? 0.34 : 0.15) * vw
    let photoH = photoW * 1.25
    let ry = wordH / 2 + photoH * 0.55 + 24

    /* Short viewports: shrink the portraits (never below 11vw) until the
       front row sits 24px clear of the letters. */
    if (ry > ceiling) {
      const maxH = Math.max((ceiling - wordH / 2 - 24) / 0.55, minW * 1.25)
      photoW = Math.max(minW, maxH / 1.25)
      photoH = photoW * 1.25
      ry = wordH / 2 + photoH * 0.55 + 24
    }

    /* Front frames keep their bottom edge 96px above the viewport bottom so
       the readouts and exposure bar never sit on a photograph. */
    const maxFrontH = (vh / 2 - 96 - wordH / 2 - 24) / 1.1
    if (photoH > maxFrontH) {
      photoH = Math.max(maxFrontH, minW * 1.25)
      photoW = photoH / 1.25
    }
    ry = Math.min(
      wordH / 2 + photoH * 0.55 + 24,
      vh / 2 - 96 - photoH * 0.55,
      ceiling
    )

    /* The letters' real band, measured from the wordmark's own box, so the
       orbit clears the ink instead of a guessed centre line. */
    const wordRect = wordRef.current?.getBoundingClientRect()
    const sectionRect = sectionRef.current?.getBoundingClientRect()
    const bandTop = wordRect && sectionRect ? wordRect.top - sectionRect.top + 4 : vh * WORD_TOP - wordH / 2
    const bandBottom = wordRect && sectionRect ? wordRect.bottom - sectionRect.top : vh * WORD_TOP + wordH / 2

    layout.current = {
      cx: vw / 2,
      cy: vh / 2,
      rx: (mobile ? 0.52 : 0.56) * vw,
      ry: Math.max(ry, wordH / 2 + 16),
      photoW,
      photoH,
      wordH,
      bandTop,
      bandBottom,
      count,
    }

    photoRefs.current.forEach((el, i) => {
      if (!el) return
      el.style.width = `${photoW}px`
      el.style.display = i < count ? '' : 'none'
    })
  }, [])

  const place = useCallback((orbit) => {
    const { cx, cy, rx, ry, photoW, photoH, bandTop, bandBottom, count } = layout.current
    let closest = -1
    let closestD = -2

    photoRefs.current.forEach((el, i) => {
      if (!el) return
      if (i >= count) {
        el.style.display = 'none'
        return
      }
      const theta = (i / count) * Math.PI * 2 + orbit
      const d = Math.cos(theta)
      const x = cx + rx * Math.sin(theta) - photoW / 2
      const y = cy + ry * d - photoH / 2
      const scale = (0.6 + (0.5 * (d + 1)) / 2) * (hoverVals.current[i]?.v ?? 1)

      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`

      /* Front only when the whole frame sits at least 24px below the letters:
         a portrait crossing the wordmark always stays behind the ink. */
      const renderedTop = cy + ry * d - (photoH * scale) / 2
      const isFront = d > 0.15 && renderedTop >= bandBottom + PHOTO_CLEARANCE
      el.style.zIndex = isFront ? '30' : '10'
      el.style.pointerEvents = isFront ? 'auto' : 'none'
      el.dataset.front = isFront ? 'true' : 'false'

      if (isFront && d > closestD) {
        closestD = d
        closest = i
      }
    })

    if (closest !== frontRef.current) {
      frontRef.current = closest
      setFront(closest)
    }
  }, [])

  /* Orbit: 0.06 rad/s plus a smoothed share of Lenis velocity. */
  useLayoutEffect(() => {
    measure()
    place(0)

    if (reduced) return undefined

    const clock = { last: performance.now(), smooth: 0 }
    const tick = () => {
      const now = performance.now()
      const dt = Math.min((now - clock.last) / 1000, 0.06)
      clock.last = now
      const velocity = Math.min(Math.abs(scrollState.velocity || 0), 60)
      clock.smooth += (velocity - clock.smooth) * (1 - Math.exp(-dt * 2.2))
      angle.current += (BASE_SPEED + clock.smooth * 0.002) * speedMul.current.v * dt
      place(angle.current + snap.current.v)
    }

    gsap.ticker.add(tick)

    const onResize = () => {
      measure()
      place(angle.current + snap.current.v)
    }
    window.addEventListener('resize', onResize)

    const fonts = document.fonts?.ready
    fonts?.then(onResize).catch(() => {})

    /* The wordmark refits itself once its web font lands and on resize. */
    const observer = new ResizeObserver(onResize)
    if (wordRef.current) observer.observe(wordRef.current)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', onResize)
      observer.disconnect()
    }
  }, [measure, place, reduced])

  /* Keep positions correct after the wordmark arrives with its web font. */
  useEffect(() => {
    const id = window.setTimeout(() => {
      measure()
      place(angle.current + snap.current.v)
    }, 800)
    return () => window.clearTimeout(id)
  }, [measure, place])

  const enterPhoto = (index) => (event) => {
    if (reduced) return
    if (event.currentTarget.dataset.front !== 'true') return
    setHovered(index)
    gsap.to(speedMul.current, { v: 0, duration: 0.5, ease: 'power2.out', overwrite: true })
    gsap.to(hoverVals.current[index], { v: 1.06, duration: 0.35, ease: 'power2.out', overwrite: true })
  }

  const leavePhoto = (index) => () => {
    if (reduced) return
    setHovered((current) => (current === index ? null : current))
    gsap.to(speedMul.current, { v: 1, duration: 0.8, ease: 'power2.out', overwrite: true })
    gsap.to(hoverVals.current[index], { v: 1, duration: 0.35, ease: 'power2.out', overwrite: true })
  }

  const fireShutter = useCallback(() => {
    if (!reduced) {
      const flash = flashRef.current
      if (flash) {
        gsap
          .timeline({ overwrite: true })
          .set(flash, { opacity: 0.92 })
          .to(flash, { opacity: 1, duration: 0.08, ease: 'none' })
          .to(flash, { opacity: 0, duration: 0.25, ease: 'power2.out' })
      }
      /* Snap the orbit forward by exactly one step. */
      gsap.fromTo(
        snap.current,
        { v: 0 },
        {
          v: STEP,
          duration: 0.8,
          ease: 'power3.out',
          overwrite: true,
          onComplete: () => {
            angle.current += snap.current.v
            snap.current.v = 0
          },
        }
      )
    }
    setFrame((value) => (value >= TOTAL_FRAMES ? 1 : value + 1))
  }, [reduced])

  const onPointerDown = (event) => {
    pressed.current = { x: event.clientX, y: event.clientY, t: performance.now() }
  }

  const onPointerUp = (event) => {
    const start = pressed.current
    pressed.current = null
    if (!start) return
    const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y)
    const elapsed = performance.now() - start.t
    if (distance > 10 || elapsed > 700) return
    if (event.target.closest?.('[data-orbit-photo], a, button, input, textarea')) return
    fireShutter()
  }

  const onKeyDown = (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    if (event.target.closest?.('a, button, input, textarea')) return
    event.preventDefault()
    fireShutter()
  }

  /* Where the hero wordmark has to land: the empty slot's ink rectangle.
     The glyph bbox is read in SVG user units (unaffected by the scroll
     transform), so the letters — not their viewBox padding — dock exactly. */
  const dockTarget = () => {
    const inner = wordInnerRef.current
    const section = sectionRef.current
    const mark = brandMetrics()
    if (!inner || !section || !mark) return null
    const svg = inner.querySelector('svg')
    const solid = inner.querySelector('[data-pw-solid]')
    const vb = svg?.viewBox?.baseVal
    if (!svg || !solid || !vb?.width) return null

    let box
    try {
      box = solid.getBBox()
    } catch {
      return null
    }
    /* getBBox() reports the em box; the letters are only cap height tall, so
       measure the ink with the canvas and dock the baseline-to-cap band. */
    const cs = window.getComputedStyle(solid)
    const fontSize = parseFloat(cs.fontSize) || 200
    let capUnits = fontSize * 0.727
    try {
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = `${cs.fontWeight} ${fontSize}px ${cs.fontFamily}`
      const m = ctx.measureText('MAREK')
      if (m.actualBoundingBoxAscent > 0) capUnits = m.actualBoundingBoxAscent
    } catch {
      /* keep the estimate */
    }

    let baseline = parseFloat(solid.getAttribute('y')) || fontSize
    try {
      baseline = solid.getStartPositionOfChar(0).y
    } catch {
      /* keep the attribute */
    }

    const unit = inner.offsetWidth / vb.width
    const inkH = capUnits * unit
    if (!inkH) return null

    const scale = mark.height / inkH
    const naturalLeft = inner.offsetLeft
    const naturalTop = section.offsetHeight / 2 - inner.offsetHeight / 2
    return {
      scale,
      x: mark.left - naturalLeft - (box.x - vb.x) * unit * scale,
      y: mark.top - naturalTop - (baseline - capUnits - vb.y) * unit * scale,
    }
  }

  /* Scroll: 0–60% the letters travel into the header, 60–86% the iris closes
     while the readout steps through the aperture ring, then it reopens. */
  useLayoutEffect(() => {
    if (reduced) {
      /* No flight: the mark is docked and the wordmark stays where it is. */
      setBrandState('docked')
      return undefined
    }
    const hero = sectionRef.current
    const word = wordRef.current
    const inner = wordInnerRef.current
    if (!hero || !word || !inner) return undefined

    /* A reload can restore a mid-page scroll before React mounts, which would
       leave the wordmark half-flown at scroll 0. Reset the document and the
       scroll timeline to the top before anything is measured. */
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    lenisRef.current?.scrollTo(0, { immediate: true })

    /* The one source of truth for the brand: read the hero pin's own progress. */
    const syncBrandState = () => {
      const progress = triggerRef.current?.progress ?? 0
      if (progress >= 0.6) setBrandState('docked')
      else if (progress >= 0.02) setBrandState('flying')
      else setBrandState('hero')
    }

    const onProgress = (progress) => {
      syncBrandState()
      if (document.documentElement.dataset.ready !== 'true') return
      const diag = Math.hypot(window.innerWidth, window.innerHeight)

      if (progress < 0.6) {
        if (phaseRef.current !== 'open') {
          irisSet(diag * 1.2, 45)
          phaseRef.current = 'open'
        }
      } else if (progress < 0.86) {
        const t = (progress - 0.6) / 0.26
        irisSet(diag * 1.2 * (1 - t), 45 * t)
        phaseRef.current = 'closing'
      } else if (progress < 0.9) {
        irisSet(0, 45)
        phaseRef.current = 'closed'
      } else {
        const t = (progress - 0.9) / 0.1
        irisSet(diag * 1.2 * t, 45)
        phaseRef.current = 'opening'
      }

      const step = Math.min(Math.max((progress - 0.6) / 0.26, 0), 1)
      const aperture = APERTURES[Math.min(APERTURES.length - 1, Math.floor(step * APERTURES.length))]
      const shutter = SHUTTERS[Math.min(SHUTTERS.length - 1, Math.floor(step * SHUTTERS.length))]
      if (apertureRef.current) apertureRef.current.textContent = aperture
      if (shutterRef.current) shutterRef.current.textContent = shutter
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: '+=150%',
          pin: true,
          pinSpacing: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => onProgress(self.progress),
          onRefresh: (self) => onProgress(self.progress),
        },
      })

      /* 0–60%: the word shrinks and travels to the header logo rectangle,
         measured live on every refresh so it lands at every screen size. */
      tl.to(
        inner,
        {
          scale: () => dockTarget()?.scale ?? 1,
          x: () => dockTarget()?.x ?? 0,
          y: () => dockTarget()?.y ?? 0,
          duration: 0.6,
        },
        0
      )
      /* Cross-fade the photo windows into a plain solid-ink MAREK. */
      tl.to('[data-pw-solid]', { opacity: 1, duration: 0.12, ease: 'power2.inOut' }, 0.34)
      /* The handover itself is a React commit: docked renders the corner mark
         and hides this wordmark in the same frame (no gap, no double mark). */
      tl.to('[data-hero-chrome]', { autoAlpha: 0, duration: 0.14 }, 0.44)
      tl.to('[data-hero-tagline]', { autoAlpha: 0, y: 14, duration: 0.12 }, 0.44)
      /* Fully closed: swap the hero out. */
      tl.to('[data-hero-swap]', { autoAlpha: 0, duration: 0.02 }, 0.86)

      triggerRef.current = tl.scrollTrigger || null
      /* Start from the centred hero wordmark, with photo windows visible. */
      tl.progress(0)
      tl.invalidate()
      ScrollTrigger.refresh()
      syncBrandState()
    }, hero)

    const refresh = window.setTimeout(() => {
      ScrollTrigger.refresh()
      syncBrandState()
    }, 700)
    const fonts = document.fonts?.ready
    fonts?.then(() => {
      ScrollTrigger.refresh()
      syncBrandState()
    }).catch(() => {})

    return () => {
      clearTimeout(refresh)
      ctx.revert()
      triggerRef.current = null
      /* Leaving the home page: the next page shows the mark from frame one. */
      setBrandState('docked')
    }
  }, [reduced])

  const active = orbitPortraits[front] || orbitPortraits[0]

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      className="relative isolate h-[100svh] min-h-[640px] overflow-hidden bg-paper outline-none"
      aria-label={`${site.name} studio`}
    >
      <h1 className="sr-only">
        {site.name} — {site.city}
      </h1>

      <div data-hero-swap className="absolute inset-0">
        {/* Orbit. */}
        <div data-orbit className="absolute inset-0 z-0">
          {orbitPortraits.map((photo, i) => (
            <Link
              key={photo.file}
              ref={(el) => {
                photoRefs.current[i] = el
              }}
              to={`/work/${photo.slug}`}
              data-orbit-photo
              data-cursor="view"
              aria-label={`Open project — ${photo.title}`}
              className={`orbit-photo group ${hovered === i ? 'is-hovered' : ''}`}
              onPointerEnter={enterPhoto(i)}
              onPointerLeave={leavePhoto(i)}
              onFocus={enterPhoto(i)}
              onBlur={leavePhoto(i)}
              onClick={(event) => {
                if (reduced) return
                event.preventDefault()
                navigate(`/work/${photo.slug}`)
              }}
            >
              <picture>
                <source type="image/avif" srcSet={photoSrcSet(photo, 'avif')} sizes="(min-width: 768px) 15vw, 34vw" />
                <img
                  src={photoFile(photo, 800, 'webp')}
                  srcSet={photoSrcSet(photo, 'webp')}
                  sizes="(min-width: 768px) 15vw, 34vw"
                  width={photo.width}
                  height={photo.height}
                  alt={photo.alt}
                  loading="eager"
                  decoding="async"
                  draggable="false"
                />
              </picture>
              <span className="orbit-caption">
                {photo.title.toUpperCase()} — {photo.type.toUpperCase()}
              </span>
            </Link>
          ))}
        </div>

        {/* Letter-shaped photo windows: min(viewport − 64px, 1100px), centred
            and a touch above the vertical middle. */}
        <div
          ref={wordRef}
          className="absolute left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 select-none"
          style={{ top: `${WORD_TOP * 100}%`, opacity: wordHidden ? 0 : 1 }}
          aria-hidden="true"
        >
          <div
            ref={wordInnerRef}
            className="will-change-transform"
            style={{ transformOrigin: 'top left' }}
          >
            <PhotoWordmark variant="hero" fit={wordFit} />
          </div>
        </div>
      </div>

      {/* Camera chrome. */}
      <div data-hero-chrome className="pointer-events-none absolute inset-0 z-40">
        <div className="absolute left-4 top-[68px] h-4 w-4 border-l border-t border-ink/50 md:left-6 md:top-24" />
        <div className="absolute right-4 top-[68px] h-4 w-4 border-r border-t border-ink/50 md:right-6 md:top-24" />
        <div className="absolute bottom-5 left-4 h-4 w-4 border-b border-l border-ink/50 md:bottom-6 md:left-6" />
        <div className="absolute bottom-5 right-4 h-4 w-4 border-b border-r border-ink/50 md:bottom-6 md:right-6" />

        <div className="absolute left-5 top-[72px] font-mono text-[8px] uppercase tracking-[0.14em] text-ink/70 md:left-8 md:top-24 md:text-[9px]">
          MAREK · PORT CALDER
        </div>
        <div className="absolute right-5 top-[72px] text-right font-mono text-[8px] uppercase tracking-[0.14em] text-ink/70 md:right-8 md:top-24 md:text-[9px]">
          PHOTOGRAPHER
        </div>

        <div data-hero-readout className="absolute bottom-20 left-5 font-mono text-[8px] uppercase tracking-[0.12em] text-ink/70 md:bottom-5 md:left-8 md:text-[9px]">
          <span>
            {String(frame).padStart(2, '0')} / {TOTAL_FRAMES}
          </span>{' '}
          · <span data-hero-title>{active.title.toUpperCase()}</span>
        </div>
        <div className="absolute bottom-20 right-5 text-right font-mono text-[8px] uppercase tracking-[0.12em] text-ink/70 md:bottom-5 md:right-8 md:text-[9px]">
          ISO 1600 · <span ref={apertureRef}>F/1.4</span> · <span ref={shutterRef}>1/60</span>
        </div>

        <div className="absolute bottom-[84px] left-1/2 hidden -translate-x-1/2 items-end gap-2 md:flex">
          <span className="font-mono text-[7px] uppercase tracking-[0.12em] text-muted">EV</span>
          <div className="relative h-3 w-[150px]">
            <span className="absolute bottom-0 left-0 h-px w-full bg-ink/25" />
            {[-2, -1, 0, 1, 2].map((n) => (
              <span
                key={n}
                className="absolute bottom-0 h-1.5 w-px bg-ink/35"
                style={{ left: `${((n + 2) / 4) * 100}%` }}
              />
            ))}
            <span className="absolute -bottom-0.5 left-1/2 h-3 w-px -translate-x-1/2 bg-ink" />
          </div>
          <span className="font-mono text-[7px] uppercase tracking-[0.12em] text-muted">+</span>
        </div>
      </div>

      <div
        data-hero-tagline
        className="absolute bottom-[88px] right-4 z-40 w-[210px] border-t border-dotted border-ink bg-paper p-4 text-right md:bottom-24 md:right-8 md:w-[230px]"
      >
        <p className="text-[11px] font-light leading-relaxed text-ink md:text-[12px]">{site.tagline}</p>
        <Link
          to="/works"
          className="mono-sm mt-2 inline-block border-b border-dotted border-ink pb-0.5 transition-colors hover:text-muted"
        >
          {home.heroLink} →
        </Link>
      </div>

      <div
        ref={flashRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-50 bg-white opacity-0"
      />
    </section>
  )
}
