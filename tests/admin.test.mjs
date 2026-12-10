import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = fileURLToPath(new URL('..', import.meta.url));
const config = YAML.parse(readFileSync(resolve(root, 'public/admin/config.yml'), 'utf8'));
const collection = (name) => config.collections.find((item) => item.name === name);
const fieldNames = (fields) => fields.map(({ name }) => name);

test('the admin page is built, loads Sveltia CMS, and is not indexed', () => {
  const html = readFileSync(resolve(root, 'dist/admin/index.html'), 'utf8');
  assert.match(html, /@sveltia\/cms/);
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.equal(config.backend.repo, 'stanley-robomaster/zhaohong-sun-portfolio');
  assert.equal(config.backend.branch, 'master');
});

test('the article collection matches the thoughts content schema', () => {
  const thoughts = collection('thoughts');
  assert.equal(thoughts.folder, '/src/content/thoughts');
  assert.equal(thoughts.media_folder, '');
  assert.deepEqual(
    fieldNames(thoughts.fields),
    ['title', 'slug', 'date', 'lang', 'description', 'tags', 'cover', 'draft', 'body'],
  );
});

test('the photo collection writes series.json without place or date fields', () => {
  const photos = collection('photos');
  assert.equal(photos.folder, '/src/photos');
  assert.equal(photos.path, '{{slug}}/series');
  assert.equal(photos.format, 'json');
  assert.equal(photos.media_folder, '');
  const names = fieldNames(photos.fields);
  assert.ok(!names.includes('date') && !names.includes('location'));
  const list = photos.fields.find(({ name }) => name === 'photos');
  assert.deepEqual(fieldNames(list.fields), ['file', 'caption', 'cover', 'hero']);
  assert.equal(config.media_libraries.default.config.transformations.raster_image.format, 'webp');
});
