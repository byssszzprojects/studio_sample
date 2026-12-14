import { Link } from 'react-router-dom'
import notFound from '../content/notfound.json'

export default function NotFound() {
  return (
    <section className="page-shell flex min-h-[80vh] flex-col justify-center py-24">
      <p className="mono-sm text-muted">Error / 404</p>
      <h1 className="display mt-3 text-[64px] leading-[0.85] md:text-[170px]">
        {notFound.headingLine1}
        <br />
        {notFound.headingLine2}
      </h1>
      <p className="mt-6 max-w-md text-[15px] font-light leading-relaxed text-ink/75">
        {notFound.body}
      </p>
      <div className="mt-8 flex flex-wrap gap-6">
        <Link to="/" className="mono-sm border-b border-dotted border-ink pb-1">
          Return home →
        </Link>
        <Link to="/works" className="mono-sm border-b border-dotted border-ink pb-1">
          All works →
        </Link>
        <Link to="/contact" className="mono-sm border-b border-dotted border-ink pb-1">
          Contact →
        </Link>
      </div>
    </section>
  )
}
