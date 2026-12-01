import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

import { getChapters } from './src/lib/books'
import { getImageParams } from './src/lib/images'
import { bookConfig } from './src/book.config'

export default async function nextConfig(phase: string): Promise<NextConfig> {
  const development = phase === PHASE_DEVELOPMENT_SERVER
  const pageExtensions = ['tsx', 'ts']

  // Next rejects an empty generateStaticParams() during export. Optional
  // collections therefore opt into their route extension only when nonempty.
  // In development all routes stay registered so new content appears live.
  for (const locale of bookConfig.locales) {
    const chapters = await getChapters(locale)
    if (development || chapters.length > 0) pageExtensions.push(`${locale}-chapter.tsx`)
  }
  if (development || (await getImageParams()).length > 0) pageExtensions.push('images.ts')

  return {
    output: 'export',
    pageExtensions,
    images: { unoptimized: true },
    experimental: { globalNotFound: true },
  }
}