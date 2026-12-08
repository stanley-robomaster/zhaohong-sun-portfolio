import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, cpSync, mkdtempSync, writeFileSync, rmSync, constants } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { dev } from 'astro';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');

async function page(base, path) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200, `${path} returned ${response.status}`);
  return response.text();
}

test('development shows drafts, languages, dates, images, and adjacent articles', async () => {
  const server = await dev({ root, server: { host: '127.0.0.1', port: 0 } });
  const base = `http://127.0.0.1:${server.address.port}`;
  try {
    const list = await page(base, '/thoughts/');
    assert.ok(list.indexOf('你好，世界') < list.indexOf('Hello, world'));
    assert.match(list, /<time datetime="2026-12-07">2026-12-07<\/time>/);
    assert.match(list, /<time datetime="2026-12-06">2026-12-06<\/time>/);
    assert.match(list, /Hello, world[\s\S]*?\bEN\b/);
    assert.doesNotMatch(list, /Learning in public|Small questions|Mathematics and making/);

    const home = await page(base, '/');
    assert.match(home, /Latest thoughts/);
    assert.match(home, /href="\/thoughts\/hello-zh\/"/);
    assert.match(home, /href="\/thoughts\/hello-en\/"/);

    const zh = await page(base, '/thoughts/hello-zh/');
    const en = await page(base, '/thoughts/hello-en/');
    assert.match(zh, /<html lang="zh-CN">/);
    assert.match(zh, /<article[^>]*lang="zh-CN"/);
    assert.match(en, /<html lang="en">/);
    assert.match(en, /<article[^>]*lang="en"/);
    assert.match(zh, /返回全部文章/);
    assert.match(zh, /href="\/thoughts\/hello-en\/"/);
    assert.match(en, /href="\/thoughts\/hello-zh\/"/);
    assert.match(zh, /<h2[^>]*>示例小节<\/h2>/);
    assert.match(en, /<blockquote/);
    const image = zh.match(/<img\b[^>]*>/)?.[0];
    assert.ok(image, 'Chinese example image is missing');
    assert.match(image, /width="\d+"/);
    assert.match(image, /height="\d+"/);
    const imageSrc = image.match(/src="([^"]+)"/)?.[1].replaceAll('&amp;', '&');
    assert.ok(imageSrc, 'Optimized image URL is missing');
    const optimized = await fetch(new URL(imageSrc, base));
    assert.equal(optimized.status, 200);
    assert.match(optimized.headers.get('content-type') ?? '', /image\/webp/);

    const rss = await page(base, '/rss.xml');
    assert.match(rss, /你好，世界/);
    assert.match(rss, /Hello, world/);
    assert.match(rss, /\/thoughts\/hello-zh\//);
  } finally {
    await server.stop();
  }
});

test('production excludes drafts from pages, home, RSS, and sitemap', () => {
  const list = read('dist/thoughts/index.html');
  const home = read('dist/index.html');
  const rss = read('dist/rss.xml');
  const sitemap = read('dist/sitemap-0.xml');
  assert.ok(existsSync(resolve(root, 'dist/sitemap-index.xml')));
  assert.ok(!existsSync(resolve(root, 'dist/thoughts/hello-zh/index.html')));
  assert.ok(!existsSync(resolve(root, 'dist/thoughts/hello-en/index.html')));
  assert.ok(!readdirSync(resolve(root, 'dist/_astro')).some((name) => name.includes('sample-image')));
  for (const content of [list, home, rss, sitemap]) {
    assert.doesNotMatch(content, /你好，世界|Hello, world|hello-zh|hello-en/);
  }
  assert.match(home, /Latest thoughts/);
  assert.match(home, /rel="alternate"[^>]*type="application\/rss\+xml"/);
});

test('a published article reaches pages and feeds, and keeps its image', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'zhaohong-published-test-'));
  try {
    for (const name of ['src', 'public', 'scripts', 'astro.config.mjs', 'tsconfig.json', 'package.json']) {
      cpSync(resolve(root, name), join(temporary, name), { recursive: true });
    }
    cpSync(resolve(root, 'node_modules'), join(temporary, 'node_modules'), {
      recursive: true,
      mode: constants.COPYFILE_FICLONE,
      filter: (source) => !source.includes('/node_modules/.astro/'),
    });
    writeFileSync(
      join(temporary, 'src/content/thoughts/published-test.md'),
      '---\ntitle: Published test post\ndate: 2026-12-08\ndescription: A temporary production test.\ncover: ./sample-image.jpg\n---\n\n![Published test image](./sample-image.jpg)\n',
    );
    writeFileSync(
      join(temporary, 'src/content/thoughts/without-cover.md'),
      '---\ntitle: Without cover\ndate: 2026-12-07\ndescription: A post without a cover image.\n---\n\nA second post.\n',
    );
    const build = spawnSync('npm', ['run', 'build'], {
      cwd: temporary,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    });
    assert.equal(build.status, 0, build.stdout + build.stderr);
    const output = (path) => readFileSync(join(temporary, 'dist', path), 'utf8');
    const article = output('thoughts/published-test/index.html');
    assert.match(article, /<html lang="zh-CN">/);
    assert.match(article, /Published test post/);
    assert.match(output('thoughts/index.html'), /Published test post/);
    assert.match(output('index.html'), /Published test post/);
    assert.match(output('rss.xml'), /Published test post/);
    assert.match(output('sitemap-0.xml'), /thoughts\/published-test\//);
    assert.match(article, /<meta property="og:type" content="article"/);
    assert.match(article, /<meta property="og:image" content="https:\/\/sunzhaohong\.com\/_astro\/sample-image\.[^"]+"/);
    assert.match(output('thoughts/without-cover/index.html'), /<meta property="og:image" content="https:\/\/sunzhaohong\.com\/social-default\.jpg"/);
    const imageAssets = readdirSync(join(temporary, 'dist/_astro')).filter((name) => name.includes('sample-image'));
    assert.ok(imageAssets.length > 0, 'Published image was pruned');
    assert.ok(imageAssets.some((name) => article.includes(name)), 'Published image is not linked from article');
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});
