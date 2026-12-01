import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const template = join(dist, 'template')
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))

const runtimeDependencies = [
  '@swufefox/ak-ui-react',
  'echarts',
  'gray-matter',
  'hast-util-from-html',
  'hast-util-sanitize',
  'hast-util-to-html',
  'image-size',
  'katex',
  'mermaid',
  'next',
  'react',
  'react-dom',
  'rehype-autolink-headings',
  'rehype-pretty-code',
  'rehype-raw',
  'rehype-slug',
  'rehype-stringify',
  'remark-gfm',
  'remark-math',
  'remark-parse',
  'remark-rehype',
  'unified',
  'unist-util-visit',
  'vfile',
]
const developmentDependencies = [
  '@types/hast',
  '@types/mdast',
  '@types/node',
  '@types/react',
  '@types/react-dom',
  'eslint',
  'eslint-config-next',
  'typescript',
]

function selectDependencies(names) {
  return Object.fromEntries(names.map((name) => {
    const version = manifest.dependencies?.[name] ?? manifest.devDependencies?.[name]
    if (!version) throw new Error(`Missing template dependency: ${name}`)
    return [name, version]
  }))
}

const excludedDirectories = { node_modules: true, dist: true, build: true, out: true, coverage: true, cache: true }
function excluded(name) {
  return name.startsWith('.') || excludedDirectories[name] === true
    || /^(?:secrets?|credentials?)(?:[._-]|$)/i.test(name)
    || /\.(?:pem|key|p12|pfx|jks|keystore|tsbuildinfo|log|tgz)$/i.test(name)
}

async function copyTree(source, destination) {
  await mkdir(destination, { recursive: true })
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (excluded(entry.name) || entry.isSymbolicLink()) continue
    const from = join(source, entry.name)
    const to = join(destination, entry.name)
    if (entry.isDirectory()) await copyTree(from, to)
    else if (entry.isFile()) await copyFile(from, to)
  }
}

await rm(dist, { recursive: true, force: true })
const compiler = spawnSync(process.execPath, [
  join(root, 'node_modules/typescript/bin/tsc'),
  '--project', join(root, 'tsconfig.package.json'),
], { cwd: root, stdio: 'inherit' })
if (compiler.error) throw compiler.error
if (compiler.status !== 0) process.exit(compiler.status ?? 1)

await copyFile(join(root, 'src/styles/components.css'), join(dist, 'style.css'))
await mkdir(template, { recursive: true })
for (const directory of ['src', 'content', 'public']) {
  await copyTree(join(root, directory), join(template, directory))
}
await mkdir(join(template, 'scripts'), { recursive: true })
await copyFile(join(root, 'scripts/preview.mjs'), join(template, 'scripts/preview.mjs'))
await mkdir(join(template, 'docs'), { recursive: true })
for (const entry of await readdir(join(root, 'docs'), { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.md')) {
    await copyFile(join(root, 'docs', entry.name), join(template, 'docs', entry.name))
  }
}
for (const file of ['next.config.ts', 'tsconfig.json', 'eslint.config.mjs', 'LICENSE']) {
  await copyFile(join(root, file), join(template, basename(file)))
}
await writeFile(join(template, 'README.md'), `# My ak-book

由 @swufefox/ak-book 创建的独立双语静态电子书。Node.js 20.9 以上仅用于开发、构建与本地预览。

## 开始

\`\`\`sh
npm install
npm run dev
\`\`\`

在 \`src/book.override.json\` 配置书目信息，在 \`content/chapters/\` 编写中文章节，在 \`content/chapters/en/\` 编写英文翻译，可选通过 \`content/SUMMARY.md\` 控制分卷与嵌套顺序。

## 检查与部署

\`\`\`sh
npm run lint
npx tsc --noEmit
npm run build
npm start
\`\`\`

生产构建前设置 \`NEXT_PUBLIC_SITE_URL\`。部署 \`out/\` 中的静态文件；生产环境不需要 Node 服务器。
`)
await copyFile(join(root, '.gitignore'), join(template, 'gitignore'))
await writeFile(join(template, 'package.json'), `${JSON.stringify({
  name: manifest.name,
  version: manifest.version,
  private: true,
  type: 'module',
  description: manifest.description,
  license: manifest.license,
  engines: manifest.engines,
  scripts: Object.fromEntries(['dev', 'build', 'start', 'lint'].map((name) => [name, manifest.scripts[name]])),
  dependencies: selectDependencies(runtimeDependencies),
  devDependencies: selectDependencies(developmentDependencies),
}, null, 2)}\n`)
console.log('Built dist/ui, dist/build, dist/style.css and the current-source book snapshot in dist/template.')
