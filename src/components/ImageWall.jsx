import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap, ScrollTrigger } from '../lib/motion'
import { photoFile, photoSrcSet } from '../lib/photos'
import { wallSpares, wallTiles } from '../data/wall'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'

const COLUMN_OFFSETS = {
  5: ['-3vh', '-18vh', '-6vh', '-22vh', '-10vh'],
  3: ['-8vh', '-2vh', '-16vh'],
  2: ['-3vh', '-14vh'],
}

const SIZES = '(min-width: 1024px) 21vw, (min-width: 768px) 34vw, 51vw'

function getColumnCount() {
  if (typeof window === 'undefined') return 5
  if (window.matchMedia('(min-width: 1024px)').matches) return 5
  if (window.matchMedia('(min-width: 768px)').matches) return 3
  return 2
}

function useColumnCount() {
  const [count, setCount] = useState(getColumnCount)

  useEffect(() => {
    const lg = window.matchMedia('(min-width: 1024px)')
    const md = window.matchMedia('(min-width: 768px)')
    const update = () => setCount(lg.matches ? 5 : md.matches ? 3 : 2)
    update()
    lg.addEventListener('change', update)
    md.addEventListener('change', update)
    return () => {
      lg.removeEventListener('change', update)
      md.removeEventListener('change', update)
    }
  }, [])

  return count
}

function WallTile({ tile, index, onDecoded, onImgLoad }) {
  const imgRef = useRef(null)
  const [photo, setPhoto] = useState(tile)
  const [decoded, setDecoded] = useState(false)
  const attempts = useRef(0)

  /* Never reveal a tile before its photograph has decoded. */
  const settle = useCallback(async () => {
    const img = imgRef.current
    if (!img) return
    try {
      if (typeof img.decode === 'function') await img.decode()
    } catch {
      return
    }
    setDecoded(true)
    onDecoded(index)
    onImgLoad()
  }, [index, onDecoded, onImgLoad])

  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth) settle()
  }, [settle, photo])

  const onError = () => {
    const img = imgRef.current
    if (!img) return
    attempts.current += 1
    if (attempts.current === 1) {
      img.src = `${photoFile(photo, 1200, 'webp')}?retry=1`
      return
    }
    const spare = wallSpares[index % wallSpares.length]
    if (spare && spare.file !== photo.file) setPhoto({ ...spare, slug: tile.slug, caption: tile.caption })
  }

  return (
    <Link
      to={`/work/${tile.slug}`}
      className="wall-tile"
      style={{ aspectRatio: photo.ratio }}
      data-wall-tile
      data-tile-index={index}
      data-cursor="view"
      aria-label={`${tile.caption.replace(' · ', ' — ')} — open project`}
    >
      <div className="wall-tile-face">
        <picture>
          <source type="image/avif" srcSet={photoSrcSet(photo, 'avif')} sizes={SIZES} />
          <img
            ref={imgRef}
            src={photoFile(photo, 1200, 'webp')}
            srcSet={photoSrcSet(photo, 'webp')}
            sizes={SIZES}
            width={photo.width}
            height={photo.height}
            alt={tile.caption}
            loading={index < 6 ? 'eager' : 'lazy'}
            decoding="async"
            draggable="false"
            onLoad={settle}
            onError={onError}
            className={decoded ? 'is-loaded' : ''}
          />
        </picture>
        <span className="wall-tile-caption">{tile.caption}</span>
      </div>
    </Link>
  )
}

export default function ImageWall() {
  const sectionRef = useRef(null)
  const gridRef = useRef(null)
  const columnRefs = useRef([])
  const fullRef = useRef(null)
  const fullFrameRef = useRef(null)
  const fullImageRef = useRef(null)
  const fullCaptionRef = useRef(null)
  const refreshTimer = useRef(0)
  const tileState = useRef(new Map())
  const reduceMotion = usePrefersReducedMotion()
  const columnCount = useColumnCount()

  const columns = useMemo(() => {
    const out = Array.from({ length: columnCount }, () => [])
    wallTiles.forEach((tile, index) => out[index % columnCount].push({ ...tile, index }))
    return out
  }, [columnCount])

  const centerColumnIndex = Math.floor(columnCount / 2)
  const centerIndex = useMemo(() => {
    const column = columns[centerColumnIndex] || []
    const photo = column[0]
    return photo ? photo.index : -1
  }, [columns, centerColumnIndex])
  const centerTile = centerIndex >= 0 ? wallTiles[centerIndex] : null

  const offsetList = COLUMN_OFFSETS[columnCount] || COLUMN_OFFSETS[5]

  const onImgLoad = useCallback(() => {
    window.clearTimeout(refreshTimer.current)
    refreshTimer.current = window.setTimeout(() => ScrollTrigger.refresh(), 160)
  }, [])

  useEffect(() => () => window.clearTimeout(refreshTimer.current), [])

  const stateFor = (el) => {
    if (!tileState.current.has(el)) {
      tileState.current.set(el, { inView: false, decoded: false, revealed: false })
    }
    return tileState.current.get(el)
  }

  const reveal = useCallback((el, order = 0) => {
    const state = stateFor(el)
    if (!state.inView || !state.decoded || state.revealed) return
    state.revealed = true
    gsap.to(el, {
      clipPath: 'inset(0% 0 0 0)',
      duration: 0.9,
      delay: Math.min(order, 10) * 0.06,
      ease: 'power4.out',
    })
  }, [])

  const onDecoded = useCallback(
    (index) => {
      const el = gridRef.current?.querySelector(`[data-tile-index="${index}"]`)
      if (!el) return
      stateFor(el).decoded = true
      reveal(el, 0)
    },
    [reveal]
  )

  /* Column drift, wall rise, decode-gated reveals, header blend switch. */
  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section || reduceMotion) return undefined

    const drift = columnCount === 2 ? 6 : 12

    const ctx = gsap.context(() => {
      columnRefs.current.filter(Boolean).forEach((column, i) => {
        const up = i % 2 === 0
        gsap.fromTo(
          column,
          { yPercent: up ? drift : -drift },
          {
            yPercent: up ? -drift : drift,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom bottom',
              scrub: columnCount === 2 ? 1.4 : 1,
            },
          }
        )
      })

      gsap.fromTo(
        gridRef.current,
        { y: '16vh' },
        {
          y: '0vh',
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true },
        }
      )

      gsap.set('[data-wall-tile]', { clipPath: 'inset(100% 0 0 0)' })

      ScrollTrigger.batch('[data-wall-tile]', {
        start: 'top 96%',
        once: true,
        onEnter: (batch) =>
          batch.forEach((el, order) => {
            stateFor(el).inView = true
            reveal(el, order)
          }),
      })

      /* A rebuild (breakpoint change) can land the wall already on screen. */
      section.querySelectorAll('[data-wall-tile]').forEach((el, order) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          stateFor(el).inView = true
          reveal(el, order)
        }
      })
    }, section)

    return () => {
      ctx.revert()
      document.documentElement.dataset.wall = ''
      gsap.set('[data-wall-tile]', { clearProps: 'clipPath' })
      tileState.current.clear()
    }
  }, [columnCount, reduceMotion, reveal])

  /* The full-bleed image after the wall. One sticky frame and one scrubbed
     timeline that is a pure function of scroll position, so going up and down
     always lands on the same frame. */
  useLayoutEffect(() => {
    const section = fullRef.current
    const frame = fullFrameRef.current
    const image = fullImageRef.current
    const caption = fullCaptionRef.current
    if (!section || !frame || !image || !caption) return undefined

    const ctx = gsap.context(() => {
      if (reduceMotion) {
        gsap.set(frame, { clipPath: 'inset(0%)' })
        gsap.set(image, { scale: 1 })
        gsap.set(caption, { opacity: 1 })
        return
      }

      gsap.set(frame, { clipPath: 'inset(18% 28% 18% 28%)' })
      gsap.set(image, { scale: 1.15 })
      gsap.set(caption, { opacity: 0 })

      /* GSAP cannot interpolate the four-value clip-path shorthand reliably
         (it collapses matching pairs to two values), so drive the four
         insets through a proxy and write the full four-value string. */
      const clip = { top: 18, right: 28, bottom: 18, left: 28 }
      const applyClip = () => {
        frame.style.clipPath = `inset(${clip.top}% ${clip.right}% ${clip.bottom}% ${clip.left}%)`
      }

      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .to(
          clip,
          {
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            duration: 1,
            onUpdate: applyClip,
          },
          0
        )
        .to(image, { scale: 1, duration: 1 }, 0)
        .to(caption, { opacity: 1, duration: 0.25 }, 0.75)
    }, section)

    const refresh = () => ScrollTrigger.refresh()
    Promise.all(
      Array.from(section.querySelectorAll('img')).map((img) =>
        typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve()
      )
    ).then(refresh)
    document.fonts?.ready.then(refresh).catch(() => {})

    return () => ctx.revert()
  }, [reduceMotion, centerTile])

  return (
    <>
      <section ref={sectionRef} className="wall" aria-label="Marek image wall">
        <div className="wall-pin">
          <div ref={gridRef} className="wall-grid">
            {columns.map((column, i) => (
              <div
                key={i}
                ref={(el) => {
                  columnRefs.current[i] = el
                }}
                className="wall-col"
                style={{ marginTop: offsetList[i] }}
              >
                {column.map((tile) => (
                  <WallTile
                    key={tile.index}
                    tile={tile}
                    index={tile.index}
                    onDecoded={onDecoded}
                    onImgLoad={onImgLoad}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section ref={fullRef} className="wall-full" data-wall-full aria-label="Marek, in motion">
        <div className="wall-full-sticky">
          <div ref={fullFrameRef} className="wall-full-frame">
            {centerTile && (
              <picture>
                <source type="image/avif" srcSet={photoSrcSet(centerTile, 'avif')} sizes="100vw" />
                <img
                  ref={fullImageRef}
                  src={photoFile(centerTile, 1600, 'webp')}
                  srcSet={photoSrcSet(centerTile, 'webp')}
                  sizes="100vw"
                  alt=""
                  decoding="async"
                  draggable="false"
                />
              </picture>
            )}
          </div>
          <p ref={fullCaptionRef} className="wall-full-meta">
            {centerTile ? centerTile.caption : 'MAREK'} — IN MOTION
          </p>
        </div>
      </section>
    </>
  )
}
