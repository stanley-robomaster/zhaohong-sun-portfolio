import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const japanFiles = readdirSync(resolve(root, 'src/photos/2025-japan')).filter((name) => /\.(?:jpe?g|png|webp|avif)$/i.test(name));

test('a new JSON or YAML series is discovered, sorted by date, and keeps photo order', async () => {
  const { buildPhotoCatalog } = await import('../src/lib/photo-catalog.ts');
  const image = { src: '/test.jpg', width: 1200, height: 800, format: 'jpg' };
  const series = buildPhotoCatalog(
    {
      '../photos/old/series.json': JSON.stringify({
        title: 'Old', title_en: 'Old', date: '2024-02', location: 'Old place',
        description: 'Older photographs.', photos: [{ file: 'z.jpg', caption: 'First' }]
      }),
      '../photos/new/series.yaml': 'title: New\ntitle_en: New\ndate: 2025-06\nlocation: New place\ndescription: Newer photographs.\ncover: c.jpg\nphotos:\n  - file: b.jpg\n    caption: Chosen second\n    hero: true\n'
    },
    {
      '../photos/old/z.jpg': { default: image },
      '../photos/new/a.jpg': { default: image },
      '../photos/new/b.jpg': { default: image },
      '../photos/new/c.jpg': { default: image }
    }
  );
  assert.deepEqual(series.map((item) => item.slug), ['new', 'old']);
  assert.deepEqual(series[0].photos.map((photo) => photo.file), ['b.jpg', 'a.jpg', 'c.jpg']);
  assert.equal(series[0].photos[0].caption, 'Chosen second');
  assert.equal(series[0].cover.file, 'c.jpg');
  assert.equal(series[0].hero.file, 'b.jpg');
});

test('Japan series has the requested public metadata and all 22 photos', () => {
  const data = JSON.parse(read('src/photos/2025-japan/series.json'));
  assert.equal(data.title, '日本 · 2025 夏');
  assert.equal(data.title_en, 'Japan, Summer 2025');
  assert.equal(data.date, '2025-06');
  assert.match(data.location, /Osaka.*Kobe.*Kyoto/);
  assert.ok(data.description);
  assert.equal(japanFiles.length, 22);
});

test('images page shows a 22-photo series with responsive optimized pictures and a lightbox', () => {
  const html = read('dist/images/index.html');
  assert.match(html, /日本 · 2025 夏/);
  assert.match(html, /Japan, Summer 2025/);
  assert.match(html, /Osaka.*Kobe.*Kyoto/);
  assert.match(html, /June 2025/);
  const pictures = [...html.matchAll(/<picture\b[\s\S]*?<\/picture>/g)].map((match) => match[0]);
  assert.equal(pictures.length, 22);
  assert.equal([...html.matchAll(/data-lightbox-item=/g)].length, 22);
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
  for (const file of japanFiles) assert.ok(html.includes(file.replace(/\.[^.]+$/, '')), `Missing ${file}`);
});

test('home shows the Japan hero, a location and year caption, and four recent photographs', () => {
  const html = read('dist/index.html');
  const hero = html.match(/<figure id="home-hero"[\s\S]*?<\/figure>/)?.[0];
  assert.ok(hero);
  assert.match(hero, /sunset-roller-coaster/);
  assert.match(hero, /Osaka.*Kobe.*Kyoto.*2025/);
  const recent = html.match(/<section id="recent-photographs"[\s\S]*?<\/section>/)?.[0];
  assert.ok(recent);
  assert.match(recent, /Recent photographs/);
  assert.equal([...recent.matchAll(/<picture\b/g)].length, 4);
  assert.equal([...recent.matchAll(/href="\/images\/"/g)].length, 4);
});

test('published photo variants have no EXIF or XMP metadata', async () => {
  const assetDir = resolve(root, 'dist/_astro');
  assert.ok(existsSync(assetDir));
  const assets = readdirSync(assetDir).filter((name) =>
    japanFiles.some((file) => name.startsWith(file.replace(/\.[^.]+$/, '') + '.')) &&
    /\.(?:avif|webp)$/i.test(name)
  );
  assert.ok(assets.length >= 44, 'Expected AVIF and WebP variants');
  for (const file of assets) {
    const metadata = await sharp(resolve(assetDir, file)).metadata();
    assert.equal(metadata.exif, undefined, `${file} contains EXIF`);
    assert.equal(metadata.xmp, undefined, `${file} contains XMP`);
  }
  assert.ok(!readdirSync(assetDir).some((name) => japanFiles.includes(name)), 'Original JPEG was published');
});
