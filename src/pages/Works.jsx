import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useFilter } from '../context/FilterProvider'
import { projects } from '../data/projects'
import { useIsDesktop } from '../lib/useMediaQuery'
import { useWorkListHover } from '../lib/useWorkListHover'
import SmartImage from '../components/SmartImage'
import Tag from '../components/Tag'
import HoverPreview from '../components/HoverPreview'
import CursorPreview from '../components/CursorPreview'
import BackHome from '../components/BackHome'
import works from '../content/works.json'

function ViewToggle({ view, setView }) {
  return (
    <div className="inline-flex items-center rounded-pill border border-ink p-0.5" role="group" aria-label="View">
      {['list', 'grid'].map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setView(option)}
          aria-pressed={view === option}
          className={`rounded-pill px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] transition-colors duration-300 ${
            view === option ? 'bg-ink text-paper' : 'text-ink hover:bg-fill'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

export default function Works() {
  const { filtered, preset, count, total, isFiltered, reset } = useFilter()
  const [view, setView] = useState('list')
  const listRef = useRef(null)
  const { activeId, hide } = useWorkListHover(listRef)
  const isDesktop = useIsDesktop()
  const previewProject = activeId ? filtered.find((p) => p.slug === activeId) || null : null
  /* Keep the last picture while the preview fades out. */
  const lastProject = useRef(null)
  if (previewProject) lastProject.current = previewProject
  const shownProject = previewProject || lastProject.current

  /* Switching to the grid unmounts the list the preview belongs to. */
  useEffect(() => {
    if (view !== 'list') hide()
  }, [view, hide])

  return (
    <div className="pb-20 md:pb-28">
      <section className="page-shell pt-28 md:pt-36">
        <div className="flex flex-col gap-6 border-b border-ink pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mono-sm text-muted">Index</p>
            <h1 className="display mt-3 text-[64px] md:text-[101px]">Works</h1>
          </div>
          <div className="flex items-center justify-between gap-6 sm:justify-end">
            <p className="mono-sm text-muted">
              {String(count).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </p>
            <ViewToggle view={view} setView={setView} />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="mono-sm text-muted">
            {isFiltered ? preset.a : works.intro}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={reset}
              className="w-fit border-b border-dotted border-ink pb-0.5 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors hover:text-muted sm:text-[10px]"
            >
              Clear filter
            </button>
          )}
        </div>
      </section>

      {count === 0 && (
        <section className="page-shell py-24 text-center">
          <p className="font-serif text-[32px]">{works.emptyState}</p>
          <button
            type="button"
            onClick={reset}
            className="mono-sm mt-4 border-b border-dotted border-ink pb-1"
          >
            Show all work
          </button>
        </section>
      )}

      {view === 'list' && count > 0 && (
        <section
          ref={listRef}
          className="page-shell mt-10 md:mt-14"
          onPointerLeave={hide}
          aria-label="Works list"
        >
          <div className="border-t border-dotted border-ink">
            {filtered.map((project) => (
              <Link
                key={project.slug}
                to={`/work/${project.slug}`}
                data-work-row={project.slug}
                data-sample={project.sample ? 'true' : undefined}
                className={`group grid grid-cols-[26px_1fr_auto] items-center gap-3 border-b border-dotted border-ink py-4 transition-[color,opacity] duration-300 hover:text-accent md:grid-cols-[42px_1.5fr_1fr_1.1fr_56px] md:gap-6 md:py-6 ${
                  activeId && activeId !== project.slug ? 'opacity-35' : 'opacity-100'
                }`}
              >
                <span className="mono-sm text-muted transition-colors duration-300 group-hover:text-accent">
                  {project.id}
                </span>

                <span className="min-w-0">
                  <span className="block truncate font-serif text-[25px] leading-none transition-transform duration-300 ease-editorial group-hover:translate-x-3 md:text-[40px]">
                    {project.title}
                  </span>
                  <span className="mt-2 flex gap-1.5 md:hidden">
                    {project.tags.map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </span>
                </span>

                <span className="mono-sm hidden text-muted transition-colors duration-300 group-hover:text-accent md:block">
                  {project.client}
                </span>

                <span className="hidden flex-wrap gap-1.5 md:flex">
                  {project.tags.map((tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                </span>

                <span className="mono-sm text-right text-muted transition-colors duration-300 group-hover:text-accent">
                  {project.year}
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="mono-sm text-muted">
              {String(count).padStart(2, '0')} projects
            </p>
            <p className="mono-sm text-muted">{works.previewHint}</p>
          </div>
        </section>
      )}

      {view === 'grid' && count > 0 && (
        <section className="page-shell mt-10 md:mt-14" aria-label="Works grid">
          <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project, i) => (
              <Link key={project.slug} to={`/work/${project.slug}`} className="group block">
                <SmartImage
                  id={project.cover}
                  alt={project.images[0]?.alt || project.caption}
                  ratio={i % 5 === 1 ? '3/2' : '4/5'}
                  sizes="(min-width: 1024px) 33vw, (min-width: 600px) 50vw, 100vw"
                  imgClassName="transition-transform duration-500 ease-editorial group-hover:scale-[1.03]"
                />
                <div className="mt-2 flex items-start justify-between gap-3 border-t border-dotted border-ink pt-2">
                  <div>
                    <p className="font-serif text-[22px] leading-tight md:text-[26px]">{project.title}</p>
                    <p className="mono-sm mt-1 text-muted">
                      {project.client} — {project.year}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    {project.tags.map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CursorPreview
        show={Boolean(previewProject) && isDesktop}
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

      <p className="sr-only" aria-live="polite">
        {isFiltered ? `Filtered to ${count} ${preset.category} projects.` : `Showing all ${projects.length} projects.`}
      </p>

      <BackHome />
    </div>
  )
}
