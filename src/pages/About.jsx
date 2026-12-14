import { Link } from 'react-router-dom'
import SplitReveal from '../components/SplitReveal'
import Reveal from '../components/Reveal'
import Tag from '../components/Tag'
import BackHome from '../components/BackHome'
import { site } from '../data/site'
import about from '../content/about.json'

const columns = [
  { label: 'Bio', body: about.bio },
  { label: 'Approach', body: about.approach },
  { label: 'Contact', body: about.contact },
]

const artists = about.artists.map((artist) => [artist.name, artist.role])

export default function About() {
  return (
    <div className="overflow-hidden">
      <section className="page-shell relative pb-20 pt-28 md:pb-28 md:pt-36">
        <div className="relative z-10">
        <div className="flex items-center justify-between gap-4">
          <p className="mono-sm text-muted">About / {site.city}</p>
          <p className="mono-sm text-muted">Est. {site.founded}</p>
        </div>

        <p className="mt-10 text-[15px] font-light text-ink/75">{about.hello}</p>

        <h1 className="display mt-3 text-[64px] leading-[0.85] md:text-[170px]">
          <SplitReveal as="span" className="block">
            {about.headingLine1}
          </SplitReveal>
          <SplitReveal as="span" className="block" delay={0.09}>
            {about.headingLine2}
          </SplitReveal>
        </h1>

        <div className="mt-12 grid gap-10 border-t border-ink pt-6 md:grid-cols-12 md:gap-8">
          {columns.map((column) => (
            <Reveal key={column.label} className="md:col-span-4" delay={0.05}>
              <p className="mono-sm text-muted">{column.label}</p>
              <div className="mt-3 space-y-4">
                {column.body.map((paragraph) => (
                  <p key={paragraph} className="text-[14px] font-light leading-relaxed text-ink/80">
                    {paragraph}
                  </p>
                ))}
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-16 border-t border-dotted border-ink pt-6 md:mt-20">
          <div className="grid gap-8 md:grid-cols-12">
            <p className="mono-sm text-muted md:col-span-3">Selected clients</p>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 md:col-span-9 lg:grid-cols-5">
              {site.clients.length > 0 ? (
                site.clients.map((client) => (
                  <p
                    key={client}
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70"
                  >
                    {client}
                  </p>
                ))
              ) : (
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70">
                  [TODO: selected clients]
                </p>
              )}
            </div>
          </div>
        </Reveal>

        {about.quote ? (
          <Reveal className="mt-16 md:mt-24">
            <p className="mx-auto max-w-[980px] text-center font-serif text-[30px] leading-[1.1] md:text-[52px]">
              “{about.quote}”
            </p>
            <p className="mono-sm mt-4 text-center text-muted">{about.quoteAttribution}</p>
          </Reveal>
        ) : null}

        <Reveal className="mt-16 border-t border-ink pt-6 md:mt-20">
          <p className="mono-sm text-muted">Before you book</p>
          <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-x-16">
            {about.faq.map((item) => (
              <div key={item.q} className="border-b border-dotted border-ink pb-4">
                <p className="font-serif text-[22px] leading-tight">{item.q}</p>
                <p className="mt-2 text-[14px] font-light leading-relaxed text-ink/80">{item.a}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <div id="artists" className="mt-16 scroll-mt-28 border-t border-ink pt-6 md:mt-24">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-3">
              <p className="mono-sm text-muted">Artists / Roster</p>
              <p className="mt-2 max-w-[220px] text-[13px] font-light leading-relaxed text-ink/70">
                {about.rosterBlurb}
              </p>
            </div>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 md:col-span-9">
              {artists.length > 0 ? (
                artists.map(([name, role]) => (
                  <div key={name} className="border-b border-dotted border-ink pb-2">
                    <p className="font-serif text-[26px] leading-none">{name}</p>
                    <p className="mono-sm mt-2 text-muted">{role}</p>
                  </div>
                ))
              ) : (
                <div className="border-b border-dotted border-ink pb-2">
                  <p className="font-serif text-[26px] leading-none">[TODO]</p>
                  <p className="mono-sm mt-2 text-muted">[TODO: name and role]</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-ink pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-light leading-relaxed text-ink/75">
            {site.availability}. {site.hours}.
          </p>
          <Link
            to="/contact"
            className="mono-sm w-fit border-b border-dotted border-ink pb-1 transition-colors hover:text-muted"
          >
            Get in touch
          </Link>
        </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 right-[-8vw] z-0 select-none whitespace-nowrap font-serif text-[26vw] italic leading-none text-[#E8E5E1]"
        >
          {site.founder}
        </div>
      </section>

      <section className="page-shell pb-20 md:pb-28">
        <div className="grid gap-6 border-t border-dotted border-ink pt-4 sm:grid-cols-3">
          <div>
            <p className="mono-sm text-muted">Based</p>
            <p className="mt-1 text-[14px]">{about.based}</p>
          </div>
          <div>
            <p className="mono-sm text-muted">Working</p>
            <p className="mt-1 text-[14px]">{site.workingArea}</p>
          </div>
          <div>
            <p className="mono-sm text-muted">Languages</p>
            <div className="mt-1 flex gap-1.5">
              {about.languages.map((language) => (
                <Tag key={language}>{language}</Tag>
              ))}
            </div>
          </div>
        </div>
      </section>

      <BackHome />
    </div>
  )
}
