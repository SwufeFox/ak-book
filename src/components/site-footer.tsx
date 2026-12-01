import { AkCodeId } from '@swufefox/ak-ui-react'

import { bookConfig, type Locale } from '@/book.config'

function profileLabel(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="site-footer__identity">
        <AkCodeId>{bookConfig.title}</AkCodeId>
        {bookConfig.edition ? <span className="site-footer__edition">{bookConfig.edition}</span> : null}
        <span>© {year} {bookConfig.authors.join(' · ')}</span>
      </div>
      <nav aria-label={bookConfig.nav[locale].about}>
        {bookConfig.repo ? (
          <a href={bookConfig.repo} rel="noreferrer">
            {profileLabel(bookConfig.repo)}
          </a>
        ) : null}
        {bookConfig.sameAs?.map((url) => (
          <a key={url} href={url} rel="me">
            {profileLabel(url)}
          </a>
        ))}
        {bookConfig.email ? <a href={`mailto:${bookConfig.email}`}>Email</a> : null}
      </nav>
    </footer>
  )
}