import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from '../lib/motion'
import { entries } from '../data/journal'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import SmartImage from './SmartImage'

const cards = entries.slice(0, 3)

export default function JournalTeaser() {
  const sectionRef = useRef(null)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    if (!sectionRef.current || reduced) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-journal-card]',
        { clipPath: 'inset(0 0 100% 0)' },
        {
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.9,
          ease: 'power4.out',
          stagger: 0.1,
          scrollTrigger: { trigger: sectionRef.current, start: 'top 78%', once: true },
        }
      )
    }, sectionRef)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section ref={sectionRef} className="page-shell pb-24 pt-16 md:pb-32 md:pt-24" aria-label="Journal">
      <div className="flex items-end justify-between border-b border-ink pb-3">
        <p className="mono-sm text-muted">07 / Journal</p>
        <Link to="/journal" className="mono-sm border-b border-dotted border-ink pb-0.5">
          All entries →
        </Link>
      </div>

      <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((entry) => (
          <Link key={entry.slug} to="/journal" data-journal-card className="journal-card group block">
            <div className="border border-ink p-2">
              <SmartImage
                id={entry.image}
                alt={entry.alt}
                ratio="4/5"
                sizes="(min-width: 1024px) 31vw, (min-width: 600px) 46vw, 92vw"
                imgClassName="transition-transform duration-700 ease-editorial group-hover:scale-[1.015]"
              />
            </div>
            <p className="mono-sm mt-3 text-muted">
              {entry.label}
            </p>
            <h3 className="mt-2 font-serif text-[28px] leading-none md:text-[32px]">{entry.title}</h3>
            <p className="mt-3 text-[14px] font-light leading-relaxed text-ink/75">
              {entry.excerpt}
            </p>
            <span className="mono-sm mt-4 inline-block border-b border-dotted border-ink pb-0.5">
              Read →
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
