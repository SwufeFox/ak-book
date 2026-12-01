import type { Locale } from '@/book.config'

export function kicker(locale: Locale, en: string): string | undefined {
  return locale === 'zh' ? en : undefined
}
