'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { AkMobileMenu } from '@swufefox/ak-ui-react'

import { chapterPath, homePath, searchPath } from '@/lib/urls'
import { bookConfig, type Locale } from '@/book.config'

export interface NavLabels {
  home: string
  contents: string
  search: string
  about: string
  menu: string
  close: string
  language: string
}

interface Props {
  locale: Locale
  labels: NavLabels
  aboutUrl?: string
  otherLocale: Locale
  otherLocaleName: string
  otherSlugs: string[]
  languageHref?: string
}

function noopSubscribe(): () => void {
  return () => {}
}

function switchTarget(pathname: string, from: Locale, to: Locale, otherSlugs: string[]): string {
  const segments = pathname.split('/').filter(Boolean)
  if (segments[0] === from) segments.shift()
  if (segments[0] === 'chapters' && segments.length >= 2) {
    let slug: string
    try {
      slug = segments.slice(1).map((part) => decodeURIComponent(part)).join('/')
    } catch {
      return homePath(to)
    }
    return otherSlugs.includes(slug) ? chapterPath(to, slug) : homePath(to)
  }
  const rest = segments.length > 0 ? `/${segments.join('/')}` : '/'
  if (to === bookConfig.defaultLocale) return rest
  return `/${to}${rest === '/' ? '' : rest}`
}

export function SiteNav({
  locale,
  labels,
  aboutUrl,
  otherLocale,
  otherLocaleName,
  otherSlugs,
  languageHref,
}: Props) {
  const pathname = usePathname()
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false)
  const computedLanguageHref = languageHref ?? switchTarget(pathname, locale, otherLocale, otherSlugs)

  const isHome = pathname === homePath(locale) || pathname === `${homePath(locale)}/`
  const isSearch = pathname.includes('/search')

  const links = (
    <>
      <Link href={homePath(locale)} aria-current={isHome ? 'page' : undefined}>
        {labels.contents}
      </Link>
      <Link href={searchPath(locale)} aria-current={isSearch ? 'page' : undefined}>
        {labels.search}
      </Link>
      {aboutUrl ? (
        <a href={aboutUrl} rel="me">
          {labels.about}
          <span aria-hidden="true"> ↗</span>
        </a>
      ) : null}
    </>
  )

  return (
    <>
      <nav className="site-nav" aria-label={labels.menu}>
        {links}
        <Link
          href={computedLanguageHref}
          hrefLang={otherLocale}
          lang={otherLocale}
          aria-label={labels.language}
        >
          {otherLocaleName}
        </Link>
      </nav>
      {mounted ? (
        <AkMobileMenu label={labels.menu} closeLabel={labels.close}>
          {links}
          <Link
            href={computedLanguageHref}
            hrefLang={otherLocale}
            lang={otherLocale}
          >
            {otherLocaleName}
          </Link>
        </AkMobileMenu>
      ) : null}
    </>
  )
}
