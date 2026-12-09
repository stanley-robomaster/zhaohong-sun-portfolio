import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import test from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const pages = ['index.html', 'thoughts/index.html', 'projects/index.html', 'images/index.html', '404.html'];

test('theme choice overrides the system while an unset choice follows it', async () => {
  const { resolveTheme } = await import('../src/lib/theme.ts');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
  assert.equal(resolveTheme('unexpected', true), 'dark');
});

test('sidebar omits status while projects visibility comes from site config', async () => {
  const { siteConfig } = await import('../src/config.ts');
  assert.equal(Object.hasOwn(siteConfig, 'status'), false);
  assert.equal(siteConfig.showProjects, false);
  for (const page of pages) {
    const html = read(`dist/${page}`);
    assert.doesNotMatch(html, /Now: reading \/ building|class="side-note"/);
    const navigation = html.match(/<nav aria-label="Main navigation">[\s\S]*?<\/nav>/)?.[0];
    assert.ok(navigation, `${page}: navigation is missing`);
    assert.doesNotMatch(navigation, /href="\/projects\/"/);
    assert.match(html, /data-theme-toggle/);
  }
  assert.ok(existsSync(resolve(root, 'dist/projects/index.html')));
});

test('Elsewhere section and its GitHub link are absent from every page', () => {
  for (const page of pages) {
    const html = read(`dist/${page}`);
    assert.doesNotMatch(html, /Elsewhere|Find the code behind this site on GitHub/);
    assert.doesNotMatch(html, /github\.com\/stanley-robomaster\/zhaohong-sun-portfolio/);
  }
});

test('all HTML pages include complete social metadata and a real image', () => {
  for (const page of pages) {
    const html = read(`dist/${page}`);
    assert.match(html, /<title>[^<]+<\/title>/);
    for (const name of ['description', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
      assert.match(html, new RegExp(`<meta name="${name}" content="[^"]+"`), `${page}: ${name}`);
    }
    for (const name of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
      assert.match(html, new RegExp(`<meta property="${name}" content="[^"]+"`), `${page}: ${name}`);
    }
    assert.match(html, /<meta property="og:image" content="https:\/\/sunzhaohong\.com\/social-default\.jpg"/);
  }
});

test('the public archive also has a share image from the home photograph', () => {
  const archive = read('dist/archive/previous-portfolio-2026/index.html');
  assert.match(archive, /<meta property="og:title" content="Zhaohong Sun — Selected work"/);
  assert.match(archive, /<meta property="og:description" content="[^"]+"/);
  assert.match(archive, /<meta property="og:image" content="https:\/\/sunzhaohong\.com\/social-default\.jpg"/);
  assert.match(archive, /<meta name="twitter:card" content="summary_large_image"/);
  assert.ok(existsSync(resolve(root, 'dist/social-default.jpg')));
});

test('404 keeps a photo and a clear way home', () => {
  const html = read('dist/404.html');
  assert.match(html, /<h1>404<\/h1>/);
  assert.match(html, /This page took the scenic route\./);
  assert.match(html, /<a[^>]+href="\/"[^>]*>Back to home<\/a>/);
  assert.match(html, /<picture>.*?<img[^>]+alt="[^"]+"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/sunzhaohong\.com\/404\.html"/);
  assert.match(html, /<meta property="og:url" content="https:\/\/sunzhaohong\.com\/404\.html"/);
});

test('favicon, initial hero loading, and lazy secondary photographs are present', () => {
  const favicon = read('public/favicon.svg');
  assert.match(favicon, /<svg\b/);
  assert.match(favicon, />ZS<\/text>/);
  const home = read('dist/index.html');
  const hero = home.match(/<figure id="home-hero"[\s\S]*?<\/figure>/)?.[0];
  assert.ok(hero);
  assert.match(hero, /loading="eager"/);
  assert.match(hero, /fetchpriority="high"/);
  const recent = home.match(/<section id="recent-photographs"[\s\S]*?<\/section>/)?.[0];
  assert.ok(recent);
  assert.equal([...recent.matchAll(/loading="lazy"/g)].length, 4);
  assert.match(home, /href="\/favicon\.svg"/);
});

test('theme initializes in the head and navigation scripts handle page swaps', () => {
  const home = read('dist/index.html');
  const head = home.match(/<head>[\s\S]*?<\/head>/)?.[0];
  assert.ok(head);
  assert.match(head, /localStorage/);
  assert.match(head, /prefers-color-scheme/);
  assert.match(read('src/layouts/BaseLayout.astro'), /<ClientRouter\s*\/>/);
  assert.match(read('src/scripts/lightbox.ts'), /astro:page-load/);
  const css = read('src/styles/global.css');
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /view-transition/);
});
