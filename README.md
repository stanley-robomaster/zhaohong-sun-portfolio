# Zhaohong Sun 网站

本站使用 Astro 构建，通过 GitHub Actions 部署到 GitHub Pages，使用域名 `sunzhaohong.com`。

## 本地预览

先安装与 `.nvmrc` 一致的 Node.js 22，再在项目目录运行：

```sh
npm install
npm run dev
```

开发地址会显示在终端。上线前先构建并预览正式版本：

```sh
npm run build && npm run preview
```

打开终端显示的预览地址，检查首页、文章、照片和 404 页面。构建完成后，在另一个终端运行 `npm test`；测试会读取 `dist/`。结束预览时按 `Ctrl+C`。

## 发新文章

在 `src/content/thoughts/` 新建 `.md` 文件。文件名会成为文章地址的一部分，例如 `my-note.md` 对应 `/thoughts/my-note/`。文件名不要与已有文章重复。

中文文章模板：

```md
---
title: 一篇中文文章
date: 2026-12-08
description: 用一句话介绍文章。
lang: zh
tags: [随笔]
draft: true
cover: ./cover.jpg
---

从这里开始写正文。
```

英文文章模板：

```md
---
title: An English Post
date: 2026-12-08
description: A short summary of the post.
lang: en
tags: [notes]
draft: true
---

Write the article here.
```

`description`、`tags` 和 `cover` 可以省略。`date` 使用 `YYYY-MM-DD`。写作时保留 `draft: true`：文章会在 `npm run dev` 中出现，但正式构建不会生成文章页面，也不会加入首页、RSS 或 sitemap。准备发布时改成 `draft: false`。

插入图片时，把图片放在文章文件旁边，并使用相对路径。例如，把 `cover.jpg` 放进 `src/content/thoughts/` 后，在正文写 `![图片说明](./cover.jpg)`。如需文章分享图片，在 frontmatter 中写 `cover: ./cover.jpg`。图片说明应描述图片内容。

## 加一组新照片

新建 `src/photos/<系列名>/`，把照片放进去，再新建 `series.json`。例如 `src/photos/2026-campus/series.json`：

```json
{
  "title": "校园 · 2026",
  "title_en": "Campus, 2026",
  "date": "2026-09",
  "location": "Urbana, Illinois",
  "description": "校园里的照片。",
  "cover": "first-photo.jpg",
  "photos": [
    {
      "file": "first-photo.jpg",
      "caption": "第一张照片的图注",
      "hero": true
    },
    {
      "file": "second-photo.jpg",
      "caption": "第二张照片的图注"
    }
  ]
}
```

`photos` 数组的顺序就是展示顺序。把每张照片都列进去，文件名要与实际文件一致。每张可写 `caption`；在想用作主图的照片上写一次 `"hero": true`。`cover` 是系列封面字段；未设置 `hero` 时，封面也会作为主图。`date` 可用 `YYYY-MM` 或 `YYYY-MM-DD`；日期越新，系列越靠前。建议原图长边为 2000–3000px。构建时会生成适合网页的图片版本。

## 修改常用内容

- `projects` 导航开关：改 `src/config.ts` 中的 `showProjects`，设为 `true` 或 `false`。
- 强调色：改 `src/styles/global.css` 中的 `--accent`。浅色主题、深色主题和跟随系统的深色主题各有一处。
- 首页主图：首页使用日期最新系列的主图。在该系列的 `src/photos/<系列名>/series.json` 中，把要显示的照片标为 `"hero": true`。
- 首页底部：照片区块后直接显示 `Contact`。联系文字在 `src/layouts/BaseLayout.astro` 中修改。

## 发布

完成首次 GitHub Pages 迁移后，在 `master` 分支提交并推送更改：

```sh
git add .
git commit -m "更新网站内容"
git push origin master
```

推送到 `master` 后，GitHub Actions 会自动构建并部署。通常约需 1–3 分钟。到仓库的 **Actions** 页面查看进度和错误信息。
