export interface BookChapterNavLink {
  href: string
  title: string
  number?: string
  part?: string
}

export interface BookChapterNavProps {
  previous?: BookChapterNavLink
  next?: BookChapterNavLink
  previousLabel: string
  nextLabel: string
  ariaLabel: string
  className?: string
}

export function BookChapterNav({
  previous,
  next,
  previousLabel,
  nextLabel,
  ariaLabel,
  className,
}: BookChapterNavProps) {
  if (!previous && !next) return null

  return (
    <nav className={className ? `book-chapter-nav ${className}` : 'book-chapter-nav'} aria-label={ariaLabel}>
      {previous ? (
        <a className="book-chapter-nav__link book-chapter-nav__previous" rel="prev" href={previous.href}>
          <span className="book-chapter-nav__eyebrow">
            ← {previousLabel}
            {previous.number ? ` · ${previous.number}` : ''}
          </span>
          <span className="book-chapter-nav__title">{previous.title}</span>
        </a>
      ) : null}
      {next ? (
        <a className="book-chapter-nav__link book-chapter-nav__next" rel="next" href={next.href}>
          <span className="book-chapter-nav__eyebrow">
            {next.number ? `${next.number} · ` : ''}
            {nextLabel} →
          </span>
          <span className="book-chapter-nav__title">{next.title}</span>
        </a>
      ) : null}
    </nav>
  )
}
