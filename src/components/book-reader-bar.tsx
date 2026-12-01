'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore } from 'react'

import { BOOK_PROGRESS_EVENT, BOOK_PROGRESS_KEY, BookSidebar, type BookSidebarLabels } from './book-sidebar'
import type { BookSidebarPart } from '@/ui/book-sidebar-nav'

export const BOOK_LAST_READ_KEY = 'ak-book-last-read-v1'
const FONT_SIZE_KEY = 'ak-book-font-size-v1'
const FONT_SIZE_EVENT = 'ak-book-font-change'
const FONT_SIZES = ['sm', 'md', 'lg'] as const
type FontSize = (typeof FONT_SIZES)[number]

function subscribeFont(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(FONT_SIZE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(FONT_SIZE_EVENT, onChange)
  }
}

function readFontSnapshot(): FontSize {
  try {
    const saved = localStorage.getItem(FONT_SIZE_KEY)
    if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved
  } catch {
    // Ignore storage errors
  }
  return 'md'
}

function serverFontSnapshot(): FontSize {
  return 'md'
}

export interface LastReadRecord {
  locale: string
  slug: string
  href: string
  title: string
  number: string
}

export interface ReaderBarLabels {
  sidebarToggle: string
  fontSmaller: string
  fontReset: string
  fontLarger: string
  focusMode: string
  exitFocusMode: string
  keyboardHint: string
}

export function BookReaderShell({
  parts,
  activeSlug,
  activeHref,
  activeTitle,
  activeNumber,
  locale,
  prevHref,
  nextHref,
  sidebarLabels,
  barLabels,
  children,
}: {
  parts: readonly BookSidebarPart[]
  activeSlug: string
  activeHref: string
  activeTitle: string
  activeNumber: string
  locale: string
  prevHref?: string
  nextHref?: string
  sidebarLabels: BookSidebarLabels
  barLabels: ReaderBarLabels
  children: React.ReactNode
}) {
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const fontSize = useSyncExternalStore(subscribeFont, readFontSnapshot, serverFontSnapshot)

  // Synchronize font attribute & record this chapter as read + last visited
  useEffect(() => {
    document.documentElement.dataset.akFont = fontSize
    try {
      const record: LastReadRecord = {
        locale,
        slug: activeSlug,
        href: activeHref,
        title: activeTitle,
        number: activeNumber,
      }
      localStorage.setItem(BOOK_LAST_READ_KEY, JSON.stringify(record))

      const raw = localStorage.getItem(BOOK_PROGRESS_KEY)
      const list = raw ? (JSON.parse(raw) as unknown) : []
      const set = new Set<string>(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [])
      const key = `${locale}:${activeSlug}`
      if (!set.has(key)) {
        set.add(key)
        localStorage.setItem(BOOK_PROGRESS_KEY, JSON.stringify([...set]))
        window.dispatchEvent(new Event(BOOK_PROGRESS_EVENT))
      }
    } catch {
      // Storage unavailable
    }
  }, [fontSize, locale, activeSlug, activeHref, activeTitle, activeNumber])

  // Keyboard chapter navigation (ArrowLeft / ArrowRight when not typing)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (target?.isContentEditable) return
      if (event.key === 'ArrowLeft' && prevHref) {
        event.preventDefault()
        router.push(prevHref)
      } else if (event.key === 'ArrowRight' && nextHref) {
        event.preventDefault()
        router.push(nextHref)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [prevHref, nextHref, router])

  const applyFont = (next: FontSize) => {
    document.documentElement.dataset.akFont = next
    try {
      localStorage.setItem(FONT_SIZE_KEY, next)
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event(FONT_SIZE_EVENT))
  }

  const stepFont = (delta: -1 | 1) => {
    const idx = FONT_SIZES.indexOf(fontSize)
    const next = FONT_SIZES[Math.max(0, Math.min(FONT_SIZES.length - 1, idx + delta))]
    applyFont(next)
  }

  return (
    <div className={focusMode ? 'book-reader book-reader--focus' : 'book-reader'}>
      <BookSidebar
        parts={parts}
        activeSlug={activeSlug}
        locale={locale}
        labels={sidebarLabels}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
      <div className="book-reader__main">
        <div className="reader-bar">
          <button
            type="button"
            className="reader-bar__btn reader-bar__chapters-btn"
            onClick={() => setDrawerOpen(true)}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none">
              <path d="M3 5h14M3 10h14M3 15h10" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span>{barLabels.sidebarToggle}</span>
          </button>
          <span className="reader-bar__hint">{barLabels.keyboardHint}</span>
          <div className="reader-bar__controls">
            <div className="reader-bar__font-group" role="group" aria-label={barLabels.fontReset}>
              <button
                type="button"
                className="reader-bar__btn"
                onClick={() => stepFont(-1)}
                disabled={fontSize === 'sm'}
                aria-label={barLabels.fontSmaller}
                title={barLabels.fontSmaller}
              >
                A-
              </button>
              <button
                type="button"
                className="reader-bar__btn"
                onClick={() => applyFont('md')}
                aria-label={barLabels.fontReset}
                title={barLabels.fontReset}
              >
                A
              </button>
              <button
                type="button"
                className="reader-bar__btn"
                onClick={() => stepFont(1)}
                disabled={fontSize === 'lg'}
                aria-label={barLabels.fontLarger}
                title={barLabels.fontLarger}
              >
                A+
              </button>
            </div>
            <button
              type="button"
              className="reader-bar__btn reader-bar__focus-btn"
              onClick={() => setFocusMode((value) => !value)}
              aria-pressed={focusMode}
            >
              {focusMode ? barLabels.exitFocusMode : barLabels.focusMode}
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}
