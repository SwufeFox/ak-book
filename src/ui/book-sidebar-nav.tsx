export interface BookSidebarItem {
  slug: string
  href: string
  title: string
  number?: string
  depth?: number
  read?: boolean
}

export interface BookSidebarPart {
  id: string
  title?: string
  chapters: readonly BookSidebarItem[]
}

export interface BookSidebarNavProps {
  parts: readonly BookSidebarPart[]
  activeSlug?: string
  ariaLabel: string
  onSelect?: () => void
  className?: string
}

export function BookSidebarNav({
  parts,
  activeSlug,
  ariaLabel,
  onSelect,
  className,
}: BookSidebarNavProps) {
  return (
    <nav className={className ? `book-sidebar-nav ${className}` : 'book-sidebar-nav'} aria-label={ariaLabel}>
      {parts.map((part) => (
        <div key={part.id} className="book-sidebar-nav__part">
          {part.title ? (
            <p className="book-sidebar-nav__part-title">{part.title}</p>
          ) : null}
          <ol className="book-sidebar-nav__list">
            {part.chapters.map((chapter) => {
              const isActive = activeSlug === chapter.slug
              const classes = [
                'book-sidebar-nav__item',
                chapter.depth && chapter.depth > 0 ? 'book-sidebar-nav__item--sub' : '',
                isActive ? 'is-active' : '',
                chapter.read ? 'is-read' : '',
              ].filter(Boolean).join(' ')

              return (
                <li key={chapter.slug} className={classes}>
                  <a
                    href={chapter.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={onSelect}
                  >
                    {chapter.number ? (
                      <span className="book-sidebar-nav__num">{chapter.number}</span>
                    ) : null}
                    <span className="book-sidebar-nav__title">{chapter.title}</span>
                    {chapter.read && !isActive ? (
                      <span className="book-sidebar-nav__dot" aria-hidden="true" />
                    ) : null}
                  </a>
                </li>
              )
            })}
          </ol>
        </div>
      ))}
    </nav>
  )
}
