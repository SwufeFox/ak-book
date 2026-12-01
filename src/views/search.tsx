import type { Metadata } from 'next'
import { AkHeading } from '@swufefox/ak-ui-react'

import { SearchClient } from '@/components/search-client'
import { extractHeadings, extractPlainText, getChapters } from '@/lib/books'
import { ui } from '@/lib/i18n'
import { kicker } from '@/lib/kickers'
import { searchPath } from '@/lib/urls'
import { bookConfig, type Locale } from '@/book.config'

export function getSearchMetadata(resolved: Locale): Metadata {
  return {
    title: bookConfig.nav[resolved].search,
    description: bookConfig.description[resolved],
    alternates: {
      canonical: searchPath(resolved),
      languages: Object.fromEntries(
        bookConfig.locales.map((entry) => [entry, searchPath(entry)]),
      ),
    },
    robots: { index: false, follow: true },
  }
}

export default async function SearchPage({ locale: resolved }: { locale: Locale }) {
  const copy = ui(resolved)
  const chapters = await getChapters(resolved)

  const items = chapters.map((chapter) => ({
    slug: chapter.slug,
    number: chapter.number,
    part: chapter.part,
    title: chapter.title,
    description: chapter.description,
    headings: extractHeadings(chapter.body),
    excerpt: extractPlainText(chapter.body).slice(0, 4000),
    readTime: copy.readMinutes(chapter.minutes),
  }))

  return (
    <section className="route-page search-page">
      <header className="route-head">
        <AkHeading
          title={bookConfig.nav[resolved].search}
          en={kicker(resolved, 'search')}
          stack
          level={1}
          size="lg"
        />
        <SearchClient
          items={items}
          locale={resolved}
          labels={{
            label: copy.searchLabel,
            placeholder: copy.searchPlaceholder,
            foundOne: copy.searchFoundOne,
            foundMany: copy.searchFoundMany,
            none: copy.searchNone,
            clear: copy.searchClear,
            hint: copy.searchHint,
          }}
        />
      </header>
    </section>
  )
}