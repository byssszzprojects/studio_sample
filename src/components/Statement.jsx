import { Fragment, useEffect, useRef } from 'react'
import SplitType from 'split-type'
import { gsap, ScrollTrigger } from '../lib/motion'
import home from '../content/home.json'
import { wallTiles } from '../data/wall'
import { photoFile, photoSrcSet } from '../lib/photos'
import { useIsDesktop, usePrefersReducedMotion } from '../lib/useMediaQuery'

const LEAD = home.statement
const BODY = home.statementBody
const MARKER = /^\{img:(\d+)\}$/

/* Inline photographs, addressed by the {img:N} markers in the copy itself.
   A marker with no photograph behind it renders nothing at all. */
const SLOT_PHOTOS = [wallTiles[3], wallTiles[11], wallTiles[17]].filter(Boolean)

function Words({ text }) {
  const words = text.split(' ')
  return words.map((word, i) => {
    const space = i < words.length - 1 ? ' ' : ''
    const match = MARKER.exec(word)
    if (!match) {
      return (
        <Fragment key={i}>
          {word}
          {space}
        </Fragment>
      )
    }
    const photo = SLOT_PHOTOS[Number(match[1]) - 1]
    if (!photo) return <Fragment key={i}>{space}</Fragment>
    return (
      <Fragment key={i}>
        <span className="statement-img" data-statement-img>
          <img
            src={photoFile(photo, 800, 'webp')}
            srcSet={photoSrcSet(photo, 'webp')}
            sizes="(min-width: 768px) 260px, 150px"
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            decoding="async"
            draggable="false"
          />
        </span>
        {space}
      </Fragment>
    )
  })
}

function inView(el, ratio) {
  if (!el) return false
  return el.getBoundingClientRect().top < window.innerHeight * ratio
}

export default function Statement() {
  const sectionRef = useRef(null)
  const textRef = useRef(null)
  const captionRef = useRef(null)
  const reduced = usePrefersReducedMotion()
  const isDesktop = useIsDesktop()

  useEffect(() => {
    const section = sectionRef.current
    const el = textRef.current
    if (!section || !el) return undefined

    let cancelled = false
    let split = null
    let ctx = null
    let resizeTimer = 0

    const teardown = () => {
      split?.revert()
      split = null
      ctx?.revert()
      ctx = null
    }

    const build = async () => {
      teardown()
      if (document.fonts?.ready) {
        try {
          await document.fonts.ready
        } catch {
          /* keep going with the fallback metrics */
        }
      }
      if (cancelled) return

      split = new SplitType(el, {
        types: 'lines,words',
        lineClass: 'stmt-line',
        wordClass: 'stmt-word',
      })

      /* SplitType drops the whitespace at each line break. Put it back, so the
         paragraph's text is still the copy itself, word for word. */
      split.lines?.forEach((line, i) => {
        if (i < split.lines.length - 1) line.appendChild(document.createTextNode(' '))
      })

      if (reduced) {
        gsap.set(split.words, { opacity: 1, yPercent: 0, rotate: 0 })
        gsap.set(section.querySelectorAll('.statement-img'), { width: '4.2em' })
        gsap.set(captionRef.current, { opacity: 1 })
        ScrollTrigger.refresh()
        return
      }

      ctx = gsap.context(() => {
        gsap.set(split.words, { yPercent: 110, rotate: 4 })
        gsap.set(section.querySelectorAll('.statement-img'), { width: 0 })

        /* Entry: words rise into their line masks once, at 75% in view. */
        const entry = gsap.to(split.words, {
          yPercent: 0,
          rotate: 0,
          duration: 1,
          ease: 'power4.out',
          stagger: 0.04,
          paused: true,
        })
        /* A rebuild while the section is already on screen must still play it. */
        if (inView(section, 0.75)) entry.play()
        else
          ScrollTrigger.create({
            trigger: section,
            start: 'top 25%',
            once: true,
            onEnter: () => entry.play(),
          })

        /* Scrub: 15% → 100% ink, left to right. */
        gsap.fromTo(
          split.words,
          { opacity: 0.15 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.06,
            scrollTrigger: {
              trigger: el,
              start: 'top 70%',
              end: 'bottom 40%',
              scrub: 1,
            },
          }
        )

        /* Inline photographs: open from zero, then drift against the text. */
        section.querySelectorAll('.statement-img').forEach((wrap) => {
          if (inView(wrap, 0.92)) {
            gsap.set(wrap, { width: '4.2em' })
          } else {
            gsap.to(wrap, {
              width: '4.2em',
              duration: 0.9,
              ease: 'power4.out',
              scrollTrigger: { trigger: wrap, start: 'top 92%', once: true },
            })
          }
          gsap.fromTo(
            wrap.querySelector('img'),
            { y: 20 },
            {
              y: -20,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            }
          )
        })

        /* Caption last. */
        if (inView(captionRef.current, 0.94)) {
          gsap.set(captionRef.current, { opacity: 1, y: 0 })
        } else {
          gsap.fromTo(
            captionRef.current,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.6,
              ease: 'power2.out',
              scrollTrigger: { trigger: captionRef.current, start: 'top 94%', once: true },
            }
          )
        }

        /* Hover: the word lifts and turns accent red. */
        if (isDesktop) {
          split.words.forEach((word) => {
            word.setAttribute('data-cursor', 'word')
            const onEnter = () => gsap.to(word, { y: -6, color: '#F73326', duration: 0.3, overwrite: true })
            const onLeave = () => gsap.to(word, { y: 0, color: '#111319', duration: 0.3, overwrite: true })
            word.addEventListener('pointerenter', onEnter)
            word.addEventListener('pointerleave', onLeave)
          })
        }
      }, section)

      /* The split changes the paragraph's height, so later triggers must remeasure. */
      ScrollTrigger.refresh()
    }

    build()

    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(async () => {
        await build()
        ScrollTrigger.refresh()
      }, 200)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelled = true
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      teardown()
    }
  }, [reduced, isDesktop])

  return (
    <section ref={sectionRef} className="statement" aria-label="Statement">
      <p className="mono-sm text-muted">02 / Statement</p>

      <div>
        <p ref={textRef} className="statement-text" data-statement-text>
          <Words text={LEAD} />
        </p>
        <p className="statement-body" data-statement-body>
          {BODY}
        </p>
      </div>

      <p ref={captionRef} className="mono-sm mt-16 text-muted">
        {home.caption}
      </p>
    </section>
  )
}
