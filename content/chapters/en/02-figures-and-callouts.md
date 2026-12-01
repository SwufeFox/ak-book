---
title: Callouts, Math and Figures
description: Callout blocks, KaTeX math, highlighted code, and diagrams in static book builds.
updated: '2026-12-01'
---

`ak-book` preserves all technical writing features from `ak-blog` and adds GitHub-style book callouts.

> [!WARNING]
> Chapters marked with `draft: true` stay visible in `next dev` and are excluded from production static builds.

## Math

Inline math $H(X) = -\sum_i p_i \log_2 p_i$ and display math are pre-rendered with KaTeX:

$$
\mathrm{Build}(\text{chapters}, \text{SUMMARY}, \text{book.json}) \longrightarrow \text{Static HTML}
$$

## Figures

![Pipeline diagram](../../images/pipeline.svg)
