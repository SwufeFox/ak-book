---
title: 'Preface: Why ak-book'
description: Blogs archive reverse-chronologically; books need parts, chapter numbers, sidebar navigation, and linear pagination.
updated: '2026-12-01'
---

`ak-book` builds on `@swufefox/ak-blog`, keeping pure static export, content-repository decoupling, the `ak-ui` design language, and the full Markdown pipeline while reshaping the information architecture for **books and technical handbooks**.

> [!NOTE]
> Chapters follow a linear reading order defined by `SUMMARY.md` or numeric prefixes rather than blog publication dates.

## What Changed for Books

- **Cover & Full Syllabus**: The landing page presents book metadata, edition, authors, total word count, and Start / Continue Reading actions backed by local browser storage.
- **Three-Column Reader**: Sticky collapsible chapter sidebar on the left, comfortable prose with reader controls (font scaling, focus mode, `←` / `→` keyboard pagination) in the center, and scroll-spy on-page TOC on the right.
- **Relative Chapter Links**: Links like `[Directory and Chapter Structure](./01-structure.md)` are rewritten at build time to `/en/chapters/01-structure`.

Continue to [Directory and Chapter Structure](./01-structure.md).
