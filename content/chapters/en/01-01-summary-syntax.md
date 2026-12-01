---
title: SUMMARY.md Syntax
description: Define parts, nested sub-chapters, and custom numbering with Markdown lists.
updated: '2026-12-01'
---

`SUMMARY.md` declares your book outline using standard Markdown headings and lists:

```markdown
# Summary

[Preface](chapters/en/00-preface.md)

## Part I: Foundations

- [Directory and Chapter Structure](chapters/en/01-structure.md)
  - [SUMMARY.md Syntax](chapters/en/01-01-summary-syntax.md)
```

> [!IMPORTANT]
> Every relative path in `SUMMARY.md` is verified during build so missing or duplicate entries fail fast.
