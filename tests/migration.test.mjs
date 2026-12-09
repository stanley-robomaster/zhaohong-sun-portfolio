import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const routes = [
  ['index.html', '/', 'Zhaohong Sun', 'Zhaohong Sun — freshman Mathematics major at UIUC.'],
  ['thoughts/index.html', '/thoughts/', 'Thoughts — Zhaohong Sun', 'Thoughts by Zhaohong Sun.'],
  ['projects/index.html', '/projects/', 'Projects — Zhaohong Sun', 'Projects by Zhaohong Sun.'],
  ['images/index.html', '/images/', 'Images — Zhaohong Sun', 'Images and visual experiments by Zhaohong Sun.'],
];
const get = (html, pattern) => html.match(pattern)?.[1] ?? null;

for (const [outputPath, activePath, title, description] of routes) {
  test(`${activePath} keeps its URL, metadata, and active navigation`, () => {
    const output = read(`dist/${outputPath}`);
    assert.match(output, /<!doctype html>/i);
    assert.equal(get(output, /<title>([^<]+)<\/title>/i), title);
    assert.equal(get(output, /<meta name="description" content="([^"]+)"/i), description);
    assert.match(output, new RegExp(`<link rel="canonical" href="https://sunzhaohong\\.com${activePath}"`));
    for (const href of ['/', '/thoughts/', '/images/']) {
      assert.ok(output.includes(`href="${href}"`), `${outputPath} missing ${href}`);
    }
    if (activePath !== '/projects/') assert.match(output, new RegExp(`<a\\s+class="active"\\s+href="${activePath}"`));
    if (activePath === '/') {
      assert.match(output, /I am a freshman Mathematics major/);
      assert.match(output, /I want AI to do what it is best at/);
      assert.match(output, /A working idea/);
      assert.doesNotMatch(output, /Elsewhere/);
    } else if (activePath === '/thoughts/') {
      assert.match(output, /Notes from the space between a question and an answer/);
      assert.doesNotMatch(output, /Learning in public|Small questions|Mathematics and making/);
    } else if (activePath === '/images/') {
      assert.match(output, /<h1>Images<\/h1>/);
      assert.doesNotMatch(output, /Images coming soon/);
    } else {
      assert.match(output, /Projects coming soon/);
      assert.match(output, /The first semester projects will appear here as they take shape/);
    }
  });
}

test('custom domain and archive survive the build', () => {
  assert.equal(read('public/CNAME').trim(), 'sunzhaohong.com');
  assert.equal(read('dist/CNAME'), read('public/CNAME'));
  for (const name of ['index.html', 'styles.css', 'script.js']) {
    assert.equal(read(`dist/archive/previous-portfolio-2026/${name}`), read(`public/archive/previous-portfolio-2026/${name}`));
  }
});

test('the compact two-column layout remains', () => {
  const css = read('src/styles/global.css');
  assert.match(css, /grid-template-columns:\s*150px minmax\(0, 560px\)/);
  assert.match(css, /width:\s*min\(100% - 64px, 980px\)/);
});

test('Node requirements and Astro project files are present', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.engines.node, '>=22.23');
  assert.match(pkg.dependencies.astro ?? pkg.devDependencies.astro, /^\^7\./);
  assert.equal(read('.nvmrc').trim(), '22');
  assert.ok(existsSync(resolve(root, 'astro.config.mjs')));
  assert.ok(existsSync(resolve(root, 'tsconfig.json')));
});
