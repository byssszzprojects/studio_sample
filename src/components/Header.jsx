import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap, EASE } from '../lib/motion'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import { site } from '../data/site'
import { usableHref } from '../lib/content'

const menuLinks = [
  { label: 'Home', to: '/' },
  { label: 'Works', to: '/works' },
  { label: 'Selected', to: '/selected' },
  { label: 'Journal', to: '/journal' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

function MenuOverlay({ pathname, onClose }) {
  const overlayRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.menu-link',
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.06, delay: 0.1, ease: EASE }
      )
      gsap.fromTo(
        '.menu-meta',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.6, delay: 0.5, stagger: 0.06, ease: EASE }
      )
    }, overlayRef)
    return () => ctx.revert()
  }, [])

  return (
    <motion.div
      ref={overlayRef}
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-[70] flex flex-col bg-paper px-5 pb-8 pt-24 text-ink sm:px-8"
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      animate={{ clipPath: 'inset(0 0 0% 0)' }}
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close menu"
        className="absolute right-5 top-[14px] flex h-12 w-12 items-center justify-center rounded-full border border-ink bg-ink text-paper transition-colors duration-300 hover:bg-paper hover:text-ink sm:right-8"
      >
        <span className="relative block h-4 w-4">
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 rotate-45 bg-current" />
          <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 -rotate-45 bg-current" />
        </span>
      </button>

      <nav className="flex flex-1 flex-col justify-center" aria-label="Site">
        {menuLinks.map((item) => {
          const current = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              className="group flex items-center gap-4 border-b border-dotted border-ink py-1.5 md:py-2"
            >
              <span className="w-[1em] shrink-0 font-mono text-[10px] leading-none tracking-[0.12em] text-accent">
                {current ? '●' : ''}
              </span>
              <span className="overflow-hidden">
                <span className="menu-link block font-display text-[11vw] font-bold uppercase leading-[0.92] tracking-[-0.03em] transition-colors duration-300 group-hover:text-muted md:text-[7vw]">
                  {item.label}
                </span>
              </span>
            </Link>
          )
        })}
      </nav>

      <div className="mt-8 grid grid-cols-2 gap-6 border-t border-ink pt-5">
        <div className="menu-meta">
          <p className="mono-sm text-muted">Studio</p>
          <a
            href={usableHref(site.email, (email) => `mailto:${email}`) || '#'}
            className="mt-1 block text-[13px]"
          >
            {site.email}
          </a>
        </div>
        <div className="menu-meta text-right">
          <p className="mono-sm text-muted">Elsewhere</p>
          <a
            href={site.instagram}
            target="_blank"
            rel="noreferrer"
            className="mt-1 block text-[13px]"
          >
            Instagram ↗
          </a>
        </div>
      </div>
    </motion.div>
  )
}

/**
 * Header furniture only: the MORROW mark is rendered by <BrandMark /> at the
 * app root once the hero wordmark has docked, so nothing here duplicates it.
 */
export default function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { stop, start } = useSmoothScroll()
  const wasOpen = useRef(false)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (open) {
      stop()
      document.documentElement.style.overflow = 'hidden'
    } else if (wasOpen.current) {
      start()
      document.documentElement.style.overflow = ''
    }
    wasOpen.current = open
    return () => {
      if (open) {
        start()
        document.documentElement.style.overflow = ''
      }
    }
  }, [open, start, stop])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <header className="site-header fixed inset-x-0 top-0 z-50">
        <div className="site-header-inner page-shell flex h-[86px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 md:gap-8">
            <Link
              to="/about#artists"
              className="group hidden items-center gap-1.5 text-[12px] tracking-[0.01em] md:inline-flex"
            >
              <span className="transition-transform duration-300 ease-editorial group-hover:rotate-90">
                +
              </span>
              <span className="border-b border-transparent pb-0.5 transition-colors duration-300 group-hover:border-dotted group-hover:border-current">
                Artists
              </span>
            </Link>
          </div>

          <nav
            aria-label="Primary"
            className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-2 md:flex"
          >
            {site.nav.map((item, i) => (
              <span key={item.to} className="flex items-center gap-2">
                {i > 0 && <span className="text-[10px] opacity-50">/</span>}
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `border-b pb-0.5 text-[12px] tracking-[0.01em] transition-colors duration-300 ${
                      isActive
                        ? 'border-dotted border-current'
                        : 'border-transparent hover:border-dotted hover:border-current'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </span>
            ))}
          </nav>

          <div className="flex items-center gap-4 md:gap-5">
            <Link
              to="/contact"
              className="group hidden items-center gap-1.5 text-[12px] tracking-[0.01em] md:inline-flex"
            >
              <span className="border-b border-transparent pb-0.5 transition-colors duration-300 group-hover:border-dotted group-hover:border-current">
                Studio
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label="Open menu"
              className="group flex h-11 w-11 items-center justify-center rounded-full border border-current transition-colors duration-300"
            >
              <span className="relative block h-3.5 w-3.5 transition-transform duration-300 ease-editorial group-hover:rotate-90">
                <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-current" />
                <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-current" />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && <MenuOverlay key="site-menu" pathname={pathname} onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  )
}
