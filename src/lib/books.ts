import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import type { Dirent } from 'node:fs'
import { dirname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path'
import matter from 'gray-matter'

import { bookConfig, defaultLocale, isLocale, type Locale } from '../book.config'

const CONTENT_DIR = join(process.cwd(), 'content')
const CHAPTERS_DIR = join(CONTENT_DIR, 'chapters')

export interface ChapterMeta {
  /** Normalized POSIX slug, e.g. "01-intro" or "part-1/01-intro". */
  slug: string
  /** Path segments for Next.js [...slug] routes. */
  slugSegments: string[]
  title: string
  subtitle?: string
  description: string
  /** Display chapter number, e.g. "01", "1.1", "A", or "" when unnumbered. */
  number: string
  /** Part/Volume title this chapter belongs to (optional). */
  part?: string
  partOrder: number
  order: number
  /** Nesting depth: 0 for top-level chapters, 1 for sub-chapters. */
  depth: number
  /** Parent chapter slug when depth > 0. */
  parentSlug?: string
  /** Optional ISO updated date (YYYY-MM-DD). */
  updated?: string
  locale: Locale
  draft: boolean
  words: number
  minutes: number
}

export interface Chapter extends ChapterMeta {
  /** Raw markdown body, without front matter. */
  body: string
  /** Path relative to project root, for the colophon. */
  filePath: string
  /** Absolute directory of the markdown file, used to resolve relative images & links. */
  sourceDir: string
  /** Previous chapter in linear reading order. */
  prev?: Pick<ChapterMeta, 'slug' | 'slugSegments' | 'title' | 'number' | 'part'>
  /** Next chapter in linear reading order. */
  next?: Pick<ChapterMeta, 'slug' | 'slugSegments' | 'title' | 'number' | 'part'>
}

export interface BookPart {
  id: string
  title: string
  chapters: Chapter[]
}

export interface BookStructure {
  locale: Locale
  parts: BookPart[]
  chapters: Chapter[]
  totalWords: number
  totalMinutes: number
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`)
}

function asString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'string') return value
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === 'number') return String(value)
  return undefined
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value)
  }
  return undefined
}

/**
 * Reading time & word count. CJK is counted per character, everything else per
 * word, so bilingual or mixed technical books are counted accurately.
 */
export function countWords(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
  const cjk = text.match(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff]/g)?.length ?? 0
  const latin = text.replace(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff]/g, ' ').match(/[A-Za-z0-9'\-]+/g)?.length ?? 0
  return cjk + latin
}

export function readingMinutes(markdown: string): number {
  return Math.max(1, Math.round(countWords(markdown) / 380))
}

/** Plain text excerpt for full-book search indexing. */
export function extractPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s*(\[![A-Z]+\]\s*)?/gm, '')
    .replace(/[*_~`]/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Extract h2 and h3 heading text for search weighting. */
export function extractHeadings(markdown: string): string[] {
  const headings: string[] = []
  let inFence = false
  for (const line of markdown.split(/\r?\n/)) {
    if (/^(?:```|~~~)/.test(line.trim())) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line)
    if (match) headings.push(match[2].trim())
  }
  return headings
}

function leadingOrder(name: string): number | undefined {
  const match = /^(\d+)[-_.\s]/.exec(name)
  return match ? Number(match[1]) : undefined
}

function slugFromPath(relPath: string): string {
  return relPath.replace(/\\/g, '/').replace(/\.md$/i, '').replace(/^\/+/, '')
}

function formatChapterNum(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

interface ParsedChapterFile {
  slug: string
  slugSegments: string[]
  title: string
  subtitle?: string
  description: string
  explicitNumber?: string
  numbered?: boolean
  part?: string
  partOrder?: number
  order?: number
  updated?: string
  draft: boolean
  body: string
  filePath: string
  sourceDir: string
  words: number
  minutes: number
}

function parseChapterFile(
  absPath: string,
  localeRoot: string,
  raw: string,
  fallbackTitle?: string,
): ParsedChapterFile {
  const relFromLocale = relative(localeRoot, absPath).replace(/\\/g, '/')
  const filePath = relative(process.cwd(), absPath).replace(/\\/g, '/')
  let parsed: ReturnType<typeof matter>
  try {
    parsed = matter(raw)
  } catch (error) {
    fail(filePath, `front matter is not valid YAML: ${(error as Error).message}`)
  }
  const { data, content } = parsed
  const slug = slugFromPath(relFromLocale)
  const slugSegments = slug.split('/').filter(Boolean)

  const title = asString(data.title)?.trim() || fallbackTitle?.trim()
  if (!title) fail(filePath, 'missing required field "title"')

  const subtitle = asString(data.subtitle)?.trim() || undefined
  const description = asString(data.description)?.trim() ?? ''

  const updated = asString(data.updated) ?? asString(data.date)
  if (updated !== undefined && !DATE_PATTERN.test(updated)) {
    fail(filePath, 'field "updated" (or "date") must be a YYYY-MM-DD string')
  }

  const explicitNumber = asString(data.number)?.trim() ?? asString(data.chapter)?.trim()
  const numbered = typeof data.numbered === 'boolean' ? data.numbered : undefined
  const part = asString(data.part)?.trim() || undefined
  const partOrder = asNumber(data.partOrder)
  const order = asNumber(data.order)
  const draft = data.draft === true

  return {
    slug,
    slugSegments,
    title,
    subtitle,
    description,
    explicitNumber,
    numbered,
    part,
    partOrder,
    order,
    updated,
    draft,
    body: content,
    filePath,
    sourceDir: dirname(absPath),
    words: countWords(content),
    minutes: readingMinutes(content),
  }
}

interface SummaryEntry {
  title: string
  targetPath: string
  part?: string
  depth: number
  parentIndex?: number
  unnumberedPrefix: boolean
}

function findSummaryFile(locale: Locale): string | undefined {
  const candidates = locale === defaultLocale
    ? [join(CONTENT_DIR, 'SUMMARY.md'), join(CHAPTERS_DIR, 'SUMMARY.md')]
    : [
        join(CONTENT_DIR, `SUMMARY.${locale}.md`),
        join(CHAPTERS_DIR, locale, 'SUMMARY.md'),
      ]
  return candidates.find((candidate) => existsSync(candidate))
}

function parseSummaryMarkdown(raw: string): SummaryEntry[] {
  const entries: SummaryEntry[] = []
  let currentPart: string | undefined
  let seenPartHeading = false
  let lastTopIndex: number | undefined

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed === '---' || trimmed.startsWith('<!--')) continue

    const headingMatch = /^(#{1,3})\s+(.+?)\s*#*$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1].length
      const text = headingMatch[2].trim()
      // Ignore a lone top-level "# Summary" / "# 目录" document title
      if (level === 1 && !seenPartHeading && entries.length === 0 && /^(summary|table of contents|目录|全书目录)$/i.test(text)) {
        continue
      }
      currentPart = text
      seenPartHeading = true
      continue
    }

    const listMatch = /^(\s*)[-*+]\s+\[([^\]]+)\]\(([^)]+)\)/.exec(line)
    if (listMatch) {
      const indent = listMatch[1].replace(/\t/g, '  ').length
      const title = listMatch[2].trim()
      const targetPath = listMatch[3].trim()
      const depth = indent >= 2 && lastTopIndex !== undefined ? 1 : 0
      const index = entries.length
      entries.push({
        title,
        targetPath,
        part: currentPart,
        depth,
        parentIndex: depth > 0 ? lastTopIndex : undefined,
        unnumberedPrefix: !seenPartHeading && depth === 0,
      })
      if (depth === 0) lastTopIndex = index
      continue
    }

    // mdBook-style bare prefix link: [Preface](chapters/00-preface.md)
    const bareLink = /^\[([^\]]+)\]\(([^)]+)\)/.exec(trimmed)
    if (bareLink) {
      const index = entries.length
      entries.push({
        title: bareLink[1].trim(),
        targetPath: bareLink[2].trim(),
        part: currentPart,
        depth: 0,
        unnumberedPrefix: true,
      })
      lastTopIndex = index
    }
  }
  return entries
}

function resolveSummaryTarget(summaryFile: string, localeRoot: string, target: string): string {
  const cleanTarget = target.split('#')[0].split('?')[0].trim()
  if (!cleanTarget || /^https?:\/\//i.test(cleanTarget)) {
    fail(relative(process.cwd(), summaryFile), `unsupported chapter link "${target}"`)
  }
  const summaryDir = dirname(summaryFile)
  const candidates = [
    resolve(summaryDir, cleanTarget),
    resolve(localeRoot, cleanTarget),
  ]
  const matched = candidates.find((candidate) => {
    const rel = relative(localeRoot, candidate)
    return !isAbsolute(rel) && !rel.startsWith(`..${sep}`) && rel !== '..' && existsSync(candidate)
  })
  if (!matched) {
    fail(relative(process.cwd(), summaryFile), `chapter file not found inside ${relative(process.cwd(), localeRoot)}: "${target}"`)
  }
  return matched
}

async function scanMarkdownFiles(directory: string, skipLocales: boolean): Promise<string[]> {
  let entries: Dirent[]
  try {
    entries = await readdir(directory, { withFileTypes: true })
  } catch {
    return []
  }
  const files: string[] = []
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.') || entry.name === 'SUMMARY.md') continue
    const full = join(directory, entry.name)
    if (entry.isDirectory()) {
      if (skipLocales && isLocale(entry.name)) continue
      files.push(...(await scanMarkdownFiles(full, false)))
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(full)
    }
  }
  return files
}

function buildBookFromParsed(
  locale: Locale,
  items: Array<{
    parsed: ParsedChapterFile
    part?: string
    partOrder: number
    order: number
    depth: number
    parentSlug?: string
    unnumberedPrefix?: boolean
  }>,
): BookStructure {
  const showDrafts = process.env.NODE_ENV !== 'production'
  const visible = items.filter((item) => showDrafts || !item.parsed.draft)

  // Assign chapter numbers
  let mainCounter = 0
  let subCounter = 0
  const chapters: Chapter[] = visible.map((item) => {
    const { parsed, depth } = item
    let number = ''
    if (parsed.explicitNumber !== undefined) {
      number = parsed.explicitNumber
      if (depth === 0) subCounter = 0
    } else if (bookConfig.numbering && parsed.numbered !== false && !item.unnumberedPrefix) {
      if (depth === 0) {
        mainCounter += 1
        subCounter = 0
        number = formatChapterNum(mainCounter)
      } else {
        subCounter += 1
        number = `${mainCounter || 1}.${subCounter}`
      }
    }

    return {
      slug: parsed.slug,
      slugSegments: parsed.slugSegments,
      title: parsed.title,
      subtitle: parsed.subtitle,
      description: parsed.description,
      number,
      part: item.part ?? parsed.part,
      partOrder: item.partOrder,
      order: item.order,
      depth,
      parentSlug: item.parentSlug,
      updated: parsed.updated,
      locale,
      draft: parsed.draft,
      words: parsed.words,
      minutes: parsed.minutes,
      body: parsed.body,
      filePath: parsed.filePath,
      sourceDir: parsed.sourceDir,
    }
  })

  // Wire linear prev / next navigation across the entire book
  for (let i = 0; i < chapters.length; i++) {
    const prev = i > 0 ? chapters[i - 1] : undefined
    const next = i < chapters.length - 1 ? chapters[i + 1] : undefined
    if (prev) {
      chapters[i].prev = {
        slug: prev.slug,
        slugSegments: prev.slugSegments,
        title: prev.title,
        number: prev.number,
        part: prev.part,
      }
    }
    if (next) {
      chapters[i].next = {
        slug: next.slug,
        slugSegments: next.slugSegments,
        title: next.title,
        number: next.number,
        part: next.part,
      }
    }
  }

  // Group into ordered BookParts preserving chapter order
  const parts: BookPart[] = []
  for (const chapter of chapters) {
    const partTitle = chapter.part ?? ''
    const lastPart = parts[parts.length - 1]
    if (lastPart && lastPart.title === partTitle) {
      lastPart.chapters.push(chapter)
    } else {
      parts.push({
        id: `part-${parts.length + 1}`,
        title: partTitle,
        chapters: [chapter],
      })
    }
  }

  const totalWords = chapters.reduce((sum, ch) => sum + ch.words, 0)
  const totalMinutes = chapters.reduce((sum, ch) => sum + ch.minutes, 0)

  return { locale, parts, chapters, totalWords, totalMinutes }
}

const bookCache = new Map<Locale, BookStructure>()

export async function getBook(locale: Locale): Promise<BookStructure> {
  const cached = bookCache.get(locale)
  if (cached) return cached

  const localeRoot = locale === defaultLocale ? CHAPTERS_DIR : join(CHAPTERS_DIR, locale)
  const summaryFile = findSummaryFile(locale)

  let structure: BookStructure

  if (summaryFile) {
    const summaryRaw = await readFile(summaryFile, 'utf8')
    const summaryEntries = parseSummaryMarkdown(summaryRaw)
    const items: Parameters<typeof buildBookFromParsed>[1] = []
    const seenSlugs = new Set<string>()
    const resolvedSlugs: string[] = []

    for (let i = 0; i < summaryEntries.length; i++) {
      const entry = summaryEntries[i]
      const absPath = resolveSummaryTarget(summaryFile, localeRoot, entry.targetPath)
      const raw = await readFile(absPath, 'utf8')
      const parsed = parseChapterFile(absPath, localeRoot, raw, entry.title)
      if (seenSlugs.has(parsed.slug)) {
        fail(relative(process.cwd(), summaryFile), `duplicate chapter entry "${parsed.slug}"`)
      }
      seenSlugs.add(parsed.slug)
      resolvedSlugs.push(parsed.slug)
      items.push({
        parsed,
        part: entry.part ?? parsed.part,
        partOrder: 0,
        order: i,
        depth: entry.depth,
        parentSlug: entry.parentIndex !== undefined ? resolvedSlugs[entry.parentIndex] : undefined,
        unnumberedPrefix: entry.unnumberedPrefix,
      })
    }

    structure = buildBookFromParsed(locale, items)
  } else {
    const files = await scanMarkdownFiles(localeRoot, locale === defaultLocale)
    const parsedList = await Promise.all(
      files.map(async (absPath) => {
        const raw = await readFile(absPath, 'utf8')
        return parseChapterFile(absPath, localeRoot, raw)
      }),
    )

    // Assign default partOrder & order from frontmatter or filename prefix
    const partFirstSeen = new Map<string, number>()
    for (const parsed of parsedList) {
      const key = parsed.part ?? ''
      if (!partFirstSeen.has(key)) partFirstSeen.set(key, partFirstSeen.size)
    }

    const sortable = parsedList.map((parsed) => {
      const lastSeg = parsed.slugSegments[parsed.slugSegments.length - 1] ?? parsed.slug
      const firstSeg = parsed.slugSegments[0] ?? parsed.slug
      const fileOrder = parsed.order ?? leadingOrder(lastSeg) ?? 9999
      const folderOrder = parsed.partOrder ?? leadingOrder(firstSeg) ?? (partFirstSeen.get(parsed.part ?? '') ?? 0)
      return {
        parsed,
        part: parsed.part,
        partOrder: folderOrder,
        order: fileOrder,
        depth: 0,
      }
    })

    sortable.sort((a, b) =>
      a.partOrder - b.partOrder
      || (a.part ?? '').localeCompare(b.part ?? '')
      || a.order - b.order
      || a.parsed.slug.localeCompare(b.parsed.slug),
    )

    structure = buildBookFromParsed(locale, sortable)
  }

  bookCache.set(locale, structure)
  return structure
}

export async function getChapters(locale: Locale): Promise<Chapter[]> {
  return (await getBook(locale)).chapters
}

export async function getChapter(slug: string | readonly string[], locale: Locale): Promise<Chapter | undefined> {
  const normalized = (typeof slug === 'string' ? slug : slug.join('/')).replace(/^\/+|\/+$/g, '')
  const chapters = await getChapters(locale)
  return chapters.find((chapter) => chapter.slug === normalized)
}

export async function getChapterTranslation(slug: string, locale: Locale): Promise<Chapter | undefined> {
  const chapters = await getChapters(locale)
  return chapters.find((chapter) => chapter.slug === slug && !chapter.draft)
}

/** Resolve a relative .md link from a chapter directory to a known chapter slug. */
export function resolveRelativeChapterSlug(fileDir: string, href: string, locale: Locale): string | undefined {
  const localeRoot = locale === defaultLocale ? CHAPTERS_DIR : join(CHAPTERS_DIR, locale)
  const [rawTarget, hash] = href.split('#')
  if (!rawTarget || !/\.md$/i.test(rawTarget)) return undefined
  const resolved = normalize(resolve(fileDir, rawTarget))
  const rel = relative(localeRoot, resolved).replace(/\\/g, '/')
  if (isAbsolute(rel) || rel.startsWith('../') || rel === '..') return undefined
  const slug = slugFromPath(rel)
  return hash ? `${slug}#${hash}` : slug
}

export function formatDate(date: string, locale: Locale): string {
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return date
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed)
}

export function toISODate(date: string): string {
  return `${date}T00:00:00.000Z`
}

export function siteUrl(path = ''): string {
  return `${bookConfig.url.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`
}
