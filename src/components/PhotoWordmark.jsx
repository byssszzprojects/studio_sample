import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useLocation } from 'react-router-dom'
import { gsap } from '../lib/motion'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import { wordmarkPhotos } from '../data/wordmarkPhotos'

const WORD = 'MAREK'
const LETTERS = WORD.split('')
const FONT_SIZE = 200
const TRACKING = -0.03
const LETTER_SPACING = FONT_SIZE * TRACKING
const PAD = 8
const X = 8
const INK = '#111319'
const FONT_FAMILY = "'Inter Tight', 'Helvetica Neue', Arial, sans-serif"
const NORMAL_INTERVAL = 3200
const STAGGER = 450
const REDUCED_INTERVAL = 6000

/**
 * MAREK, drawn as five letter-shaped windows onto a rotating photo pool.
 *
 * One SVG, its viewBox measured from the word's own bbox, so the word can
 * never be cropped. Each letter is a clip path over a column of two images;
 * every column runs its own delayed-call loop so no single ticker can stop
 * the word.
 */
const PhotoWordmark = forwardRef(function PhotoWordmark(
  { variant = 'hero', maxHeight, fit = null, className = '' },
  ref
) {
  const rootRef = useRef(null)
  const svgRef = useRef(null)
  const measureRef = useRef(null)
  const imgRefs = useRef([])
  const letterRefs = useRef([])
  const columnsRef = useRef(LETTERS.map(() => ({ front: 0, current: null, last: 0 })))
  const layoutRef = useRef(null)
  const swapRef = useRef(null)
  const timersRef = useRef([])
  const activeRef = useRef(variant !== 'footer')
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, 'wm')
  const reduced = usePrefersReducedMotion()
  const { key: routeKey } = useLocation()

  const [layout, setLayout] = useState(null)
  const [poolReady, setPoolReady] = useState(false)
  const [fitSize, setFitSize] = useState(null)

  const setRefs = (node) => {
    rootRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }

  /* ---- measure the word, set the viewBox to its own bounding box + 4px ---- */
  const measure = useCallback(() => {
    const text = measureRef.current
    if (!text) return
    let box
    try {
      box = text.getBBox()
    } catch {
      return
    }
    if (!box || box.width < 1 || box.height < 1) return

    const extents = []
    for (let i = 0; i < LETTERS.length; i += 1) {
      try {
        extents.push(text.getExtentOfChar(i))
      } catch {
        extents.push({ x: box.x, width: 0 })
      }
    }

    const cols = extents.map((ext, i) => {
      const prev = extents[i - 1]
      const next = extents[i + 1]
      /* The first and last windows reach past the advance width: negative
         tracking makes the outer glyphs' ink overhang the text box. */
      const start = i === 0 ? box.x - PAD : (prev.x + prev.width + ext.x) / 2
      const end =
        i === LETTERS.length - 1
          ? box.x + box.width + PAD
          : (ext.x + ext.width + next.x) / 2
      return { x: start, width: Math.max(1, end - start), glyphX: ext.x }
    })

    /* getBBox() reports the font's em box on some engines. The canvas metrics
       give the real ink height, so the viewBox hugs the capitals. */
    let ascent = FONT_SIZE * 0.73
    let descent = 0
    try {
      const canvas = document.createElement('canvas').getContext('2d')
      canvas.font = `700 ${FONT_SIZE}px ${FONT_FAMILY}`
      const metrics = canvas.measureText(WORD)
      if (metrics.actualBoundingBoxAscent > 0) {
        ascent = metrics.actualBoundingBoxAscent
        descent = Math.max(0, metrics.actualBoundingBoxDescent || 0)
      }
    } catch {
      /* keep the 0.73em estimate */
    }
    const textY = FONT_SIZE - ascent
    const h = ascent + descent

    const next = {
      vb: [box.x - PAD, textY - PAD, box.width + PAD * 2, h + PAD * 2],
      textY,
      h,
      baseline: FONT_SIZE,
      cols,
    }

    const prev = layoutRef.current
    const same =
      prev &&
      Math.abs(prev.vb[0] - next.vb[0]) < 0.5 &&
      Math.abs(prev.vb[1] - next.vb[1]) < 0.5 &&
      Math.abs(prev.vb[2] - next.vb[2]) < 0.5 &&
      Math.abs(prev.vb[3] - next.vb[3]) < 0.5 &&
      prev.cols.every(
        (col, i) =>
          Math.abs(col.x - cols[i].x) < 0.5 && Math.abs(col.width - cols[i].width) < 0.5
      )
    if (same) return

    layoutRef.current = next
    setLayout(next)
  }, [])

  /**
   * Fit the measured word to the hero box: min(viewport − 64px, 1100px) wide
   * and at most 34vh tall, using whichever scale is smaller. Old inline sizes
   * are cleared before the viewBox is read, and the SVG paints outside its
   * own box, so no letter can ever be cropped by the edge of the screen.
   */
  const computeFit = useCallback(() => {
    if (!fit) return
    const svg = svgRef.current
    const vb = svg?.viewBox?.baseVal
    if (!svg || !vb || !vb.width || !vb.height) return
    svg.style.width = ''
    svg.style.height = ''
    const gutter = fit.gutter ?? 32
    /* The real layout width, not innerWidth: a reserved scrollbar gutter (or
       any scrollbar) makes the page narrower than the window. */
    const measured = typeof fit.measureWidth === 'function' ? fit.measureWidth() : 0
    const viewport = measured || document.documentElement.clientWidth || window.innerWidth
    const availW = Math.min(viewport - gutter * 2, fit.maxWidth ?? Infinity)
    const availH = window.innerHeight * (fit.maxHeightVh ?? 1)
    if (availW <= 0 || availH <= 0) return
    const scale = Math.min(availW / vb.width, availH / vb.height)
    if (!Number.isFinite(scale) || scale <= 0) return
    const width = Math.floor(vb.width * scale * 100) / 100
    const height = Math.floor(vb.height * scale * 100) / 100
    /* Write the size back in the same frame the old one was cleared, so the
       SVG is never briefly unsized between the measurement and the render. */
    svg.style.width = `${width}px`
    svg.style.height = `${height}px`
    setFitSize({ width, height })
  }, [fit])

  useLayoutEffect(() => {
    if (!fit) return undefined
    let raf = 0
    const run = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(computeFit)
    }
    run()

    const ready = document.fonts?.ready
    ready?.then(run).catch(() => {})

    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(run, 120)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [fit, computeFit])

  /* The viewBox changes once the web font lands: refit to the new bbox. */
  useLayoutEffect(() => {
    computeFit()
  }, [layout, computeFit])

  useLayoutEffect(() => {
    let raf = 0
    const run = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    run()

    const ready = document.fonts?.ready
    ready?.then(run).catch(() => {})
    document.fonts
      ?.load?.(`700 ${FONT_SIZE}px 'Inter Tight'`)
      .then(run)
      .catch(() => {})

    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(run, 200)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [measure])

  /* ---- preload + decode the pool before any photo is swapped in ---- */
  useEffect(() => {
    let cancelled = false
    const images = wordmarkPhotos.map((src) => {
      const img = new Image()
      img.src = src
      return img
    })
    Promise.all(images.map((img) => img.decode().catch(() => {}))).then(() => {
      if (!cancelled) setPoolReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  /* ---- the per-column loops, watchdog and footer gating ---- */
  useEffect(() => {
    if (!layout || !poolReady) return undefined
    const h = layout.h
    const isFooter = variant === 'footer'
    const interval = reduced ? REDUCED_INTERVAL : NORMAL_INTERVAL
    const stagger = reduced ? 0 : STAGGER

    /* First frame: every column shows a different photograph. */
    columnsRef.current.forEach((col, i) => {
      const els = imgRefs.current[i]
      if (!els?.[0] || !els[1]) return
      const first = wordmarkPhotos[i % wordmarkPhotos.length]
      col.front = 0
      col.current = first
      col.last = performance.now()
      els[0].setAttribute('href', first)
      els[0].setAttribute('y', '0')
      els[0].removeAttribute('opacity')
      els[1].removeAttribute('href')
      els[1].setAttribute('y', String(h))
      els[1].removeAttribute('opacity')
    })

    const pick = (index) => {
      const taken = new Set()
      columnsRef.current.forEach((col, i) => {
        if (i !== index && col.current) taken.add(col.current)
      })
      const options = wordmarkPhotos.filter((src) => !taken.has(src))
      const pool = options.length ? options : wordmarkPhotos
      return pool[Math.floor(Math.random() * pool.length)]
    }

    const swap = (index, { duration = 1.1, force = false } = {}) => {
      if (!force && !activeRef.current) return
      const els = imgRefs.current[index]
      const col = columnsRef.current[index]
      if (!els?.[0] || !els[1]) return

      const nextIndex = 1 - col.front
      const nextEl = els[nextIndex]
      const curEl = els[col.front]
      const src = pick(index)
      if (!src) return

      /* Paint the incoming frame above the outgoing one, whatever its ref order. */
      if (nextEl.parentNode) nextEl.parentNode.appendChild(nextEl)

      gsap.killTweensOf([nextEl, curEl])
      nextEl.setAttribute('href', src)

      if (reduced) {
        gsap.set(nextEl, { attr: { y: 0 }, opacity: 0 })
        gsap.set(curEl, { attr: { y: 0 }, opacity: 1 })
        gsap.to(nextEl, { opacity: 1, duration: 0.9, ease: 'power2.out' })
        gsap.to(curEl, { opacity: 0, duration: 0.9, ease: 'power2.out' })
      } else {
        gsap.set(nextEl, { attr: { y: h }, opacity: 1 })
        gsap.set(curEl, { attr: { y: 0 }, opacity: 1 })
        gsap
          .timeline({ defaults: { ease: 'power3.inOut' } })
          .to(nextEl, { attr: { y: 0 }, duration }, 0)
          .to(curEl, { attr: { y: -h * 0.3 }, duration }, 0)
      }

      col.front = nextIndex
      col.current = src
      col.last = performance.now()
    }
    swapRef.current = swap

    const stopTimers = () => {
      timersRef.current.forEach((call) => call?.kill())
      timersRef.current = []
    }

    const schedule = (index, delay) => {
      timersRef.current[index]?.kill()
      timersRef.current[index] = gsap.delayedCall(delay, () => {
        if (!activeRef.current) {
          schedule(index, 1)
          return
        }
        swap(index)
        schedule(index, interval / 1000)
      })
    }

    const startAll = (immediate = false) => {
      stopTimers()
      columnsRef.current.forEach((col) => {
        col.last = performance.now()
      })
      if (immediate) LETTERS.forEach((_, i) => swap(i, { duration: 0.9, force: true }))
      LETTERS.forEach((_, i) => schedule(i, (interval + i * stagger) / 1000))
    }

    let observer = null
    if (isFooter) {
      activeRef.current = false
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting)
          const wasActive = activeRef.current
          activeRef.current = visible
          if (visible && !wasActive) startAll(true)
        },
        { rootMargin: '100% 0px 100% 0px' }
      )
      if (rootRef.current) observer.observe(rootRef.current)
    } else {
      activeRef.current = true
      startAll(false)
    }

    const watchdog = window.setInterval(() => {
      if (!activeRef.current || document.hidden) return
      const now = performance.now()
      columnsRef.current.forEach((col, i) => {
        if (now - col.last > 8000) {
          console.warn('wordmark watchdog')
          swap(i, { force: true })
        }
      })
    }, 5000)

    const onVisibility = () => {
      if (document.hidden) return
      if (isFooter && !activeRef.current) return
      startAll(false)
    }
    document.addEventListener('visibilitychange', onVisibility)

    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        if (isFooter && !activeRef.current) return
        startAll(false)
      }, 220)
    }
    window.addEventListener('resize', onResize)

    return () => {
      stopTimers()
      swapRef.current = null
      observer?.disconnect()
      window.clearInterval(watchdog)
      window.clearTimeout(resizeTimer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
    }
  }, [layout, poolReady, reduced, variant, routeKey])

  /* ---- footer: letters wave up, staggered, on entry ---- */
  useEffect(() => {
    if (variant !== 'footer' || reduced || !layout) return undefined
    const letters = letterRefs.current.filter(Boolean)
    if (!letters.length) return undefined
    gsap.set(letters, { y: 12 })

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        gsap.to(letters, {
          y: 0,
          duration: 0.9,
          ease: 'power4.out',
          stagger: 0.06,
          overwrite: true,
        })
      },
      { threshold: 0.2 }
    )
    if (rootRef.current) observer.observe(rootRef.current)
    return () => {
      observer.disconnect()
      gsap.killTweensOf(letters)
    }
  }, [variant, reduced, layout])

  /* ---- desktop hover: the hovered column swaps at once, 0.6s ---- */
  const hoverSwap = (event, index) => {
    if (reduced) return
    if (event.pointerType && event.pointerType !== 'mouse') return
    const col = columnsRef.current[index]
    if (!col?.current) return
    if (performance.now() - col.last < 500) return
    swapRef.current?.(index, { duration: 0.6, force: true })
  }

  const textProps = {
    fontFamily: FONT_FAMILY,
    fontWeight: 700,
    fontSize: FONT_SIZE,
    letterSpacing: LETTER_SPACING,
  }

  return (
    <div ref={setRefs} className={`pw-root ${className}`}>
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={layout ? layout.vb.join(' ') : undefined}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
        style={{
          display: 'block',
          width: fitSize ? `${fitSize.width}px` : '100%',
          height: fitSize ? `${fitSize.height}px` : 'auto',
          maxHeight,
        }}
      >
        {layout && (
          <defs>
            {layout.cols.map((col, i) => (
              <clipPath
                key={`clip-${i}`}
                id={`${uid}-clip-${i}`}
                clipPathUnits="userSpaceOnUse"
              >
                <text x={col.glyphX} y={layout.baseline} {...textProps}>
                  {LETTERS[i]}
                </text>
              </clipPath>
            ))}
          </defs>
        )}

        {layout &&
          layout.cols.map((col, i) => (
            <g
              key={`letter-${i}`}
              ref={(el) => {
                letterRefs.current[i] = el
              }}
              data-pw-letter={i}
              onPointerEnter={(event) => hoverSwap(event, i)}
            >
              <g clipPath={`url(#${uid}-clip-${i})`}>
                <rect
                  x={col.x}
                  y={layout.textY}
                  width={col.width}
                  height={layout.h}
                  fill={INK}
                />
                <svg
                  x={col.x}
                  y={layout.textY}
                  width={col.width}
                  height={layout.h}
                  overflow="hidden"
                >
                  <image
                    ref={(el) => {
                      if (!imgRefs.current[i]) imgRefs.current[i] = []
                      imgRefs.current[i][0] = el
                    }}
                    x="0"
                    y="0"
                    width={col.width}
                    height={layout.h}
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <image
                    ref={(el) => {
                      if (!imgRefs.current[i]) imgRefs.current[i] = []
                      imgRefs.current[i][1] = el
                    }}
                    x="0"
                    y="0"
                    width={col.width}
                    height={layout.h}
                    preserveAspectRatio="xMidYMid slice"
                  />
                </svg>
              </g>
              <text
                x={col.glyphX}
                y={layout.baseline}
                fill="none"
                stroke={INK}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                {...textProps}
              >
                {LETTERS[i]}
              </text>
            </g>
          ))}

        <text
          ref={measureRef}
          data-pw-measure
          x={X}
          y={FONT_SIZE}
          fill="none"
          opacity="0"
          aria-hidden="true"
          {...textProps}
        >
          {WORD}
        </text>

        <text
          data-pw-solid
          x={X}
          y={FONT_SIZE}
          fill={INK}
          opacity="0"
          aria-hidden="true"
          {...textProps}
        >
          {WORD}
        </text>
      </svg>
    </div>
  )
})

export default PhotoWordmark
