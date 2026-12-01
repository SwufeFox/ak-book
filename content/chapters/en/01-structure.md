---
title: Directory and Chapter Structure
subtitle: Maintain an entire book in a plain Markdown repository
description: Content repository layout, bilingual pairing, and automatic chapter numbering.
updated: '2026-12-01'
---

A standalone book content repository only requires a `chapters/` folder, with optional `SUMMARY.md`, `images/`, and `book.json`.

## Ordering Modes

1. **Explicit `SUMMARY.md` (Recommended)**: mdBook-compatible hierarchy with part headings and nested sub-chapters. See [SUMMARY.md Syntax](./01-01-summary-syntax.md).
2. **Zero-Config Scan**: Without `SUMMARY.md`, chapters are discovered recursively under `chapters/` and sorted by front matter `partOrder` / `order` or filename numeric prefixes (`01-`, `02-`).

> [!TIP]
> Only `title` is required in chapter front matter; `description`, `subtitle`, `updated`, `number`, and `draft` are optional.
