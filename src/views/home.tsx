import type { Metadata } from 'next'
import Link from 'next/link'
import { AkDivider, AkHeading } from '@swufefox/ak-ui-react'

import { ContinueReading } from '@/components/continue-reading'
import { getBook } from '@/lib/books'
import { ui } from '@/lib/i18n'
import { kicker } from '@/lib/kickers'
import { chapterPath } from '@/lib/urls'
import { bookConfig, type Locale } from '@/book.config'
import { BookHero } from '@/ui/book-hero'
import { BookTocList } from '@/ui/book-toc-list'

export function getHomeMetadata(resolved: Locale): Metadata {
  return {
    title: `${bookConfig.title} ${bookConfig.suffix}`.trim(),
    description: bookConfig.description[resolved],
  }
}

export default async function HomePage({ locale: resolved }: { locale: Locale }) {
  const copy = ui(resolved)
  const book = await getBook(resolved)
  const firstChapter = book.chapters[0]
  const namedPartsCount = book.parts.filter((part) => part.title).length

  const tocParts = book.parts.map((part) => ({
    id: part.id,
    title: part.title || undefined,
    chapters: part.chapters.map((chapter) => ({
      slug: chapter.slug,
      href: chapterPath(resolved, chapter.slugSegments),
      number: chapter.number,
      title: chapter.title,
      description: chapter.description || undefined,
      readTime: copy.readMinutes(chapter.minutes),
      depth: chapter.depth,
    })),
  }))

  const statsItems = [
    namedPartsCount > 0 ? copy.partsCount(namedPartsCount) : null,
    copy.chaptersCount(book.chapters.length),
    book.totalWords > 0 ? copy.wordsCount(book.totalWords) : null,
    book.totalMinutes > 0 ? copy.readMinutes(book.totalMinutes) : null,
  ].filter((item): item is string => Boolean(item))

  return (
    <div className="book-home">
      <section className="book-cover">
        <BookHero
          eyebrow={bookConfig.suffix.replace(/^\s*\/\s*/, '').trim() || copy.bookOverview}
          edition={bookConfig.edition}
          title={bookConfig.title}
          subtitle={bookConfig.subtitle[resolved]}
          description={bookConfig.description[resolved]}
          authors={bookConfig.authors}
          coverImage={bookConfig.coverImage}
          coverAlt={bookConfig.title}
          actions={
            firstChapter ? (
              <>
                <Link className="cta" href={chapterPath(resolved, firstChapter.slugSegments)}>
                  {copy.startReading} →
                </Link>
                <ContinueReading
                  locale={resolved}
                  validSlugs={book.chapters.map((chapter) => chapter.slug)}
                  label={copy.continueReading}
                />
              </>
            ) : null
          }
          meta={
            statsItems.length > 0 ? (
              <span className="book-cover__stats">
                {statsItems.map((stat) => (
                  <span key={stat}>{stat}</span>
                ))}
              </span>
            ) : null
          }
        />
      </section>

      <section className="book-syllabus">
        <AkDivider className="home-divider" variant="accent" aria-hidden="true" />
        <AkHeading
          title={copy.contents}
          en={kicker(resolved, 'table of contents')}
          level={2}
          size="md"
          extra={<span className="home-archive__count">{copy.chaptersCount(book.chapters.length)}</span>}
        />
        <BookTocList
          parts={tocParts}
          label={copy.contents}
          empty={copy.empty}
        />
      </section>
    </div>
  )
}