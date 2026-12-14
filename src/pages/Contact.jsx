import Button from '../components/Button'
import BackHome from '../components/BackHome'
import { site } from '../data/site'
import contact from '../content/contact.json'
import { isTodo, usableHref } from '../lib/content'

export default function Contact() {
  const mailto = usableHref(site.email, (email) => `mailto:${email}`)
  const tel = usableHref(site.phone, (phone) => `tel:${phone.replace(/\s/g, '')}`)

  return (
    <div className="pb-20 md:pb-28">
      <section className="page-shell pt-28 md:pt-36">
        <div className="flex items-center justify-between gap-4">
          <p className="mono-sm text-muted">Contact</p>
          <p className="mono-sm text-muted">{site.city}</p>
        </div>

        <h1 className="display mt-6 text-[64px] leading-[0.85] md:text-[170px]">
          {contact.heading}
        </h1>

        <div className="mt-12 grid gap-10 border-t border-ink pt-6 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-7">
            <p className="mono-sm text-muted">Email</p>
            {mailto ? (
              <a
                href={mailto}
                className="mt-2 block w-fit border-b border-dotted border-ink pb-1 font-display text-[24px] font-bold leading-none tracking-[-0.03em] transition-colors duration-300 hover:text-muted sm:text-[32px] md:text-[42px]"
              >
                {site.email}
              </a>
            ) : (
              <p className="mt-2 w-fit font-display text-[24px] font-bold leading-none tracking-[-0.03em] sm:text-[32px] md:text-[42px]">
                {site.email}
              </p>
            )}

            {mailto && (
              <Button href={mailto} className="mt-8" arrow>
                Get in touch
              </Button>
            )}

            <p className="mt-8 max-w-md text-[14px] font-light leading-relaxed text-ink/75">
              {contact.lead}
            </p>
            <p className="mt-4 max-w-md text-[14px] font-light leading-relaxed text-ink/75">
              {contact.replyTime}
            </p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              <a
                href={site.instagram}
                target="_blank"
                rel="noreferrer"
                className="mono-sm border-b border-dotted border-ink pb-0.5"
              >
                Instagram ↗
              </a>
              {tel ? (
                <a href={tel} className="mono-sm border-b border-dotted border-ink pb-0.5">
                  {site.phone}
                </a>
              ) : (
                <span className="mono-sm">{site.phone}</span>
              )}
            </div>
          </div>

          <div className="md:col-span-5 md:text-right">
            <p className="mono-sm text-muted">Studio</p>
            <address className="mt-2 not-italic text-[14px] font-light leading-relaxed text-ink/80">
              {site.address[0]}
              <br />
              {site.address[1]}
            </address>

            <p className="mono-sm mt-8 text-muted">Hours</p>
            <p className="mt-2 text-[14px] font-light text-ink/80">{site.hours}</p>

            <p className="mono-sm mt-8 text-muted">Availability</p>
            <p className="mt-2 text-[14px] font-light text-ink/80">{site.availability}</p>

            {!isTodo(contact.visitNote) && (
              <p className="mt-2 text-[14px] font-light text-ink/80">{contact.visitNote}</p>
            )}

            <p className="mono-sm mt-8 text-muted">Elsewhere</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 md:justify-end">
              {site.social.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[14px] font-light text-ink/80 transition-colors hover:text-muted"
                >
                  {item.label} ↗
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-4 border-t border-dotted border-ink pt-4 sm:grid-cols-3">
          <p className="mono-sm text-muted">{contact.availabilityNote}</p>
          <p className="mono-sm text-muted">{site.availability}</p>
          <p className="mono-sm text-muted sm:text-right">{site.workingArea}</p>
        </div>
      </section>

      <BackHome />
    </div>
  )
}
