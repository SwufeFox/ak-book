---
title: 目录与章节结构
subtitle: 用最朴素的 Markdown 文件夹维护一整本书
description: 介绍内容仓库目录规范、双语章节映射与自动编号机制。
updated: '2026-12-01'
---

一个独立的内容仓库只需要 `chapters/` 目录，可选放上 `SUMMARY.md`、`images/` 和 `book.json`：

```text
my-book/
  SUMMARY.md
  SUMMARY.en.md
  book.json
  chapters/
    00-preface.md
    01-structure.md
    01-01-summary-syntax.md
    en/
      00-preface.md
      01-structure.md
  images/
    pipeline.svg
```

## 两种排序方式

1. **显式目录（推荐）**：在根目录放置 `SUMMARY.md`，兼容 mdBook 习惯，支持分卷标题与两级嵌套子章节。详见 [SUMMARY.md 语法说明](./01-01-summary-syntax.md)。
2. **零配置扫描**：省略 `SUMMARY.md` 时，构建器会递归扫描 `chapters/**/*.md`，按 front matter 中的 `partOrder`、`order` 或文件名前缀（如 `01-`、`02-`）自动排序并编号。

> [!TIP]
> 章节 front matter 里只有 `title` 是必填项，`description`、`subtitle`、`updated`、`number` 和 `draft` 均为可选字段。

## 双语对照

中文章节放在 `chapters/`，对应英文章节以相同相对路径放在 `chapters/en/`。阅读时点击顶部语言切换，若目标语言存在同路径章节会直接跳转，否则优雅回退到目标语言封面目录。
