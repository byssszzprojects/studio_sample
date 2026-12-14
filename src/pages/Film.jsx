import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWebGLEnabled } from '../lib/webgl'
import FilmStripScene, { FilmFallback } from '../components/FilmStripScene'
import Button from '../components/Button'
import { site } from '../data/site'
import film from '../content/film.json'

export default function Film() {
  const heroRef = useRef(null)
  const [inView, setInView] = useState(true)
  const webgl = useWebGLEnabled()

  useEffect(() => {
    const el = heroRef.current
    if (!el) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div>
      <section
        ref={heroRef}
        className="relative h-[100svh] min-h-[640px] overflow-hidden bg-inverse text-paper"
        data-cursor-theme="inverse"
        aria-label="Marek film strip"
      >
        <div
          className="absolute inset-0"
          data-cursor="view"
          role="img"
          aria-label="A curved black and white 35mm film strip with frames numbered 46 to 51A"
        >
          {webgl ? <FilmStripScene active={inView} /> : <FilmFallback />}
        </div>

        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-5 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28">
          <div className="flex items-center justify-between gap-4">
            <p className="mono-sm text-paper/55">Film</p>
            <p className="mono-sm text-paper/55">{site.city}</p>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="display text-[64px] leading-[0.85] md:text-[101px]">
                {film.headingLine1}
                <br />
                {film.headingLine2}
              </h1>
              <p className="mono-sm mt-4 text-paper/55">Drag or scroll</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="mono-sm text-paper/55">{film.stock}</p>
              <p className="mono-sm mt-1 text-paper/55">{film.process}</p>
              <p className="mono-sm mt-1 text-paper/55">{site.name}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell py-20 md:py-section">
        <div className="grid gap-8 md:grid-cols-12">
          <p className="mono-sm text-muted md:col-span-3">Process / 01</p>
          <div className="md:col-span-9">
            <h2 className="display max-w-[820px] text-[28px] leading-[0.95] md:text-[42px]">
              {film.processTitle}
            </h2>
            <p className="mt-6 max-w-xl text-[15px] font-light leading-relaxed text-ink/80">
              {film.processBody}
            </p>

            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-dotted border-ink pt-4 md:grid-cols-4">
              <div>
                <p className="mono-sm text-muted">Camera</p>
                <p className="mt-1 text-[13px]">{film.camera}</p>
              </div>
              <div>
                <p className="mono-sm text-muted">Stock</p>
                <p className="mt-1 text-[13px]">{film.stock}</p>
              </div>
              <div>
                <p className="mono-sm text-muted">Process</p>
                <p className="mt-1 text-[13px]">{film.process}</p>
              </div>
              <div>
                <p className="mono-sm text-muted">Frames</p>
                <p className="mt-1 text-[13px]">46 to 51A</p>
              </div>
            </div>

            <p className="mt-12 max-w-[820px] font-serif text-[30px] leading-[1.1] md:text-[48px]">
              “{film.quote}”
            </p>
            <p className="mono-sm mt-3 text-muted">{film.quoteCredit}</p>

            <div className="mt-10 flex flex-wrap items-center gap-6">
              <Button to="/works" arrow>
                See the stills
              </Button>
              <Link
                to="/journal"
                className="mono-sm border-b border-dotted border-ink pb-1 transition-colors hover:text-muted"
              >
                Read the journal →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
