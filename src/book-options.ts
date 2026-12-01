export interface BookOptions {
  title?: string
  subtitle?: Partial<Record<'zh' | 'en', string>> | string
  suffix?: string
  edition?: string
  description?: Partial<Record<'zh' | 'en', string>>
  url?: string
  favicon?: string
  coverImage?: string
  socialImage?: string
  author?: string
  authors?: string[]
  email?: string
  about?: string
  repo?: string
  sameAs?: string[]
  numbering?: boolean
  license?: { name?: string; url?: string }
}

const textFields: Record<string, true> = {
  title: true,
  suffix: true,
  edition: true,
  url: true,
  favicon: true,
  coverImage: true,
  socialImage: true,
  author: true,
  email: true,
  about: true,
  repo: true,
}

function object(value: unknown, source: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${source}: expected a JSON object`)
  }
  return value as Record<string, unknown>
}

function text(value: unknown, source: string): void {
  if (typeof value !== 'string') throw new Error(`${source}: expected a string`)
}

function textRecord(value: unknown, keys: readonly string[], source: string): void {
  for (const [key, entry] of Object.entries(object(value, source))) {
    if (!keys.includes(key)) throw new Error(`${source}: unknown field "${key}"`)
    text(entry, `${source}.${key}`)
  }
}

function stringList(value: unknown, source: string): void {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`${source}: expected an array of strings`)
  }
}

/** Validate the content repository's optional book.json without importing Node APIs. */
export function validateBookOptions(value: unknown, source: string): BookOptions {
  const options = object(value, source)
  for (const [key, entry] of Object.entries(options)) {
    if (textFields[key] === true) {
      text(entry, `${source}.${key}`)
      continue
    }
    switch (key) {
      case 'subtitle':
        if (typeof entry !== 'string') {
          textRecord(entry, ['zh', 'en'], `${source}.subtitle`)
        }
        break
      case 'description':
        textRecord(entry, ['zh', 'en'], `${source}.description`)
        break
      case 'license':
        textRecord(entry, ['name', 'url'], `${source}.license`)
        break
      case 'authors':
        stringList(entry, `${source}.authors`)
        break
      case 'sameAs':
        stringList(entry, `${source}.sameAs`)
        break
      case 'numbering':
        if (typeof entry !== 'boolean') {
          throw new Error(`${source}.numbering: expected a boolean`)
        }
        break
      default:
        throw new Error(`${source}: unknown field "${key}"`)
    }
  }

  const result = { ...options } as BookOptions
  if (result.url !== undefined) {
    let url: URL
    try {
      url = new URL(result.url)
    } catch {
      throw new Error(`${source}.url: expected an absolute HTTP(S) origin`)
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
      throw new Error(`${source}.url: expected an HTTP(S) origin without a path, query, fragment or credentials`)
    }
    result.url = url.origin
  }
  for (const field of ['favicon', 'coverImage', 'socialImage'] as const) {
    const imageVal = result[field]
    if (imageVal === undefined) continue
    try {
      const image = new URL(imageVal, 'https://example.com')
      if (!/^(?:\/(?![\\/])|https?:\/\/)/i.test(imageVal)
        || !['http:', 'https:'].includes(image.protocol) || image.username || image.password
        || imageVal.includes('\\')) {
        throw new Error('Invalid image URL')
      }
    } catch {
      throw new Error(`${source}.${field}: expected a root-relative path or absolute HTTP(S) URL`)
    }
  }
  return result
}
