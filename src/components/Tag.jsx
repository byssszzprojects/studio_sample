import clsx from 'clsx'

export default function Tag({ children, inverse = false, className = '', as: Comp = 'span', ...rest }) {
  return (
    <Comp
      className={clsx(
        'inline-flex items-center rounded-pill border border-current px-3 py-1 font-mono text-[9px] uppercase leading-none tracking-[0.12em] sm:text-[10px]',
        inverse ? 'text-paper' : 'text-ink',
        className
      )}
      {...rest}
    >
      {children}
    </Comp>
  )
}
