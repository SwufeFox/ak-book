'use client'

import { AkSearch } from '@swufefox/ak-ui-react'
import { useMemo, useSyncExternalStore, type ReactNode } from 'react'

import { chapterPath } from '@/lib/urls'
import type { Locale } from '@/book.config'

const SEARCH_EVENT = 'ak-search-change'

function subscribeSearch(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange)
  window.addEventListener(SEARCH_EVENT, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(SEARCH_EVENT, onChange)
  }
}

function readSearch(): string {
  return window.location.search
}

function serverSearch(): string {
  return ''
}

export interface SearchChapterItem {
  slug: string
  number: string
  part?: string
  title: string
  description: string
  headings: string[]
  excerpt: string
  readTime: string
}

interface Labels {
  label: string
  placeholder: string
  foundOne: string
  foundMany: string
  none: string
  clear: string
  hint: string
}

function terms(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function score(item: SearchChapterItem, words: string[]): number {
  const title = item.title.toLowerCase()
  const part = (item.part ?? '').toLowerCase()
  const description = item.description.toLowerCase()
  const headings = item.headings.join(' ').toLowerCase()
  const body = item.excerpt.toLowerCase()

  let total = 0
  for (const word of words) {
    if (title.includes(word)) total += 6
    if (headings.includes(word)) total += 3
    if (part.includes(word) || description.includes(word)) total += 2
    if (body.includes(word)) total += 1
  }
  return total
}

function buildSnippet(item: SearchChapterItem, words: string[]): string {
  const body = item.excerpt
  if (!body) return item.description
  const lower = body.toLowerCase()
  let hit = -1
  for (const word of words) {
    const idx = lower.indexOf(word)
    if (idx !== -1 && (hit === -1 || idx < hit)) hit = idx
  }
  if (hit === -1) return item.description || body.slice(0, 140)
  const start = Math.max(0, hit - 40)
  const end = Math.min(body.length, hit + 110)
  return `${start > 0 ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`
}

function highlight(text: string, words: string[]): ReactNode {
  if (words.length === 0) return text
  const pattern = new RegExp(`(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return text.split(pattern).map((part, index) =>
    words.includes(part.toLowerCase()) ? <mark key={index}>{part}</mark> : part,
  )
}

export function SearchClient({
  items,
  locale,
  labels,
}: {
  items: SearchChapterItem[]
  locale: Locale
  labels: Labels
}) {
  const search = useSyncExternalStore(subscribeSearch, readSearch, serverSearch)
  const query = useMemo(() => new URLSearchParams(search).get('q') ?? '', [search])
  const words = useMemo(() => terms(query), [query])

  const setQuery = (next: string) => {
    const url = new URL(window.location.href)
    if (next) url.searchParams.set('q', next)
    else url.searchParams.delete('q')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    window.dispatchEvent(new Event(SEARCH_EVENT))
  }

  const results = useMemo(() => {
    if (words.length === 0) return []
    return items
      .map((item, idx) => ({ item, idx, rank: score(item, words) }))
      .filter((entry) => entry.rank > 0)
      .sort((a, b) => b.rank - a.rank || a.idx - b.idx)
      .map((entry) => entry.item)
  }, [items, words])

  return (
    <>
      <AkSearch
        className="search-form"
        label={labels.label}
        placeholder={labels.placeholder}
        shortcut="/"
        value={query}
        onValueChange={setQuery}
      />
      <p className="search-status" aria-live="polite">
        {words.length === 0
          ? labels.hint
          : results.length === 0
            ? labels.none
            : results.length === 1
              ? labels.foundOne
              : labels.foundMany.replace('{count}', String(results.length))}
        {words.length > 0 && results.length === 0 ? (
          <button type="button" className="search-status__clear" onClick={() => setQuery('')}>
            {labels.clear}
          </button>
        ) : null}
      </p>
      {results.length > 0 ? (
        <ol className="book-search-results" aria-label={labels.label}>
          {results.map((item) => {
            const snippet = buildSnippet(item, words)
            return (
              <li key={item.slug} className="book-search-result">
                <a className="book-search-result__link" href={chapterPath(locale, item.slug)}>
                  <div className="book-search-result__meta">
                    <span className="book-search-result__num">{item.number || '—'}</span>
                    {item.part ? <span className="book-search-result__part">{item.part}</span> : null}
                    <span className="book-search-result__time">{item.readTime}</span>
                  </div>
                  <h2 className="book-search-result__title">{highlight(item.title, words)}</h2>
                  {snippet ? (
                    <p className="book-search-result__snippet">{highlight(snippet, words)}</p>
                  ) : null}
                </a>
              </li>
            )
          })}
        </ol>
      ) : null}
    </>
  )
}