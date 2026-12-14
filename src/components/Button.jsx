import clsx from 'clsx'
import { Link } from 'react-router-dom'

const base =
  'inline-flex h-[52px] items-center justify-center gap-3 rounded-btn border border-ink bg-panel px-8 text-[11px] font-medium uppercase tracking-[0.14em] text-ink transition-colors duration-300 ease-editorial hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export default function Button({ children, to, href, className = '', arrow = false, ...rest }) {
  const content = (
    <>
      <span>{children}</span>
      {arrow && <span aria-hidden="true">↗</span>}
    </>
  )
  const cls = clsx(base, className)

  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    )
  }
  return (
    <button type="button" className={cls} {...rest}>
      {content}
    </button>
  )
}
