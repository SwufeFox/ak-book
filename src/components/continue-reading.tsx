'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

import { BOOK_LAST_READ_KEY, type LastReadRecord } from './book-reader-bar'

function subscribe(): () => void {
  return () => {}
}

function readSnapshot(): string {
  try {
    return localStorage.getItem(BOOK_LAST_READ_KEY) ?? ''
  } catch {
    return ''
  }
}

function serverSnapshot(): string {
  return ''
}

export function ContinueReading({
  locale,
  validSlugs,
  label,
}: {
  locale: string
  validSlugs: readonly string[]
  label: string
}) {
  const raw = useSyncExternalStore(subscribe, readSnapshot, serverSnapshot)
  if (!raw) return null

  let record: LastReadRecord | null = null
  try {
    record = JSON.parse(raw) as LastReadRecord
  } catch {
    return null
  }

  if (!record || record.locale !== locale || !validSlugs.includes(record.slug)) {
    return null
  }

  return (
    <Link className="cta cta--secondary" href={record.href}>
      {label}
      {record.number ? ` · ${record.number}` : ''} {record.title}
    </Link>
  )
}
