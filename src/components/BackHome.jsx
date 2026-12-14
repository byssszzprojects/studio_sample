import { Link } from 'react-router-dom'

export default function BackHome() {
  return (
    <div className="page-shell pb-12 pt-4 md:pb-16">
      <Link
        to="/"
        className="mono-sm inline-block border-b border-dotted border-ink pb-0.5 transition-colors duration-300 hover:text-muted"
      >
        ← Back to home
      </Link>
    </div>
  )
}
