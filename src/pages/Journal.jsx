import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE, ScrollTrigger, gsap } from '../lib/motion'
import { contents, entries, issue } from '../data/journal'
import { site } from '../data/site'
import { scrollState } from '../lib/scrollState'
import { useIsDesktop, usePrefersReducedMotion } from '../lib/useMediaQuery'
import SmartImage from '../components/SmartImage'
import GlitchImage from '../components/GlitchImage'
import BackHome from '../components/BackHome'

function ContentsPage() {
  return (
    <div className="absolute inset-0 flex flex-col bg-paper p-4 md:p-6">
      <div className="flex items-center justify-between border-b border-ink pb-2">
        <span className="mono-sm">Contents</span>
        <span className="mono-sm">No. {issue.number}</span>
      </div>
      <div className="mt-3 flex-1">
        {contents.map((item) => (
          <div
            key={item.number}
            className="grid grid-cols-[22px_1fr_auto] gap-2 border-b border-dotted border-ink py-2.5"
          >
            <span className="mono-sm text-muted">{item.number}</span>
            <div>
              <p className="font-display text-[16px] font-bold leading-none tracking-[-0.02em]">
                {item.title}
              </p>
              <p className="mono-sm mt-1 text-muted">{item.label}</p>
            </div>
            <div className="text-right">
              <p className="mono-sm">{item.page}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mono-sm mt-2 text-muted">
        Journal — {issue.season} {issue.year}
      </p>
    </div>
  )
}

export default function Journal() {
  const titleRef = useRef(null)
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const coverRef = useRef(null)
  const curlRef = useRef(null)
  const hintRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const isDesktop = useIsDesktop()
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const el = titleRef.current
    if (!el) return undefined
    if (reduced) {
      el.style.setProperty('--glitch', '0')
      return undefined
    }
    let current = 0.4
    const tick = () => {
      const target = 0.4 + Math.min(Math.abs(scrollState.velocity) / 30, 3.4)
      current += (target - current) * 0.12
      el.style.setProperty('--glitch', current.toFixed(2))
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [reduced])

  useLayoutEffect(() => {
    if (!isDesktop || reduced) {
      return undefined
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current,
          start: 'top 64px',
          end: '+=130%',
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })

      tl.to(coverRef.current, { rotationY: -180, ease: 'none' }, 0)
        .to(curlRef.current, { opacity: 0.9, ease: 'none' }, 0)
        .to(curlRef.current, { opacity: 0, ease: 'none' }, 0.55)
        .to(hintRef.current, { opacity: 0, ease: 'none' }, 0)
    }, sectionRef)

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 500)
    return () => {
      clearTimeout(refresh)
      ctx.revert()
    }
  }, [isDesktop, reduced])

  return (
    <div>
      <section className="page-shell pt-28 md:pt-36">
        <div className="flex items-center justify-between gap-4">
          <p className="mono-sm text-muted">Journal / Issue {issue.number}</p>
          <p className="mono-sm text-muted">{issue.season} — {issue.year}</p>
        </div>

        <h1
          ref={titleRef}
          data-text="JOURNAL"
          className="glitch-title display mt-3 text-[64px] leading-[0.85] md:text-[101px] lg:text-[170px]"
        >
          Journal
        </h1>

        <div className="mt-5 flex flex-col gap-4 border-t border-dotted border-ink pt-4 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-lg text-[15px] font-light leading-relaxed text-ink/75">{issue.intro}</p>
          <p className="mono-sm shrink-0 text-muted">
            Contents 01—{String(contents.length).padStart(2, '0')}
            <br />
            {issue.price}
            <br />
            {site.city}
          </p>
        </div>
      </section>

      <section ref={sectionRef} className="relative mt-10 md:mt-14">
        <div
          ref={stageRef}
          className="page-shell flex min-h-[78vh] items-center justify-center overflow-hidden py-10 md:overflow-visible"
        >
          <div className="w-full max-w-[340px] md:translate-x-[50%] lg:max-w-[400px] xl:max-w-[420px]">
            <div className="book relative aspect-[3/4] w-full border border-ink bg-paper">
              <ContentsPage />

              <div
                ref={coverRef}
                className="book-cover absolute inset-0 z-10"
                style={{
                  transform: `rotateY(${open ? -180 : 0}deg)`,
                  transition: isDesktop ? 'none' : 'transform 0.7s cubic-bezier(0.65, 0, 0.35, 1)',
                }}
              >
                <div className="book-face absolute inset-0 flex flex-col bg-paper p-3">
                  <div className="flex items-center justify-between pb-2">
                    <span className="mono-sm">Journal</span>
                    <span className="mono-sm">No. {issue.number}</span>
                  </div>

                  <div className="relative min-h-0 flex-1">
                    <GlitchImage
                      id={issue.cover}
                      alt={issue.coverAlt}
                      ratio="3/4"
                      className="!absolute inset-0 h-full w-full"
                      sizes="(min-width: 768px) 420px, 86vw"
                    />
                  </div>

                  <div className="flex items-end justify-between gap-3 pt-2">
                    <p className="font-serif text-[26px] leading-none md:text-[30px]">
                      {issue.title}
                    </p>
                    <p className="mono-sm shrink-0">{issue.price}</p>
                  </div>
                  <p className="mono-sm mt-1 text-muted">{issue.season} {issue.year}</p>
                </div>

                <div className="book-face book-back absolute inset-0 flex flex-col justify-between bg-paper p-5 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="mono-sm">Journal</span>
                    <span className="mono-sm">{issue.number}</span>
                  </div>
                  <div>
                    <p className="mono-sm text-muted">Editor’s note</p>
                    <p className="mt-2 max-w-[260px] text-[13px] font-light leading-relaxed text-ink/75">
                      {issue.editorNote}
                    </p>
                  </div>
                  <p className="mono-sm text-muted">
                    {site.city} — {issue.year}
                  </p>
                </div>

                <div ref={curlRef} className="page-curl pointer-events-none absolute inset-0 opacity-0" />
              </div>
            </div>

            <p ref={hintRef} className="mono-sm mt-4 hidden text-center text-muted md:block">
              Scroll to open the issue ↓
            </p>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="mono-sm mx-auto mt-4 block border-b border-dotted border-ink pb-1 md:hidden"
              aria-expanded={open}
            >
              {open ? 'Close the issue' : 'Open the issue'}
            </button>
          </div>
        </div>
      </section>

      <section className="page-shell py-20 md:py-section" aria-label="Journal entries">
        <div className="flex items-end justify-between border-b border-ink pb-3">
          <p className="mono-sm text-muted">Entries</p>
          <p className="mono-sm text-muted">{String(entries.length).padStart(2, '0')} entries</p>
        </div>

        {entries.map((entry, i) => {
          const isOpen = expanded === i
          return (
            <article
              key={entry.slug}
              className="grid gap-6 border-b border-dotted border-ink py-10 md:grid-cols-12 md:gap-8 md:py-14"
            >
              <div className="md:col-span-5">
                <div className="border border-ink p-2">
                  <SmartImage
                    id={entry.image}
                    alt={entry.alt}
                    ratio="4/5"
                    sizes="(min-width: 768px) 40vw, 100vw"
                    imgClassName="transition-transform duration-700 ease-editorial hover:scale-[1.015]"
                  />
                </div>
                <p className="mono-sm mt-2 text-muted">Fig. {String(i + 1).padStart(2, '0')} — {entry.label}</p>
              </div>

              <div className="flex flex-col justify-between md:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <p className="mono-sm text-muted">
                      {entry.number} / {entry.label}
                    </p>
                  </div>
                  <h2 className="mt-3 font-display text-[32px] font-bold uppercase leading-[0.95] tracking-[-0.03em] md:text-[42px]">
                    {entry.title}
                  </h2>
                  <p className="mt-4 max-w-xl text-[15px] font-light leading-relaxed text-ink/80">
                    {entry.excerpt}
                  </p>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.65, 0, 0.35, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-5 space-y-4 border-t border-dotted border-ink pt-4">
                          {entry.body.map((paragraph) => (
                            <p key={paragraph} className="text-[14px] font-light leading-relaxed text-ink/75">
                              {paragraph}
                            </p>
                          ))}
                          {entry.projectSlug && (
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                              <Link
                                to={`/work/${entry.projectSlug}`}
                                className="mono-sm border-b border-dotted border-ink pb-0.5 transition-colors hover:text-muted"
                              >
                                View the project →
                              </Link>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="mono-sm mt-6 w-fit border-b border-dotted border-ink pb-1 transition-colors hover:text-muted"
                >
                  {isOpen ? 'Close the entry' : 'Read more'}
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <BackHome />
    </div>
  )
}
