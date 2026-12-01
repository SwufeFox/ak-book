import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fromHtml } from 'hast-util-from-html'
import { visit } from 'unist-util-visit'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
const tarball = join(root, `${manifest.name.replace(/^@/, '').replace('/', '-')}-${manifest.version}.tgz`)
const npmCli = process.env.npm_execpath
if (!npmCli) throw new Error('Run this check with npm run smoke:package after npm pack.')
await access(tarball)

const work = await mkdtemp(join(tmpdir(), 'ak-book-smoke-'))
const consumer = join(work, 'Package consumer')
const content = join(work, 'Book repository')
const output = join(work, 'Static book')
const env = { ...process.env }
delete env.NEXT_PUBLIC_SITE_URL

async function run(args, { cwd = consumer, expectFailure = false, childEnv = env } = {}) {
  const result = await new Promise((resolveRun, reject) => {
    const child = spawn(process.execPath, args, { cwd, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] })
    let log = ''
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk) => {
        log += chunk
        if (!expectFailure) process.stdout.write(chunk)
      })
    }
    child.once('error', reject)
    child.once('close', (code) => resolveRun({ code, log }))
  })
  if (expectFailure) assert.notEqual(result.code, 0, 'An invalid build unexpectedly succeeded')
  else assert.equal(result.code, 0, result.log)
  return result.log
}

async function exists(path) {
  try {
    await access(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

async function page(route, directory = output) {
  const stem = join(directory, route)
  for (const path of [join(stem, 'index.html'), `${stem}.html`]) {
    if (await exists(path)) return readFile(path, 'utf8')
  }
  throw new Error(`No exported HTML for /${route}`)
}

function elements(html) {
  const nodes = []
  visit(fromHtml(html), 'element', (node) => {
    nodes.push(node)
  })
  return nodes
}

function meta(html, name) {
  return elements(html).find((node) => node.tagName === 'meta'
    && (node.properties.property === name || node.properties.name === name))?.properties.content
}

const zhSummary = `# 目录

[前言](chapters/00-preface.md)

## 第一卷：基础

- [架构概览](chapters/01-architecture.md)
  - [目录解析](chapters/01-01-summary.md)
`

const enSummary = `# Summary

[Preface](chapters/en/00-preface.md)

## Part I: Foundations

- [Architecture Overview](chapters/en/01-architecture.md)
`

const zhPreface = `---
title: 前言
description: 独立内容仓库电子书验证。
---

这不是模板自带的示例章节。继续阅读 [架构概览](./01-architecture.md)。

> [!TIP]
> 支持 GitHub 风格的提示块与相对 Markdown 章节链接。
`

const zhArch = `---
title: 架构概览
description: 第一章正文验证。
---

## 静态图片

![独立仓库图片](../images/external.svg)

## 安全示意图

~~~sketch
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60" aria-label="安全示意图" onload=alert(1)>
  <script>alert(2)</script>
  <rect class="ak-node" x="5" y="5" width="35" height="25"/>
  <text class="ak-text" x="5" y="50">安全示意图</text>
</svg>
~~~
`

const zhSub = `---
title: 目录解析
description: 嵌套子章节验证。
---

这是第 1.1 节。
`

const enPreface = `---
title: Preface
description: Independent book repository verification.
---

Read [Architecture Overview](./01-architecture.md).
`

const enArch = `---
title: Architecture Overview
description: First English chapter.
---

![External repository image](../../images/external.svg)
`

try {
  await mkdir(consumer)
  await mkdir(join(content, 'chapters', 'en'), { recursive: true })
  await mkdir(join(content, 'images'))
  await writeFile(join(consumer, 'package.json'), JSON.stringify({ name: 'ak-book-smoke-consumer', private: true, type: 'module' }))
  await writeFile(join(content, 'SUMMARY.md'), zhSummary)
  await writeFile(join(content, 'SUMMARY.en.md'), enSummary)
  await writeFile(join(content, 'chapters', '00-preface.md'), zhPreface)
  await writeFile(join(content, 'chapters', '01-architecture.md'), zhArch)
  await writeFile(join(content, 'chapters', '01-01-summary.md'), zhSub)
  await writeFile(join(content, 'chapters', 'en', '00-preface.md'), enPreface)
  await writeFile(join(content, 'chapters', 'en', '01-architecture.md'), enArch)
  await writeFile(join(content, 'chapters', 'draft.md'), `---\ntitle: Private draft\ndraft: true\n---\nNot published.\n`)
  await writeFile(join(content, 'images', 'external.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32" viewBox="0 0 64 32"><rect width="64" height="32" fill="#333"/></svg>')
  const socialImage = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  await writeFile(join(content, 'images', 'social.png'), socialImage)
  await writeFile(join(content, 'book.json'), JSON.stringify({
    title: '系统手册 External Book',
    subtitle: { zh: '从零构建', en: 'Built from scratch' },
    edition: 'v2.0',
    authors: ['Author A', 'Author B'],
    url: 'https://book.example.test/',
    favicon: '/content/images/external.svg',
    socialImage: '/content/images/social.png',
    description: { zh: '来自独立仓库的书籍配置。', en: 'Book config from external repository.' },
    sameAs: [],
  }))

  await run([npmCli, 'install', tarball, '--omit=dev', '--prefer-offline', '--no-audit', '--no-fund', '--registry=https://registry.npmjs.org'])
  const cli = join(consumer, 'node_modules', '@swufefox', 'ak-book', 'bin', 'ak-book.mjs')
  const buildArgs = [cli, 'build', '--content', content, '--out', output]
  await run(buildArgs, { childEnv: { ...env, NODE_ENV: 'development' } })

  const home = await readFile(join(output, 'index.html'), 'utf8')
  const englishHome = await page('en')
  const preface = await page('chapters/00-preface')
  const arch = await page('chapters/01-architecture')
  const sub = await page('chapters/01-01-summary')
  const enArchPage = await page('en/chapters/01-architecture')

  assert.match(home, /系统手册 External Book/)
  assert.match(home, /第一卷：基础/)
  assert.match(englishHome, /Architecture Overview/)
  // Verify relative .md chapter link was rewritten to static route
  assert.match(preface, /href="\/chapters\/01-architecture"/)
  // Verify GitHub callout rendered
  assert.match(preface, /ak-callout--tip/)
  // Verify auto-numbering for nested sub-chapter
  assert.match(sub, /CH\.1\.1/)
  // Verify image & sketch sanitization
  assert.match(arch, /\/content\/images\/external\.svg/)
  assert.doesNotMatch(arch, /<script>alert\(2\)<\/script>/)
  assert.match(enArchPage, /https:\/\/book\.example\.test\/en\/chapters\/01-architecture/)
  assert.equal(meta(home, 'og:image'), 'https://book.example.test/content/images/social.png')
  await page('search')
  await page('en/search')
  assert.match(await readFile(join(output, 'sitemap.xml'), 'utf8'), /https:\/\/book\.example\.test\/chapters\/01-architecture/)
  assert.equal(await exists(join(output, 'chapters', 'draft.html')), false)
  assert.equal(await exists(join(output, 'chapters', 'draft', 'index.html')), false)

  // Minimal Chinese-only book without SUMMARY.md
  const unrelated = join(work, 'Existing directory')
  await mkdir(unrelated)
  await writeFile(join(unrelated, 'keep.txt'), 'Keep this file')
  const minimal = join(work, 'Minimal book')
  const minimalOutput = join(minimal, 'out')
  await mkdir(join(minimal, 'chapters'), { recursive: true })
  await writeFile(join(minimal, 'chapters', '01-lone.md'), '---\ntitle: 独立章节\n---\n无 SUMMARY.md 也可自动按文件名排序。\n')
  const apiCheck = join(consumer, 'api-check.mjs')
  await writeFile(apiCheck, `import assert from 'node:assert/strict'\nimport { buildBook } from '@swufefox/ak-book/build'\nconst [contentDir, unrelated, minimal, minimalOutput] = process.argv.slice(2)\nawait assert.rejects(() => buildBook({ contentDir, outDir: contentDir }))\nawait assert.rejects(() => buildBook({ contentDir, outDir: unrelated }))\nawait buildBook({ contentDir: minimal, outDir: minimalOutput })\n`)
  await run([apiCheck, content, unrelated, minimal, minimalOutput])
  assert.equal(await readFile(join(unrelated, 'keep.txt'), 'utf8'), 'Keep this file')
  assert.match(await page('chapters/01-lone', minimalOutput), /独立章节/)
  assert.equal(meta(await readFile(join(minimalOutput, 'index.html'), 'utf8'), 'og:image'), 'https://example.com/og.png')

  // Verify failed rebuild preserves previous output
  const previousHash = createHash('sha256').update(home).digest('hex')
  await writeFile(join(content, 'SUMMARY.md'), `${zhSummary}\n- [Broken](chapters/missing-file.md)\n`)
  const failure = await run(buildArgs, { expectFailure: true })
  assert.match(failure, /missing-file\.md/)
  assert.equal(createHash('sha256').update(await readFile(join(output, 'index.html'))).digest('hex'), previousHash)
  console.log('Packed ak-book CLI and API verified: SUMMARY.md hierarchy, auto-numbering, relative chapter links, callouts, bilingual & minimal builds, safe output protection.')
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
