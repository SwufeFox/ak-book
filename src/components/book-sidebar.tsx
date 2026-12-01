'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { AkHeading } from '@swufefox/ak-ui-react'

import { BookSidebarNav, type BookSidebarPart } from '@/ui/book-sidebar-nav'

export const BOOK_PROGRESS_KEY = 'ak-book-read-v1'
export const BOOK_PROGRESS_EVENT = 'ak-book-progress-change'

function subscribeProgress(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(BOOK_PROGRESS_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(BOOK_PROGRESS_EVENT, onChange)
  }
}

function readProgressSnapshot(): string {
  try {
    return localStorage.getItem(BOOK_PROGRESS_KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

function serverProgressSnapshot(): string {
  return '[]'
}

export interface BookSidebarLabels {
  title: string
  en?: string
  filterPlaceholder: string
  empty: string
  close: string
}

export function BookSidebar({
  parts,
  activeSlug,
  locale,
  labels,
  open,
  onClose,
}: {
  parts: readonly BookSidebarPart[]
  activeSlug: string
  locale: string
  labels: BookSidebarLabels
  open: boolean
  onClose: () => void
}) {
  const [filter, setFilter] = useState('')
  const rawProgress = useSyncExternalStore(subscribeProgress, readProgressSnapshot, serverProgressSnapshot)

  const readSet = useMemo(() => {
    try {
      const parsed = JSON.parse(rawProgress) as unknown
      if (Array.isArray(parsed)) return new Set(parsed.filter((item): item is string => typeof item === 'string'))
    } catch {
      // Ignore malformed storage
    }
    return new Set<string>()
  }, [rawProgress])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const query = filter.trim().toLowerCase()

  const filteredParts = useMemo(() => {
    return parts
      .map((part) => ({
        ...part,
        chapters: part.chapters
          .filter((chapter) => {
            if (!query) return true
            return (
              chapter.title.toLowerCase().includes(query)
              || (chapter.number ?? '').toLowerCase().includes(query)
              || (part.title ?? '').toLowerCase().includes(query)
            )
          })
          .map((chapter) => ({
            ...chapter,
            read: readSet.has(`${locale}:${chapter.slug}`),
          })),
      }))
      .filter((part) => part.chapters.length > 0)
  }, [parts, query, readSet, locale])

  const content = (
    <div className="book-sidebar__inner">
      <div className="book-sidebar__header">
        <AkHeading className="book-sidebar__heading" title={labels.title} en={labels.en} level={2} />
        <button
          type="button"
          className="book-sidebar__close"
          onClick={onClose}
          aria-label={labels.close}
        >
          ×
        </button>
      </div>
      <div className="book-sidebar__filter">
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={labels.filterPlaceholder}
          aria-label={labels.filterPlaceholder}
        />
      </div>
      {filteredParts.length > 0 ? (
        <BookSidebarNav
          parts={filteredParts}
          activeSlug={activeSlug}
          ariaLabel={labels.title}
          onSelect={onClose}
        />
      ) : (
        <p className="book-sidebar__empty">{labels.empty}</p>
      )}
    </div>
  )

  return (
    <>
      <aside className="book-sidebar book-sidebar--desktop" aria-label={labels.title}>
        {content}
      </aside>
      {open ? (
        <div className="book-sidebar-drawer" role="dialog" aria-modal="true" aria-label={labels.title}>
          <div className="book-sidebar-drawer__backdrop" onClick={onClose} aria-hidden="true" />
          <div className="book-sidebar-drawer__panel">{content}</div>
        </div>
      ) : null}
    </>
  )
}
