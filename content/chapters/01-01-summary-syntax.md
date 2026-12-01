---
title: SUMMARY.md 语法说明
description: 如何使用卷标题、无序列表与缩进定义嵌套章节和自动编号。
updated: '2026-12-01'
---

`SUMMARY.md` 采用直观的 Markdown 语法来声明全书骨架：

```markdown
# 目录

[序言](chapters/00-preface.md)

## 第一卷：基础

- [目录与章节结构](chapters/01-structure.md)
  - [SUMMARY.md 语法说明](chapters/01-01-summary-syntax.md)
```

## 编号规则

- 出现在第一个卷标题之前的裸链接（如 `[序言](...)`）默认视为无编号的前置章节。
- 顶级列表项按顺序自动编号为 `01`、`02`、`03`。
- 缩进两个空格以上的子列表项自动继承父章号，编号为 `1.1`、`1.2`。
- 如果某一章需要自定义编号（例如附录 `A`），可在该章 front matter 中写 `number: A`；如需取消编号，写 `numbered: false`。

> [!IMPORTANT]
> 构建器会严格校验 `SUMMARY.md` 中的每一条相对路径，防止漏文件或重复引用。
