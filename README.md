# @swufefox/ak-book

基于 [`@swufefox/ak-blog`](https://github.com/SwufeFox/ak-blog) 改造的双语静态电子书与长文手册构建工具。沿用内容仓库解耦架构、Next.js 纯静态导出与 `@swufefox/ak-ui-react` 视觉语言，针对**书籍阅读体验**重构了目录模型、三栏阅读器、章节翻页与全书搜索。

**Node.js 20.9+ 只用于构建。部署产物是纯 HTML、CSS、JS 与静态图片，无需 Node 服务端。**

## 相比 ak-blog 的书籍向改造

- **分卷与嵌套章节模型**：支持 mdBook 风格的 `SUMMARY.md`（及 `SUMMARY.en.md`）定义卷/部、章节与二级子章节；省略 `SUMMARY.md` 时自动按 front matter `partOrder`/`order` 或文件名前缀排序。
- **自动编号与自定义编号**：自动生成 `01`、`02`、`1.1` 章节号，前言/序章支持无编号，附录可通过 `number: A` 自定义。
- **封面与总目录首页**：展示书名、副标题、版本号、作者、全书字数/阅读时长统计、「开始阅读」以及基于 `localStorage` 的「继续阅读」按钮。
- **三栏电子书阅读器**：
  - 左侧：吸顶可筛选章节导航栏（移动端自动收起为抽屉）与已读圆点标记。
  - 中间：阅读进度条、字号调节（`A-` / `A` / `A+`）、专注模式、`←` / `→` 键盘翻页、上下章衔接卡片。
  - 右侧：本页小节目录滚动高亮。
- **书籍写作增强**：支持 GitHub 风格提示块（`> [!NOTE]` / `[!TIP]` / `[!IMPORTANT]` / `[!WARNING]` / `[!CAUTION]`），以及相对 `.md` 章节链接自动改写为静态路由；完整保留 KaTeX、Shiki 代码高亮、`sketch`、`mermaid`、`echarts`、`data`、`stats`。
- **全书正文检索**：`/search` 支持按章节标题、卷名、小节标题与正文片段检索并高亮上下文摘要。

## 用内容仓库构建电子书

内容仓库不需要 Next.js 源码或 `package.json`：

```text
my-book/
  SUMMARY.md           # 可选，中文目录
  SUMMARY.en.md        # 可选，英文目录
  book.json            # 可选，书目配置
  chapters/
    00-preface.md
    01-architecture.md
    01-01-summary.md
    en/
      00-preface.md
      01-architecture.md
  images/
    diagram.svg
    favicon.svg
```

构建静态电子书：

```sh
npx @swufefox/ak-book build --content ./my-book --out ./out
```

或在 Node 构建脚本中调用：

```js
import { buildBook } from '@swufefox/ak-book/build'

await buildBook({
  contentDir: './my-book',
  outDir: './out',
})
```

自定义整套源码模板：

```sh
npx @swufefox/ak-book init my-book-site
cd my-book-site
npm install
npm run dev
```

## `book.json` 配置示例

```json
{
  "title": "系统设计手册",
  "subtitle": {
    "zh": "从原型到稳定运行",
    "en": "From prototype to reliable operation"
  },
  "suffix": "/ handbook",
  "edition": "v1.0",
  "authors": ["你的名字"],
  "description": {
    "zh": "一本关于系统边界与工程实践的双语电子书。",
    "en": "A bilingual digital book on system boundaries and engineering practice."
  },
  "url": "https://book.example.com",
  "numbering": true
}
```

## 开发与验证本仓库

```sh
npm install
npm run lint
npx tsc --noEmit
npm run build
npm pack
npm run smoke:package
```

设计语言来自 [YunYouJun/ak-ui](https://github.com/YunYouJun/ak-ui) 与 [MooncellWiki/prts-design](https://github.com/MooncellWiki/prts-design)，React 实现来自 [SwufeFox/ak-ui-react](https://github.com/SwufeFox/ak-ui-react)，架构源自 [SwufeFox/ak-blog](https://github.com/SwufeFox/ak-blog)。代码采用 [MIT License](LICENSE)。
