import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from '../lib/motion'
import { site } from '../data/site'
import Reveal from './Reveal'
import home from '../content/home.json'

const PULL = 8

export default function ContactCTA() {
  const buttonRef = useRef(null)

  const onMove = (e) => {
    const button = buttonRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * PULL * 2
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * PULL * 2
    gsap.to(button, {
      x: Math.max(-PULL, Math.min(PULL, dx)),
      y: Math.max(-PULL, Math.min(PULL, dy)),
      duration: 0.45,
      ease: 'power3.out',
      overwrite: true,
    })
  }

  const onLeave = () => {
    if (!buttonRef.current) return
    gsap.to(buttonRef.current, { x: 0, y: 0, duration: 0.6, ease: 'power3.out', overwrite: true })
  }

  return (
    <section className="page-shell pb-24 pt-10 md:pb-32 md:pt-16" aria-label="Contact">
      <div className="border-t border-ink pt-8">
        <p className="mono-sm text-muted">08 / Contact</p>

        <Reveal>
          <h2 className="contact-display mt-5">{home.contactHeadline}</h2>
        </Reveal>

        <div className="mt-12 flex flex-col gap-10 border-t border-dotted border-ink pt-6 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="mono-sm text-muted">Write</p>
            <a
              href={`mailto:${site.email}`}
              className="mt-2 block w-fit border-b border-dotted border-ink pb-1 font-serif text-[26px] leading-none transition-colors hover:text-muted sm:text-[34px]"
            >
              {site.email}
            </a>
            <p className="mono-sm mt-5 max-w-[280px] leading-relaxed text-muted">
              {site.address[0]}
              <br />
              {site.address[1]}
            </p>
          </div>

          <div
            className="flex md:justify-end"
            onPointerMove={onMove}
            onPointerLeave={onLeave}
          >
            <Link
              ref={buttonRef}
              to="/contact"
              className="inline-flex h-[52px] items-center justify-center rounded-btn border border-ink bg-panel px-[32px] py-[18px] font-mono text-[10px] uppercase tracking-[0.12em] text-ink transition-colors duration-300 hover:bg-ink hover:text-paper"
            >
              Get in touch
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
