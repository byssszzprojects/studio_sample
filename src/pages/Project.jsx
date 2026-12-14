import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { EASE, ScrollTrigger, gsap } from '../lib/motion'
import { getAdjacent, getProject } from '../data/projects'
import { imageSrcSet, imageUrl } from '../lib/images'
import { useSmoothScroll } from '../context/SmoothScrollProvider'
import { usePrefersReducedMotion } from '../lib/useMediaQuery'
import SmartImage from '../components/SmartImage'
import Tag from '../components/Tag'
import Button from '../components/Button'
import NotFound from './NotFound'
import BackHome from '../components/BackHome'
import { projects } from '../data/projects'
import { site } from '../data/site'

function ProjectFigure({ image, index, total, location, onOpen }) {
  const ref = useRef(null)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    if (reduced) return undefined
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { clipPath: 'inset(0 0 100% 0)' },
        {
          clipPath: 'inset(0 0 0% 0)',
          duration: 1.1,
          ease: EASE,
          scrollTrigger: { trigger: ref.current, start: 'top 86%', once: true },
        }
      )
    }, ref)
    return () => ctx.revert()
  }, [reduced])

  const align =
    index % 3 === 0
      ? 'md:mr-auto md:w-[74%]'
      : index % 3 === 1
        ? 'md:ml-auto md:w-[58%]'
        : 'md:mx-auto md:w-[82%]'

  return (
    <figure ref={ref} className={`w-full ${align}`}>
      <button
        type="button"
        onClick={() => onOpen(index)}
        className="block w-full overflow-hidden"
        aria-label={`Open image ${index + 1} of ${total}: ${image.alt}`}
      >
        <SmartImage
          id={image.id}
          alt={image.alt}
          ratio={image.ratio}
          sizes="(min-width: 768px) 74vw, 100vw"
          imgClassName="transition-transform duration-700 ease-editorial hover:scale-[1.015]"
        />
      </button>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-dotted border-ink pt-2">
        <span className="mono-sm text-muted">
          Frame {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
        <span className="mono-sm text-muted">
          {image.ratio === '3/2' ? '3:2' : '4:5'} — {location}
        </span>
      </figcaption>
    </figure>
  )
}

export default function Project() {
  const { slug } = useParams()
  const project = getProject(slug)
  const { prev, next } = getAdjacent(slug)
  const [lightbox, setLightbox] = useState(null)
  const closeRef = useRef(null)
  const { stop, start } = useSmoothScroll()

  const stack = project ? project.images.slice(1) : []

  useEffect(() => {
    if (!project) return undefined
    const previous = document.title
    document.title = `${project.title} — MAREK`
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 1000)
    return () => {
      document.title = previous
      clearTimeout(timer)
    }
  }, [project])

  useEffect(() => {
    if (lightbox === null || !project) return undefined
    stop()
    document.documentElement.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null)
      if (e.key === 'ArrowRight') setLightbox((i) => (i + 1) % stack.length)
      if (e.key === 'ArrowLeft') setLightbox((i) => (i - 1 + stack.length) % stack.length)
    }
    window.addEventListener('keydown', onKey)

    return () => {
      start()
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [lightbox, project, stack.length, start, stop])

  if (!project) return <NotFound />

  const image = lightbox !== null ? stack[lightbox] : null

  return (
    <div>
      <section
        className="relative bg-inverse text-paper"
        data-cursor-theme="inverse"
        aria-label={`${project.title} project`}
        data-sample={project.sample ? 'true' : undefined}
      >
        <div className="page-shell pt-24 md:pt-28">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                to="/"
                className="mono-sm border-b border-dotted border-paper/40 pb-0.5 transition-colors hover:text-paper/70"
              >
                Home
              </Link>
              <p className="mono-sm text-paper/45">
                Project {project.id} / {String(projects.length).padStart(2, '0')}
              </p>
            </div>
            <p className="mono-sm text-paper/45">
              {site.name} — {site.city}
            </p>
          </div>

          <div className="mt-8 text-center md:mt-10" data-project-heading>
            <h1 className="font-serif text-[42px] leading-[0.95] md:text-[72px]">{project.title}</h1>
            <div className="mt-3 flex justify-center gap-1.5">
              {project.tags.map((tag) => (
                <Tag key={tag} inverse>
                  {tag}
                </Tag>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-[1fr_2.1fr_1fr] md:items-start md:gap-6">
            <div className="order-2 md:order-1">
              <dl className="space-y-4">
                <div>
                  <dt className="mono-sm text-paper/40">Project</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed">{project.title}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-paper/40">Photographer</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed">{project.photographer}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-paper/40">Client</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed">{project.client}</dd>
                </div>
              </dl>
              <p className="mt-6 max-w-[250px] text-[13px] font-light leading-relaxed text-paper/65">
                {project.note}
              </p>
            </div>

            <div className="order-1 md:order-2" data-project-cover>
              <SmartImage
                id={project.cover}
                alt={project.images[0]?.alt || project.caption}
                ratio={project.coverRatio}
                priority
                hero
                bgClass="bg-inverse"
                sizes="(min-width: 768px) 52vw, 100vw"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="mono-sm text-paper/40">
                  Frame 01 / {String(project.frameCount).padStart(2, '0')}
                </p>
                <p className="mono-sm text-paper/40">{project.location}</p>
              </div>
            </div>

            <div className="order-3 md:text-right">
              <dl className="space-y-4 md:space-y-5">
                <div>
                  <dt className="mono-sm text-paper/40">Location</dt>
                  <dd className="mt-1 text-[13px]">{project.location}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-paper/40">Year</dt>
                  <dd className="mt-1 text-[13px]">{project.year}</dd>
                </div>
                <div>
                  <dt className="mono-sm text-paper/40">Credits</dt>
                  <dd className="mt-1 space-y-0.5">
                    {project.credits.map(([role, name]) => (
                      <span key={role} className="block text-[13px] leading-relaxed">
                        {role} — {name}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-center gap-3 md:mt-12">
            <Link
              to={`/work/${prev.slug}`}
              aria-label={`Previous project: ${prev.title}`}
              className="flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full border border-paper/50 text-paper transition-colors duration-300 hover:bg-paper hover:text-ink md:h-[88px] md:w-[88px]"
            >
              <span className="mono-sm">Prev</span>
              <span className="mono-sm">{prev.id}</span>
            </Link>
            <Link
              to={`/work/${next.slug}`}
              aria-label={`Next project: ${next.title}`}
              className="flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full border border-paper/50 text-paper transition-colors duration-300 hover:bg-paper hover:text-ink md:h-[88px] md:w-[88px]"
            >
              <span className="mono-sm">Next</span>
              <span className="mono-sm">{next.id}</span>
            </Link>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-dotted border-paper/25 pb-5 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="mono-sm text-paper/45">
              {project.id} / {String(project.frameCount).padStart(2, '0')} —{' '}
              {project.title.toUpperCase()}
            </p>
          </div>
        </div>
      </section>

      <section className="page-shell py-16 md:py-24">
        <div className="grid gap-8 md:grid-cols-12">
          <p className="mono-sm text-muted md:col-span-3" data-project-caption-label>
            Caption / {project.type}
          </p>
          <div className="md:col-span-9">
            <p
              className="max-w-[760px] text-[16px] font-light leading-relaxed text-ink/80"
              data-project-caption-text
            >
              {project.caption}
            </p>
            <p className="mono-sm mt-6 text-muted" data-project-caption-detail>
              {project.detail}
            </p>
          </div>
        </div>
      </section>

      {stack.length > 0 && (
        <section className="page-shell pb-16 md:pb-24">
          <div className="flex flex-col gap-14 md:gap-24">
            {stack.map((img, i) => (
              <ProjectFigure
                key={`${img.id}-${i}`}
                image={img}
                index={i}
                total={stack.length}
                location={project.location}
                onOpen={setLightbox}
              />
            ))}
          </div>
        </section>
      )}

      <section className="page-shell pb-20 md:pb-28">
        <div className="grid gap-8 border-t border-ink pt-6 sm:grid-cols-2">
          <div>
            <p className="mono-sm text-muted">Previous</p>
            <Link
              to={`/work/${prev.slug}`}
              className="mt-2 block font-serif text-[30px] leading-none transition-colors hover:text-muted md:text-[42px]"
            >
              {prev.title}
            </Link>
          </div>
          <div className="sm:text-right">
            <p className="mono-sm text-muted">Next</p>
            <Link
              to={`/work/${next.slug}`}
              className="mt-2 block font-serif text-[30px] leading-none transition-colors hover:text-muted md:text-[42px]"
            >
              {next.title}
            </Link>
          </div>
        </div>
        <div className="mt-10 flex justify-center">
          <Button to="/works" arrow>
            All works
          </Button>
        </div>
      </section>

      <BackHome />

      <AnimatePresence>
        {lightbox !== null && image && (
          <motion.div
            className="fixed inset-0 z-[80] flex flex-col bg-inverse text-paper"
            data-cursor-theme="inverse"
            role="dialog"
            aria-modal="true"
            aria-label={`${project.title} image viewer`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.65, 0, 0.35, 1] }}
          >
            <div className="flex items-center justify-between px-5 py-4 sm:px-8">
              <p className="mono-sm text-paper/55">
                Image {String(lightbox + 1).padStart(2, '0')} /{' '}
                {String(stack.length).padStart(2, '0')}
              </p>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setLightbox(null)}
                className="flex h-11 items-center gap-2 rounded-pill border border-paper/50 px-4 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors duration-300 hover:bg-paper hover:text-ink"
              >
                Close <span aria-hidden="true">×</span>
              </button>
            </div>

            <div
              className="flex flex-1 items-center justify-center px-5 pb-4 sm:px-8"
              onClick={(e) => {
                if (e.target === e.currentTarget) setLightbox(null)
              }}
            >
              <motion.img
                key={image.id}
                src={imageUrl(image.id, 1800)}
                srcSet={imageSrcSet(image.id, [800, 1200, 1800, 2400])}
                sizes="100vw"
                alt={image.alt}
                className="max-h-[70vh] max-w-full object-contain"
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.65, 0, 0.35, 1] }}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 pb-5 sm:px-8">
              <button
                type="button"
                onClick={() => setLightbox((lightbox - 1 + stack.length) % stack.length)}
                aria-label="Previous image"
                className="flex h-14 w-14 items-center justify-center rounded-full border border-paper/50 font-mono text-[8px] uppercase tracking-[0.12em] transition-colors duration-300 hover:bg-paper hover:text-ink sm:h-16 sm:w-16"
              >
                Prev
              </button>
              <p className="hidden max-w-[50%] text-center font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-paper/45 sm:block">
                {image.alt}
              </p>
              <button
                type="button"
                onClick={() => setLightbox((lightbox + 1) % stack.length)}
                aria-label="Next image"
                className="flex h-14 w-14 items-center justify-center rounded-full border border-paper/50 font-mono text-[8px] uppercase tracking-[0.12em] transition-colors duration-300 hover:bg-paper hover:text-ink sm:h-16 sm:w-16"
              >
                Next
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
