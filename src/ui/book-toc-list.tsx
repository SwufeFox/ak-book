import type { ReactNode } from 'react'

export interface BookTocChapterItem {
  slug: string
  href: string
  number?: string
  title: ReactNode
  description?: ReactNode
  readTime?: string
  depth?: number
}

export interface BookTocPartGroup {
  id: string
  title?: string
  chapters: readonly BookTocChapterItem[]
}

export interface BookTocListProps {
  parts: readonly BookTocPartGroup[]
  label: string
  empty: ReactNode
  className?: string
}

export function BookTocList({ parts, label, empty, className }: BookTocListProps) {
  const hasChapters = parts.some((part) => part.chapters.length > 0)
  if (!hasChapters) {
    return <p className="book-toc-list__empty">{empty}</p>
  }

  return (
    <nav className={className ? `book-toc-list ${className}` : 'book-toc-list'} aria-label={label}>
      {parts.map((part, partIndex) => (
        <section key={part.id} className="book-toc-part">
          {part.title ? (
            <header className="book-toc-part__header">
              <span className="book-toc-part__index">
                {String(partIndex + 1).padStart(2, '0')}
              </span>
              <h3 className="book-toc-part__title">{part.title}</h3>
            </header>
          ) : null}
          <ol className="book-toc-part__list">
            {part.chapters.map((chapter) => (
              <li
                key={chapter.slug}
                className={chapter.depth && chapter.depth > 0 ? 'book-toc-item book-toc-item--sub' : 'book-toc-item'}
              >
                <a className="book-toc-item__link" href={chapter.href}>
                  <span className="book-toc-item__num">
                    {chapter.number || '—'}
                  </span>
                  <span className="book-toc-item__body">
                    <span className="book-toc-item__title">{chapter.title}</span>
                    {chapter.description ? (
                      <span className="book-toc-item__desc">{chapter.description}</span>
                    ) : null}
                  </span>
                  {chapter.readTime ? (
                    <span className="book-toc-item__time">{chapter.readTime}</span>
                  ) : null}
                </a>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </nav>
  )
}
