import Link from 'next/link'
import { AkCut } from '@swufefox/ak-ui-react'

import { ui } from '@/lib/i18n'
import { homePath } from '@/lib/urls'
import { bookConfig, type Locale } from '@/book.config'
import { SiteNav } from './site-nav'
import { ThemeToggle } from './theme-toggle'

export function SiteHeader({
  locale,
  otherLocale,
  otherSlugs,
  languageHref,
}: {
  locale: Locale
  otherLocale: Locale
  otherSlugs: string[]
  languageHref?: string
}) {
  const copy = ui(locale)

  return (
    <header className="site-header">
      <Link className="brand" href={homePath(locale)}>
        <AkCut as="span" size="sm" className="brand__mark" aria-hidden="true">
          {bookConfig.title.slice(0, 2).toUpperCase()}
        </AkCut>
        <span className="brand__name" translate="no">{bookConfig.title}</span>
        <span className="brand__suffix">{bookConfig.suffix}</span>
      </Link>
      <div className="site-nav__group">
        <SiteNav
          locale={locale}
          aboutUrl={bookConfig.about}
          otherLocale={otherLocale}
          otherLocaleName={bookConfig.localeNames[otherLocale]}
          otherSlugs={otherSlugs}
          languageHref={languageHref}
          labels={{
            home: copy.home,
            contents: bookConfig.nav[locale].contents,
            search: bookConfig.nav[locale].search,
            about: bookConfig.nav[locale].about,
            menu: copy.navMenu,
            close: copy.close,
            language: copy.switchLanguage,
          }}
        />
        <ThemeToggle label={copy.themeToggle} />
      </div>
    </header>
  )
}