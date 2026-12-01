import type { Metadata } from 'next'
import '@swufefox/ak-ui-react/style.css'
import 'katex/dist/katex.min.css'
import '@/styles/components.css'
import '@/styles/globals.css'

import { AkGridBackdrop } from '@swufefox/ak-ui-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getChapters } from '@/lib/books'
import { otherLocale, ui } from '@/lib/i18n'
import { getSocialImage } from '@/lib/social'
import { THEME_COLORS, THEME_STORAGE_KEY } from '@/lib/theme'
import { homePath } from '@/lib/urls'
import { bookConfig, type Locale } from '@/book.config'

/** Runs before paint so the page never flashes the wrong colour scheme or font scale. */
const themeScript = `(function(){var root=document.documentElement;var colors=${JSON.stringify(THEME_COLORS)};function paint(t){root.dataset.akTheme=t;var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}m.content=colors[t]||colors.archive}try{var f=localStorage.getItem('ak-book-font-size-v1');if(f==='sm'||f==='md'||f==='lg'){root.dataset.akFont=f}var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='archive'||t==='light'){paint('archive');return}if(t==='terminal'||t==='dark'){paint('terminal');return}}catch(e){}paint('archive')})()`

export function SiteHead() {
  return (
    <>
      <meta name="theme-color" content={THEME_COLORS.archive} />
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
    </>
  )
}

export function getLayoutMetadata(locale: Locale): Metadata {
  const socialImage = getSocialImage(locale)

  return {
    metadataBase: new URL(bookConfig.url),
    title: {
      default: `${bookConfig.title} ${bookConfig.suffix}`.trim(),
      template: `%s · ${bookConfig.title}`,
    },
    description: bookConfig.description[locale],
    applicationName: bookConfig.title,
    authors: bookConfig.authors.map((name) => ({ name })),
    creator: bookConfig.author,
    alternates: {
      canonical: homePath(locale),
      languages: Object.fromEntries(
        bookConfig.locales.map((entry) => [entry, homePath(entry)]),
      ),
    },
    openGraph: {
      type: 'website',
      siteName: bookConfig.title,
      title: `${bookConfig.title} ${bookConfig.suffix}`.trim(),
      description: bookConfig.description[locale],
      locale,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${bookConfig.title} ${bookConfig.suffix}`.trim(),
      description: bookConfig.description[locale],
      images: [socialImage],
    },
    robots: { index: true, follow: true },
    icons: { icon: bookConfig.favicon },
  }
}

export default async function SiteShell({
  children,
  locale: resolved,
  languageHref,
}: {
  children: React.ReactNode
  locale: Locale
  languageHref?: string
}) {
  const copy = ui(resolved)
  const target = otherLocale(resolved)
  const otherChapters = await getChapters(target)
  const otherSlugs = otherChapters.map((chapter) => chapter.slug)

  return (
    <div className="site-canvas">
      <AkGridBackdrop variant="grid" className="site-canvas__grid" aria-hidden="true" />
      <div className="shell shell--book">
        <a className="skip" href="#main">
          {copy.skip}
        </a>
        <SiteHeader
          locale={resolved}
          otherLocale={target}
          otherSlugs={otherSlugs}
          languageHref={languageHref}
        />
        <main id="main">{children}</main>
        <SiteFooter locale={resolved} />
      </div>
    </div>
  )
}
