/**
 * Book configuration.
 *
 * Template defaults live here. The content builder supplies book.override.json
 * from the content repository's optional book.json.
 */

import overrides from './book.override.json'
import type { BookOptions } from './book-options'

const bookOptions: BookOptions = overrides

export const locales = ['zh', 'en'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'zh'

/** UI strings. Keep one entry per locale; the type enforces exhaustiveness. */
export interface UiStrings {
  skip: string
  home: string
  contents: string
  navMenu: string
  close: string
  switchLanguage: string
  themeToggle: string
  bookOverview: string
  startReading: string
  continueReading: string
  chapterLabel: (num: string) => string
  chapterIndex: string
  partLabel: string
  edition: string
  authors: string
  readingTime: string
  readMinutes: (minutes: number) => string
  wordsCount: (count: number) => string
  chaptersCount: (count: number) => string
  partsCount: (count: number) => string
  updated: (date: string) => string
  toc: string
  sidebarTitle: string
  sidebarToggle: string
  sidebarFilter: string
  sidebarEmpty: string
  breadcrumb: string
  chapterNavigation: string
  colophon: string
  licenseText: string
  source: string
  previousChapter: string
  nextChapter: string
  backToTop: string
  empty: string
  notFoundTitle: string
  notFoundText: string
  notFoundAction: string
  searchLabel: string
  searchPlaceholder: string
  searchFoundOne: string
  searchFoundMany: string
  searchNone: string
  searchClear: string
  searchHint: string
  copyCode: string
  copied: string
  fontSmaller: string
  fontReset: string
  fontLarger: string
  focusMode: string
  exitFocusMode: string
  keyboardHint: string
  progressRead: string
  calloutNote: string
  calloutTip: string
  calloutImportant: string
  calloutWarning: string
  calloutCaution: string
}

export interface BookConfig {
  /** Display title of the book, shown in the header, cover, and <title>. */
  title: string
  /** Optional subtitle shown on the cover page. */
  subtitle: Record<Locale, string>
  /** Small latin label printed next to the title in the header. */
  suffix: string
  /** Version or edition tag (e.g. "v1.0", "2026 Ed."). */
  edition?: string
  /** Book blurb used on the cover page and in meta descriptions. */
  description: Record<Locale, string>
  /** Absolute origin of the deployed site, no trailing slash. */
  url: string
  /** Browser tab icon: a root-relative path or an absolute HTTP(S) URL. */
  favicon: string
  /** Optional cover illustration path or URL. */
  coverImage?: string
  /** Custom sharing image; omitted to generate /og.png from the book identity. */
  socialImage?: string
  author: string
  authors: string[]
  email?: string
  /** External "about" page. */
  about?: string
  repo?: string
  /** Profiles shown in the footer. */
  sameAs?: string[]
  /** Automatically number chapters (01, 02, 1.1...) unless overridden. */
  numbering: boolean
  /** Locale used when the visitor did not ask for another one. */
  defaultLocale: Locale
  /** Every locale the book is published in. */
  locales: Locale[]
  /** Endonyms, shown in the language switcher. */
  localeNames: Record<Locale, string>
  /** Labels for the header navigation. */
  nav: Record<Locale, { contents: string; search: string; about: string }>
  /** Content licence shown in the chapter colophon. */
  license: {
    name: string
    url: string
  }
}

const bookDefaults: BookConfig = {
  title: 'ak-book',
  subtitle: {
    zh: '结构化电子书与长文手册模板',
    en: 'Structured digital book & handbook template',
  },
  suffix: '/ book',
  edition: 'v0.1',
  description: {
    zh: '把 Markdown 章节目录构建成双语静态电子书：支持分卷目录、侧栏导航、章节续读、全书检索与技术图表。',
    en: 'Build a bilingual static book from Markdown chapters with multi-part navigation, reading progress, full-book search, and technical figures.',
  },
  url: 'https://example.com',
  favicon: '/favicon.svg',
  author: 'your-name',
  authors: ['your-name'],
  email: 'hello@example.com',
  about: 'https://example.com/about',
  repo: 'https://github.com/SwufeFox/ak-book',
  sameAs: ['https://github.com/SwufeFox'],
  numbering: true,
  defaultLocale,
  locales: [...locales],
  localeNames: {
    zh: '中文',
    en: 'English',
  },
  nav: {
    zh: { contents: '目录', search: '搜索', about: '关于' },
    en: { contents: 'Contents', search: 'Search', about: 'About' },
  },
  license: {
    name: 'CC BY-NC-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  },
}

function resolveSubtitle(raw: BookOptions['subtitle']): Record<Locale, string> {
  if (typeof raw === 'string') return { zh: raw, en: raw }
  return { ...bookDefaults.subtitle, ...raw }
}

const resolvedAuthors = bookOptions.authors && bookOptions.authors.length > 0
  ? bookOptions.authors
  : bookOptions.author
    ? [bookOptions.author]
    : bookDefaults.authors

export const bookConfig: BookConfig = {
  ...bookDefaults,
  ...bookOptions,
  subtitle: resolveSubtitle(bookOptions.subtitle),
  description: { ...bookDefaults.description, ...bookOptions.description },
  license: { ...bookDefaults.license, ...bookOptions.license },
  author: bookOptions.author ?? resolvedAuthors[0] ?? bookDefaults.author,
  authors: resolvedAuthors,
  numbering: bookOptions.numbering ?? bookDefaults.numbering,
  url: process.env.NEXT_PUBLIC_SITE_URL ?? bookOptions.url ?? bookDefaults.url,
}

export function isLocale(value: string): value is Locale {
  return (bookConfig.locales as string[]).includes(value)
}
