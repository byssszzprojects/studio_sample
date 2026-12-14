import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { featuredProjects } from '../data/projects'
import { useIsDesktop } from '../lib/useMediaQuery'
import { useWorkListHover } from '../lib/useWorkListHover'
import Reveal from '../components/Reveal'
import HeroViewfinder from '../components/HeroViewfinder'
import ImageWall from '../components/ImageWall'
import Statement from '../components/Statement'
import MotionStrip from '../components/MotionStrip'
import NameMarquee from '../components/NameMarquee'
import JournalTeaser from '../components/JournalTeaser'
import ContactCTA from '../components/ContactCTA'
import HoverPreview from '../components/HoverPreview'
import CursorPreview from '../components/CursorPreview'
import home from '../content/home.json'
import { site } from '../data/site'
import { projects } from '../data/projects'

export default function Home() {
  const listRef = useRef(null)
  const { activeId, hide } = useWorkListHover(listRef)
  const isDesktop = useIsDesktop()
  const previewProject = activeId
    ? featuredProjects.find((p) => p.slug === activeId) || null
    : null
  const lastProject = useRef(null)
  if (previewProject) lastProject.current = previewProject
  const shownProject = previewProject || lastProject.current

  return (
    <div>
      <HeroViewfinder />

      <ImageWall />

      <Statement />

      <MotionStrip />

      <section className="page-shell pb-16 pt-20 md:pb-24 md:pt-section">
        <div className="flex items-end justify-between border-b border-ink pb-3">
          <p className="mono-sm text-muted">05 / Selected works</p>
          <Link to="/works" className="mono-sm border-b border-dotted border-ink pb-0.5">
            All {projects.length} →
          </Link>
        </div>
        <div ref={listRef} onPointerLeave={hide}>
          {featuredProjects.slice(0, 4).map((project) => (
            <Link
              key={project.slug}
              to={`/work/${project.slug}`}
              data-work-row={project.slug}
              data-sample={project.sample ? 'true' : undefined}
              className="group grid grid-cols-[28px_1fr_auto] items-center gap-4 border-b border-dotted border-ink py-5 transition-colors duration-300 hover:text-accent md:grid-cols-[40px_1fr_auto] md:py-6"
            >
              <span className="mono-sm text-muted transition-colors duration-300 group-hover:text-accent">
                {project.id}
              </span>
              <span className="font-serif text-[26px] leading-none md:text-[40px]">{project.title}</span>
              <span className="mono-sm text-muted transition-colors duration-300 group-hover:text-accent">
                {project.year}
              </span>
            </Link>
          ))}
        </div>

        <Reveal className="mt-10 grid gap-8 border-t border-dotted border-ink pt-6 md:grid-cols-12">
          <div className="md:col-span-3">
            <p className="mono-sm text-muted">Studio</p>
          </div>
          <div className="md:col-span-9">
            <p className="max-w-[760px] text-[15px] font-light leading-relaxed text-ink/80">
              {home.studioBlurb}
            </p>
            <Link
              to="/about"
              className="mono-sm mt-5 inline-block border-b border-dotted border-ink pb-0.5 transition-colors hover:text-muted"
            >
              About the studio →
            </Link>
          </div>
        </Reveal>
      </section>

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

      <NameMarquee />

      <JournalTeaser />

      <ContactCTA />
    </div>
  )
}
