import { bookConfig, type Locale } from '@/book.config'

const base = bookConfig.url.replace(/\/$/, '')

export function getSocialImage(locale: Locale) {
  const title = `${bookConfig.title} ${bookConfig.suffix}`.trim()
  const alt = `${title} — ${bookConfig.description[locale]}`
  if (bookConfig.socialImage) {
    const url = /^https?:\/\//i.test(bookConfig.socialImage)
      ? bookConfig.socialImage
      : `${base}${bookConfig.socialImage}`
    return { url, alt }
  }

  return {
    url: `${base}/og.png`,
    width: 1200,
    height: 630,
    alt,
  }
}
