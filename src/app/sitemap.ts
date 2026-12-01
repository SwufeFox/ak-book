import type { MetadataRoute } from 'next'

import { getChapters, siteUrl } from '@/lib/books'
import { chapterPath, homePath } from '@/lib/urls'
import { bookConfig } from '@/book.config'

export const dynamic = 'force-static'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = []

  for (const locale of bookConfig.locales) {
    entries.push({
      url: siteUrl(homePath(locale)),
      changeFrequency: 'weekly',
      priority: locale === bookConfig.defaultLocale ? 1 : 0.8,
    })

    for (const chapter of await getChapters(locale)) {
      entries.push({
        url: siteUrl(chapterPath(locale, chapter.slugSegments)),
        ...(chapter.updated ? { lastModified: new Date(`${chapter.updated}T00:00:00Z`) } : {}),
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    }
  }

  return entries
}