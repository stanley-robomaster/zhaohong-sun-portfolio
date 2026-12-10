import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

const photoDir = new URL('../src/photos/', import.meta.url);
const expected = {
  'sky-and-light': ['光', 'Light', 13, [1, 4, 12, 13, 16, 21], 1],
  'mountains-water-and-fields': ['山', 'Mountains', 14, [6, 7, 8, 14, 15, 17, 19]],
  'architecture-and-space': ['构', 'Structure', 22, [3, 9, 10, 11, 18, 22, 23, 24]],
  'details-up-close': ['色', 'Color', 2, [2, 5, 20]],
};

test('all 24 photos appear in the four approved themes with the chosen covers', async () => {
  assert.deepEqual((await readdir(photoDir)).sort(), Object.keys(expected).sort());
  for (const [slug, [title, englishTitle, cover, numbers, hero]] of Object.entries(expected)) {
    const dir = new URL(slug + '/', photoDir);
    const series = JSON.parse(await readFile(new URL('series.json', dir), 'utf8'));
    assert.equal(series.title, title);
    assert.equal(series.title_en, englishTitle);
    assert.deepEqual(series.photos.filter((photo) => photo.cover).map(({ file }) => file), [`photo-${cover}.jpg`]);
    assert.deepEqual(
      series.photos.filter((photo) => photo.hero).map(({ file }) => file),
      hero ? [`photo-${hero}.jpg`] : [],
    );
    assert.equal(series.date, undefined);
    assert.equal(series.location, undefined);
    assert.deepEqual(series.photos.map(({ file }) => file), numbers.map((number) => `photo-${number}.jpg`));
    assert.deepEqual((await readdir(dir)).sort(), [...series.photos.map(({ file }) => file), 'series.json'].sort());
  }
});
