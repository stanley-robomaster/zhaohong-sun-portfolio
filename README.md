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

## 网页后台（推荐）

打开 <https://sunzhaohong.com/admin/>，用 GitHub 账号登录，就能在网页里写文章、换照片，不用自己建文件或改 json。点「保存」后，后台会直接提交到 `master`，GitHub Actions 约 1–3 分钟后更新网站。

- **写文章**：进「文章」→「新建」。「网址」只用小写英文、数字和连字符，例如 `my-first-post`，对应 `/thoughts/my-first-post/`。勾选「草稿」时文章不会出现在网站上。正文里可以直接插图，图片会和文章存在同一个文件夹 `src/content/thoughts/<网址>/`。
- **换照片**：进「照片」→ 选一个主题。拖进照片上传，拖动调整顺序，从列表删掉的照片不会再显示。每个主题勾一张「封面」；整个网站勾一张「首页大图」。「排序」数字小的主题排在前面。
- **上传的照片**会在浏览器里转成 WebP（长边最多 3000px），并去掉 EXIF 信息，包括 GPS 位置和拍摄时间。
- 后台配置在 `public/admin/config.yml`。登录要经过 Cloudflare Workers 上的 `sveltia-cms-auth`，地址写在配置的 `backend.base_url`。

下面是手动改文件的方法，后台出问题时也可以这样改。

## 发新文章

在 `src/content/thoughts/` 新建 `.md` 文件。文件名会成为文章地址的一部分，例如 `my-note.md` 对应 `/thoughts/my-note/`。文件名不要与已有文章重复。后台新建的文章存成 `src/content/thoughts/<网址>/index.md`，地址由 frontmatter 里的 `slug` 决定。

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

新建 `src/photos/<主题名>/`，把照片放进去，再新建 `series.json`。例如 `src/photos/campus/series.json`：

```json
{
  "title": "校园",
  "title_en": "Campus",
  "description": "校园里的照片。",
  "order": 5,
  "photos": [
    { "file": "first-photo.jpg", "caption": "第一张照片的图注", "cover": true },
    { "file": "second-photo.jpg", "hero": true }
  ]
}
```

`photos` 数组的顺序就是展示顺序，只有列出的照片会显示；文件名要与实际文件一致。每张可写 `caption`（点开大图时显示）。`"cover": true` 标出主题封面，不写时用第一张。`"hero": true` 标出首页大图，全站只标一张。`order` 可选，数字小的主题排在前面。为保护隐私，不写拍摄地点和日期。建议原图长边为 2000–3000px，构建时会生成适合网页的图片版本。

## 修改常用内容

- `projects` 导航开关：改 `src/config.ts` 中的 `showProjects`，设为 `true` 或 `false`。
- 强调色：改 `src/styles/global.css` 中的 `--accent`。浅色主题、深色主题和跟随系统的深色主题各有一处。
- 首页主图：在后台「照片」里给一张照片勾「设为首页大图」，或在对应 `series.json` 里把它标为 `"hero": true`。
- 首页底部：照片区块后直接显示 `Contact`。联系文字在 `src/layouts/BaseLayout.astro` 中修改。

## 发布

完成首次 GitHub Pages 迁移后，在 `master` 分支提交并推送更改：

```sh
git add .
git commit -m "更新网站内容"
git push origin master
```

推送到 `master` 后，GitHub Actions 会自动构建并部署。通常约需 1–3 分钟。到仓库的 **Actions** 页面查看进度和错误信息。
