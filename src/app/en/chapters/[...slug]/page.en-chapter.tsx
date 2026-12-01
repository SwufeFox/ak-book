import ChapterPage, { getChapterMetadata, getChapterParams } from '@/views/chapter'

export const dynamicParams = false

export function generateStaticParams() {
  return getChapterParams('en')
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }) {
  return getChapterMetadata('en', (await params).slug)
}

export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  return <ChapterPage locale="en" slugSegments={(await params).slug} />
}
