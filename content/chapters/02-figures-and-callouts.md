---
title: 提示块、公式与图表
description: 展示书籍提示块、LaTeX 数学公式、代码块与架构示意图在静态导出中的表现。
updated: '2026-12-01'
---

`ak-book` 完整保留了 `ak-blog` 的技术写作能力，并补充了电子书常用的提示块语法。

## 书籍提示块

支持 GitHub 风格的五种提示块：`[!NOTE]`、`[!TIP]`、`[!IMPORTANT]`、`[!WARNING]` 与 `[!CAUTION]`。

> [!WARNING]
> 生产构建时会自动忽略 `draft: true` 的草稿章节，避免未完成的内容进入静态产物。

## 数学公式

行内公式如 $H(X) = -\sum_i p_i \log_2 p_i$，块级公式在构建期由 KaTeX 预渲染：

$$
\mathrm{Build}(\text{chapters}, \text{SUMMARY}, \text{book.json}) \longrightarrow \text{Static HTML}
$$

## 静态图片与数据流

![构建管线示意图](../images/pipeline.svg)

## 代码示例

```ts title="build-book.mjs"
import { buildBook } from '@swufefox/ak-book/build'

await buildBook({
  contentDir: './my-book',
  outDir: './out',
})
```
