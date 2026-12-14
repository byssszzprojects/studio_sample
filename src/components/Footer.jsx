import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import SplitType from 'split-type'
import { site } from '../data/site'
import { gsap, ScrollTrigger } from '../lib/motion'
import PhotoWordmark from './PhotoWordmark'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import { usableHref } from '../lib/content'

const sitemap = [
  { label: 'Home', to: '/' },
  { label: 'Works', to: '/works' },
  { label: 'Selected', to: '/selected' },
  { label: 'Journal', to: '/journal' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export default function Footer() {
  const footerRef = useRef(null)
  const emailRef = useRef(null)
  const toastTimer = useRef(0)
  const [copied, setCopied] = useState(false)
  const { scrollTo } = useSmoothScroll()
  const reduced = usePrefersReducedMotion()
  const mailto = usableHref(site.email, (email) => `mailto:${email}`)

  /* Header and filter pill step aside once the curtain footer is revealed.
     The footer is sticky inside the last viewport, so its own top edge is on
     screen from page load — key the trigger to the end of the page instead. */
  useEffect(() => {
    if (!footerRef.current) return undefined
    const trigger = ScrollTrigger.create({
      start: () => Math.max(0, ScrollTrigger.maxScroll(window) - window.innerHeight * 0.55),
      end: () => ScrollTrigger.maxScroll(window) + 1,
      invalidateOnRefresh: true,
      onToggle: (self) => {
        document.documentElement.dataset.footer = self.isActive ? 'true' : ''
      },
    })
    return () => {
      trigger.kill()
      document.documentElement.dataset.footer = ''
    }
  }, [])

  /* Email letters roll up one at a time on hover. */
  useEffect(() => {
    const email = emailRef.current
    if (!email || reduced) return undefined

    let cancelled = false
    let split = null
    let roll = null

    const onEnter = () => roll?.restart()

    const ready = (document.fonts?.ready || Promise.resolve()).catch(() => {})
    ready.then(() => {
      if (cancelled) return
      split = new SplitType(email, { types: 'chars', charClass: 'email-char' })
      roll = gsap.timeline({ paused: true })
      roll
        .to(split.chars, { yPercent: -110, duration: 0.3, ease: 'power2.in', stagger: 0.02 })
        .set(split.chars, { yPercent: 110 })
        .to(split.chars, { yPercent: 0, duration: 0.35, ease: 'power2.out', stagger: 0.02 })
      email.addEventListener('pointerenter', onEnter)
      email.addEventListener('focus', onEnter)
      ScrollTrigger.refresh()
    })

    return () => {
      cancelled = true
      email.removeEventListener('pointerenter', onEnter)
      email.removeEventListener('focus', onEnter)
      roll?.kill()
      split?.revert()
    }
  }, [reduced])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email)
    } catch {
      /* Clipboard can be blocked; the toast still confirms the attempt. */
    }
    setCopied(true)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <footer ref={footerRef} className="curtain-footer">
      <div className="footer-inner page-shell">
        <div className="footer-email-row">
          <a
            ref={emailRef}
            href={mailto || '#'}
            className="footer-email"
            onClick={(event) => {
              event.preventDefault()
              copyEmail()
            }}
          >
            {site.email}
          </a>
          <span className={`footer-toast ${copied ? 'is-visible' : ''}`} role="status" aria-live="polite">
            COPIED ✓
          </span>
        </div>

        <div className="footer-columns">
          <div>
            <p className="mono-sm footer-heading">Sitemap</p>
            <ul className="footer-list">
              {sitemap.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="footer-link">
                    <span>{item.label}</span>
                    <span className="footer-arrow">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mono-sm footer-heading">Social</p>
            <ul className="footer-list">
              <li>
                <a href={site.instagram} target="_blank" rel="noreferrer" className="footer-link">
                  <span>Instagram</span>
                  <span className="footer-arrow">↗</span>
                </a>
              </li>
              <li>
                <a href={mailto ? `${mailto}?subject=Newsletter` : '#'} className="footer-link">
                  <span>Newsletter</span>
                  <span className="footer-arrow">→</span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="mono-sm footer-heading">Studio</p>
            <address className="mono-sm footer-address">
              {site.address[0]}
              <br />
              {site.address[1]}
              <br />
              {site.hours}
            </address>
          </div>

          <div>
            <p className="mono-sm footer-heading">Studio</p>
            <p className="mono-sm footer-live">{site.city}</p>
          </div>
        </div>

        <div className="footer-wordmark-band">
          <PhotoWordmark variant="footer" />
        </div>

        <div className="footer-bottom mono-sm">
          <span>
            © {new Date().getFullYear()} {site.name}
          </span>
          <button type="button" onClick={() => scrollTo(0, { duration: 1.2 })} className="footer-top">
            Back to top
          </button>
          <span>Site: {site.name}</span>
        </div>
      </div>
    </footer>
  )
}
