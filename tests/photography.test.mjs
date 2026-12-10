import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const photoFiles = readdirSync(resolve(root, 'src/photos'), { recursive: true })
  .filter((name) => /\.jpg$/i.test(name))
  .map((name) => name.split('/').pop());

test('a new JSON or YAML series is discovered, sorted by date, keeps photo order, and hides unlisted files', async () => {
  const { buildPhotoCatalog } = await import('../src/lib/photo-catalog.ts');
  const image = { src: '/test.jpg', width: 1200, height: 800, format: 'jpg' };
  const series = buildPhotoCatalog(
    {
      '../photos/old/series.json': JSON.stringify({
        title: 'Old', title_en: 'Old', date: '2024-02', location: 'Old place',
        description: 'Older photographs.', photos: [{ file: 'z.jpg', caption: 'First' }]
      }),
      '../photos/new/series.yaml': 'title: New\ntitle_en: New\ndate: 2025-06\nlocation: New place\ndescription: Newer photographs.\nphotos:\n  - file: b.jpg\n    caption: Chosen second\n    hero: true\n  - file: c.jpg\n    cover: true\n'
    },
    {
      '../photos/old/z.jpg': { default: image },
      '../photos/new/a.jpg': { default: image },
      '../photos/new/b.jpg': { default: image },
      '../photos/new/c.jpg': { default: image }
    }
  );
  assert.deepEqual(series.map((item) => item.slug), ['new', 'old']);
  assert.deepEqual(series[0].photos.map((photo) => photo.file), ['b.jpg', 'c.jpg']);
  assert.equal(series[0].photos[0].caption, 'Chosen second');
  assert.equal(series[0].cover.file, 'c.jpg');
  assert.equal(series[0].hero.file, 'b.jpg');
  assert.equal(series[0].heroChosen, true);
  assert.equal(series[1].heroChosen, false);
});

test('series order puts numbered series first, then newer dates', async () => {
  const { buildPhotoCatalog } = await import('../src/lib/photo-catalog.ts');
  const image = { src: '/test.jpg', width: 1200, height: 800, format: 'jpg' };
  const series = buildPhotoCatalog(
    {
      '../photos/a/series.json': JSON.stringify({ title: 'A', title_en: 'A' }),
      '../photos/b/series.json': JSON.stringify({ title: 'B', title_en: 'B', order: 2 }),
      '../photos/c/series.json': JSON.stringify({ title: 'C', title_en: 'C', order: 1 }),
    },
    {
      '../photos/a/1.jpg': { default: image },
      '../photos/b/1.jpg': { default: image },
      '../photos/c/1.jpg': { default: image },
    },
  );
  assert.deepEqual(series.map((item) => item.slug), ['c', 'b', 'a']);
});

test('images page shows four themes and 24 photos with responsive optimized pictures and a lightbox', () => {
  const html = read('dist/images/index.html');
  assert.doesNotMatch(html, /photo-series-meta|data-caption=|Japan, Summer 2025/);
  const pictures = [...html.matchAll(/<picture\b[\s\S]*?<\/picture>/g)].map((match) => match[0]);
  assert.equal(pictures.length, 24);
  assert.equal([...html.matchAll(/data-lightbox-item=/g)].length, 24);
  assert.match(html, /<dialog\b[^>]*id="photo-lightbox"/);
  assert.match(html, /id="lightbox-count"/);
  for (const picture of pictures) {
    assert.match(picture, /type="image\/avif"/);
    assert.match(picture, /type="image\/webp"/);
    assert.match(picture, /sizes="[^"]+"/);
    assert.match(picture, /width="\d+"/);
    assert.match(picture, /height="\d+"/);
    assert.match(picture, /loading="lazy"/);
    assert.match(picture, /480w/);
    assert.match(picture, /960w/);
  }
  for (const file of photoFiles) assert.ok(html.includes(file.replace(/\.[^.]+$/, '')), `Missing ${file}`);
});

test('home shows the chosen hero without a location or date and four recent photographs', () => {
  const html = read('dist/index.html');
  const hero = html.match(/<figure id="home-hero"[\s\S]*?<\/figure>/)?.[0];
  assert.ok(hero);
  assert.match(hero, /photo-1\./);
  assert.doesNotMatch(hero, /figcaption/);
  const recent = html.match(/<section id="recent-photographs"[\s\S]*?<\/section>/)?.[0];
  assert.ok(recent);
  assert.match(recent, /Recent photographs/);
  assert.equal([...recent.matchAll(/<picture\b/g)].length, 4);
  assert.equal([...recent.matchAll(/href="\/images\/"/g)].length, 4);
});

test('published photo variants have no EXIF, XMP, or IPTC metadata', async () => {
  const assetDir = resolve(root, 'dist/_astro');
  assert.ok(existsSync(assetDir));
  const assets = readdirSync(assetDir).filter((name) =>
    photoFiles.some((file) => name.startsWith(file.replace(/\.[^.]+$/, '') + '.')) &&
    /\.(?:avif|webp)$/i.test(name)
  );
  assert.ok(assets.length >= 48, 'Expected AVIF and WebP variants');
  for (const file of assets) {
    const metadata = await sharp(resolve(assetDir, file)).metadata();
    assert.equal(metadata.exif, undefined, `${file} contains EXIF`);
    assert.equal(metadata.iptc, undefined);
    assert.equal(metadata.xmp, undefined, `${file} contains XMP`);
  }
  assert.ok(!readdirSync(assetDir).some((name) => photoFiles.includes(name)), 'Original JPEG was published');
});

test('empty optional fields written by the CMS are treated as not set', async () => {
  const { buildPhotoCatalog } = await import('../src/lib/photo-catalog.ts');
  const image = { src: '/test.jpg', width: 1200, height: 800, format: 'jpg' };
  const [series] = buildPhotoCatalog(
    {
      '../photos/x/series.json': JSON.stringify({
        title: 'X', title_en: 'X', description: '', order: null,
        photos: [{ file: '1.jpg', caption: '', cover: false, hero: false }],
      }),
    },
    { '../photos/x/1.jpg': { default: image } },
  );
  assert.equal(series.description, undefined);
  assert.equal(series.order, undefined);
  assert.equal(series.photos[0].caption, undefined);
  assert.equal(series.heroChosen, false);
});
