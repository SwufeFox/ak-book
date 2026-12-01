import { bookConfig, type Locale } from '@/book.config'

/**
 * URLs of the default locale live at the root; English gets an `/en` prefix.
 * Both locales have real static routes, including `/chapters/<slug>` for Chinese.
 */
export function localePath(locale: Locale, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  if (locale === bookConfig.defaultLocale) return clean
  return `/${locale}${clean === '/' ? '' : clean}`
}

export function homePath(locale: Locale): string {
  return localePath(locale, '/')
}

export function chapterPath(locale: Locale, slug: string | readonly string[]): string {
  const segments = typeof slug === 'string' ? slug.split('/').filter(Boolean) : slug
  const encoded = segments.map((segment) => encodeURIComponent(segment)).join('/')
  return localePath(locale, `/chapters/${encoded}`)
}

export function searchPath(locale: Locale): string {
  return localePath(locale, '/search')
}
