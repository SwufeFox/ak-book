import ChapterPage, { getChapterMetadata, getChapterParams } from '@/views/chapter'

export const dynamicParams = false

export function generateStaticParams() {
  return getChapterParams('zh')
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }) {
  return getChapterMetadata('zh', (await params).slug)
}

export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  return <ChapterPage locale="zh" slugSegments={(await params).slug} />
}
