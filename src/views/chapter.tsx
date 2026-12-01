import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AkBackTop, AkBreadcrumb, AkCodeId, AkCollapsible, AkDivider, AkHeading, AkNotice } from '@swufefox/ak-ui-react'

import { BookReaderShell } from '@/components/book-reader-bar'
import { ChapterRuntime } from '@/components/chapter-runtime'
import { ChapterToc } from '@/components/chapter-toc'
import { ReadingProgress } from '@/components/reading-progress'
import {
  formatDate,
  getBook,
  getChapter,
  getChapters,
  getChapterTranslation,
  toISODate,
} from '@/lib/books'
import { otherLocale, ui } from '@/lib/i18n'
import { kicker } from '@/lib/kickers'
import { renderMarkdown } from '@/lib/markdown'
import { getSocialImage } from '@/lib/social'
import { chapterPath, homePath } from '@/lib/urls'
import { bookConfig, type Locale } from '@/book.config'
import { BookChapterNav } from '@/ui/book-chapter-nav'

export async function getChapterParams(locale: Locale) {
  return (await getChapters(locale)).map((chapter) => ({ slug: chapter.slugSegments }))
}

export async function getChapterMetadata(resolved: Locale, slugSegments: string[]): Promise<Metadata> {
  const chapter = await getChapter(slugSegments, resolved)
  if (!chapter) return {}

  const languages: Record<string, string> = {}
  for (const entry of bookConfig.locales) {
    const translated = await getChapterTranslation(chapter.slug, entry)
    if (translated) languages[entry] = chapterPath(entry, translated.slugSegments)
  }

  const socialImage = getSocialImage(resolved)
  const fullTitle = chapter.number ? `${chapter.number} ${chapter.title}` : chapter.title

  return {
    title: fullTitle,
    description: chapter.description || bookConfig.description[resolved],
    alternates: {
      canonical: chapterPath(resolved, chapter.slugSegments),
      languages,
    },
    openGraph: {
      type: 'article',
      title: fullTitle,
      description: chapter.description || bookConfig.description[resolved],
      url: chapterPath(resolved, chapter.slugSegments),
      modifiedTime: chapter.updated ? toISODate(chapter.updated) : undefined,
      authors: bookConfig.authors,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: chapter.description || bookConfig.description[resolved],
      images: [socialImage],
    },
  }
}

export default async function ChapterPage({
  locale: resolved,
  slugSegments,
}: {
  locale: Locale
  slugSegments: string[]
}) {
  const book = await getBook(resolved)
  const slug = slugSegments.join('/')
  const chapter = book.chapters.find((entry) => entry.slug === slug)
  if (!chapter) notFound()

  const copy = ui(resolved)
  const { html, toc } = await renderMarkdown(chapter.body, {
    fileDir: chapter.sourceDir,
    locale: resolved,
  })

  const target = otherLocale(resolved)
  const translation = target === resolved ? undefined : await getChapterTranslation(chapter.slug, target)

  const sidebarParts = book.parts.map((part) => ({
    id: part.id,
    title: part.title || undefined,
    chapters: part.chapters.map((entry) => ({
      slug: entry.slug,
      href: chapterPath(resolved, entry.slugSegments),
      title: entry.title,
      number: entry.number || undefined,
      depth: entry.depth,
    })),
  }))

  const prevLink = chapter.prev
    ? {
        href: chapterPath(resolved, chapter.prev.slugSegments),
        title: chapter.prev.title,
        number: chapter.prev.number || undefined,
        part: chapter.prev.part,
      }
    : undefined

  const nextLink = chapter.next
    ? {
        href: chapterPath(resolved, chapter.next.slugSegments),
        title: chapter.next.title,
        number: chapter.next.number || undefined,
        part: chapter.next.part,
      }
    : undefined

  const chapterUrl = chapterPath(resolved, chapter.slugSegments)
  const chapterIndex = book.chapters.findIndex((entry) => entry.slug === chapter.slug) + 1

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Chapter',
    name: chapter.title,
    description: chapter.description || bookConfig.description[resolved],
    position: chapterIndex,
    inLanguage: resolved,
    isPartOf: {
      '@type': 'Book',
      name: bookConfig.title,
      author: bookConfig.authors.map((name) => ({ '@type': 'Person', name })),
    },
    ...(chapter.updated ? { dateModified: toISODate(chapter.updated) } : {}),
    url: `${bookConfig.url}${chapterUrl}`,
  }

  return (
    <>
      <ReadingProgress />
      <BookReaderShell
        parts={sidebarParts}
        activeSlug={chapter.slug}
        activeHref={chapterUrl}
        activeTitle={chapter.title}
        activeNumber={chapter.number}
        locale={resolved}
        prevHref={prevLink?.href}
        nextHref={nextLink?.href}
        sidebarLabels={{
          title: copy.sidebarTitle,
          en: kicker(resolved, 'chapters'),
          filterPlaceholder: copy.sidebarFilter,
          empty: copy.sidebarEmpty,
          close: copy.close,
        }}
        barLabels={{
          sidebarToggle: copy.sidebarToggle,
          fontSmaller: copy.fontSmaller,
          fontReset: copy.fontReset,
          fontLarger: copy.fontLarger,
          focusMode: copy.focusMode,
          exitFocusMode: copy.exitFocusMode,
          keyboardHint: copy.keyboardHint,
        }}
      >
        <article className="chapter-article">
          <header className="chapter-header">
            <div className="chapter-header__meta">
              <AkBreadcrumb
                ariaLabel={copy.breadcrumb}
                items={[
                  { label: copy.contents, href: homePath(resolved) },
                  ...(chapter.part ? [{ label: chapter.part }] : []),
                  { label: chapter.number ? copy.chapterLabel(chapter.number) : chapter.title },
                ]}
              />
            </div>

            <div className="chapter-header__lead">
              {chapter.number ? (
                <p className="chapter-header__kicker">
                  <AkCodeId>{`CH.${chapter.number}`}</AkCodeId>
                  {chapter.part ? <span className="chapter-header__part">{chapter.part}</span> : null}
                </p>
              ) : chapter.part ? (
                <p className="chapter-header__kicker">
                  <span className="chapter-header__part">{chapter.part}</span>
                </p>
              ) : null}

              <AkHeading className="chapter-header__heading" title={chapter.title} level={1} size="lg" />
              {chapter.subtitle ? <p className="chapter-header__subtitle">{chapter.subtitle}</p> : null}
              {chapter.description ? <p className="chapter-header__dek">{chapter.description}</p> : null}

              <dl className="chapter-header__facts">
                <div>
                  <dt>{copy.readingTime}</dt>
                  <dd>
                    {copy.readMinutes(chapter.minutes)} · {copy.wordsCount(chapter.words)}
                  </dd>
                </div>
                {chapter.updated ? (
                  <div>
                    <dt>{copy.edition}</dt>
                    <dd>
                      <time dateTime={chapter.updated}>{copy.updated(formatDate(chapter.updated, resolved))}</time>
                    </dd>
                  </div>
                ) : null}
                {translation ? (
                  <div>
                    <dt>{copy.switchLanguage}</dt>
                    <dd>
                      <Link href={chapterPath(target, translation.slugSegments)} hrefLang={target} lang={target}>
                        {bookConfig.localeNames[target]}
                      </Link>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </header>

          <AkDivider className="chapter-divider" variant="accent" aria-hidden="true" />

          {toc.length > 0 ? (
            <AkCollapsible className="toc-mobile" title={copy.toc}>
              <nav aria-label={copy.toc}>
                <ol>
                  {toc.map((entry) => (
                    <li key={entry.id} className={`level-${entry.level}`}>
                      <a href={`#${entry.id}`}>{entry.title}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            </AkCollapsible>
          ) : null}

          <div className="chapter-body">
            <div
              className="chapter-body__content prose"
              dangerouslySetInnerHTML={{ __html: html }}
            />
            <ChapterToc toc={toc} title={copy.toc} en={kicker(resolved, 'on this page')} />
            <footer className="colophon">
              <AkNotice code="AK / BOOK" title={copy.colophon} variant="info">
                {copy.licenseText}{' '}
                <a href={bookConfig.license.url} rel="license">
                  {bookConfig.license.name}
                </a>
              </AkNotice>
              <dl className="colophon__list">
                <div>
                  <dt>{copy.source}</dt>
                  <dd>
                    <code>{chapter.filePath}</code>
                  </dd>
                </div>
                {chapter.part ? (
                  <div>
                    <dt>{copy.partLabel}</dt>
                    <dd>{chapter.part}</dd>
                  </div>
                ) : null}
              </dl>
            </footer>
          </div>

          <BookChapterNav
            previous={prevLink}
            next={nextLink}
            previousLabel={copy.previousChapter}
            nextLabel={copy.nextChapter}
            ariaLabel={copy.chapterNavigation}
          />
        </article>
      </BookReaderShell>

      <AkBackTop label={copy.backToTop} visibilityHeight={600} />
      <ChapterRuntime labels={{ copy: copy.copyCode, copied: copy.copied }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  )
}
