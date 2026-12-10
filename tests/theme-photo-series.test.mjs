import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

// Photos are edited in the CMS, so this checks the rules every series must follow,
// not which photo sits in which theme.
const photoDir = new URL('../src/photos/', import.meta.url);

test('every photo series has titles, no place or date, existing files, and at most one cover', async () => {
  const slugs = await readdir(photoDir);
  assert.ok(slugs.length > 0);
  let heroes = 0;
  for (const slug of slugs) {
    const dir = new URL(slug + '/', photoDir);
    const series = JSON.parse(await readFile(new URL('series.json', dir), 'utf8'));
    const files = new Set(await readdir(dir));
    assert.ok(series.title?.trim(), `${slug}: title`);
    assert.ok(series.title_en?.trim(), `${slug}: title_en`);
    assert.ok(!series.date, `${slug}: has a date`);
    assert.ok(!series.location, `${slug}: has a location`);
    assert.ok(series.photos.length > 0, `${slug}: no photos`);
    for (const { file } of series.photos) assert.ok(files.has(file), `${slug}: missing ${file}`);
    assert.ok(series.photos.filter((photo) => photo.cover).length <= 1, `${slug}: more than one cover`);
    heroes += series.photos.filter((photo) => photo.hero).length;
  }
  assert.ok(heroes <= 1, 'More than one home hero');
});
