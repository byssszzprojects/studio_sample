import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from '../lib/motion'
import { projects } from '../data/projects'
import { useIsDesktop } from '../lib/useMediaQuery'
import { useWorkListHover } from '../lib/useWorkListHover'
import SmartImage from '../components/SmartImage'
import HoverPreview from '../components/HoverPreview'
import CursorPreview from '../components/CursorPreview'
import Tag from '../components/Tag'
import BackHome from '../components/BackHome'
import selected from '../content/selected.json'

export default function Selected() {
  const [active, setActive] = useState(null)
  const panels = useRef([])
  const listRef = useRef(null)
  const { activeId, hide } = useWorkListHover(listRef)
  const isDesktop = useIsDesktop()
  const previewIndex = activeId === null ? null : Number(activeId)
  const previewProject =
    previewIndex !== null && Number.isInteger(previewIndex) ? projects[previewIndex] || null : null
  const lastProject = useRef(null)
  if (previewProject) lastProject.current = previewProject
  const shownProject = previewProject || lastProject.current

  /* An open panel takes over the screen; the floating preview steps aside. */
  useEffect(() => {
    if (active !== null) hide()
  }, [active, hide])

  useLayoutEffect(() => {
    panels.current.forEach((panel, i) => {
      if (!panel) return
      const inner = panel.querySelector('[data-panel-inner]')
      const target = active === i ? inner?.offsetHeight || 0 : 0
      gsap.to(panel, {
        height: target,
        duration: 0.9,
        ease: 'power4.out',
        overwrite: true,
      })
    })
  }, [active])

  useEffect(() => {
    const onResize = () => {
      if (active === null) return
      const panel = panels.current[active]
      const inner = panel?.querySelector('[data-panel-inner]')
      if (panel && inner) gsap.set(panel, { height: inner.offsetHeight })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [active])

  return (
    <div className="overflow-x-clip pb-20 md:pb-28">
      <section className="page-shell pt-28 md:pt-36">
        <p className="mono-sm text-muted">Selected</p>
        <h1 className="display mt-3 text-[64px] leading-[0.85] text-accent md:text-[101px] lg:text-[170px]">
          Selected
        </h1>
        <div className="mt-6 flex flex-col gap-4 border-t border-dotted border-ink pt-4 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-md text-[15px] font-light leading-relaxed text-ink/75">
            {selected.intro}
          </p>
          <p className="mono-sm shrink-0 text-muted">
            {String(projects.length).padStart(2, '0')} projects
          </p>
        </div>
      </section>

      <section
        ref={listRef}
        className="page-shell mt-10 md:mt-14"
        onPointerLeave={hide}
        aria-label="Selected projects"
      >
        <div className="border-t border-dotted border-ink">
          {projects.map((project, i) => {
            const open = active === i
            return (
              <div
                key={project.slug}
                data-work-row={i}
                data-sample={project.sample ? 'true' : undefined}
                className={`border-b border-dotted border-ink transition-opacity duration-300 ${
                  activeId !== null && activeId !== String(i) && active === null
                    ? 'opacity-35'
                    : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActive(open ? null : i)}
                  aria-expanded={open}
                  aria-controls={`selected-panel-${i}`}
                  data-cursor="open"
                  className="group relative flex w-full flex-col items-center gap-3 py-7 md:py-10"
                >
                  <span className="mono-sm absolute left-0 top-8 text-muted">{project.id}</span>
                  <span className="font-serif text-[46px] leading-[0.9] text-ink transition-[color,transform] duration-300 ease-editorial group-hover:translate-x-3 group-hover:text-muted md:text-[100px]">
                    {project.title}
                  </span>
                  <span className="flex flex-wrap justify-center gap-1.5">
                    {project.tags.map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </span>
                  <span className="mono-sm mt-1 text-muted">
                    {open ? 'Close' : 'View'}
                  </span>
                  <span className="mono-sm absolute right-0 top-8 text-muted">{project.year}</span>
                </button>

                <div
                  id={`selected-panel-${i}`}
                  ref={(el) => {
                    panels.current[i] = el
                  }}
                  style={{ height: 0 }}
                  className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden"
                >
                  <div data-panel-inner>
                    <Link
                      to={`/work/${project.slug}`}
                      className="group relative block"
                      tabIndex={open ? 0 : -1}
                    >
                      <SmartImage
                        id={project.cover}
                        alt={project.images[0]?.alt || project.caption}
                        ratio="3/2"
                        className="h-[42vh] w-full md:h-[56vh]"
                        sizes="100vw"
                        imgClassName="transition-transform duration-700 ease-editorial group-hover:scale-[1.015]"
                      />
                      <span className="absolute bottom-4 right-4 inline-flex h-[46px] items-center rounded-btn border border-ink bg-panel px-5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink">
                        View project
                      </span>
                    </Link>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
                      <p className="mono-sm text-muted">{project.client}</p>
                      <p className="mono-sm text-muted">{project.location}</p>
                      <p className="mono-sm text-muted">{project.category}</p>
                      <p className="mono-sm text-muted">Frame count {project.frameCount}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <p className="mono-sm mt-4 text-muted">Hover or tap a title to open the cover.</p>
      </section>

      <CursorPreview
        show={Boolean(previewProject) && active === null && isDesktop}
        slug={shownProject?.slug}
        width="min(560px, 38vw)"
        className="bg-inverse p-2 text-paper"
      >
        {shownProject && (
          <>
            <HoverPreview project={shownProject} className="aspect-[3/2] w-full" />
            <div className="flex items-end justify-between gap-4 px-1 pb-1 pt-3">
              <div>
                <p className="font-serif text-[26px] leading-none md:text-[32px]">
                  {shownProject.title}
                </p>
                <p className="mono-sm mt-2 text-paper/50">
                  {shownProject.client} — {shownProject.category}
                </p>
              </div>
              <p className="mono-sm shrink-0 text-paper/50">{shownProject.year}</p>
            </div>
          </>
        )}
      </CursorPreview>

      <BackHome />
    </div>
  )
}
