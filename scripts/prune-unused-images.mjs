import { readdir, readFile, unlink } from 'node:fs/promises';
import { basename, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const assetPrefix = join(dist, '_astro') + sep;

async function walk(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  return (await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  }))).flat();
}

const files = await walk(dist);
const textFiles = files.filter((path) => /\.(?:html|css|m?js|xml|json|txt|svg)$/i.test(path));
const documents = await Promise.all(textFiles.map((path) => readFile(path, 'utf8')));
const images = files.filter((path) => path.startsWith(assetPrefix) && /\.(?:avif|gif|jpe?g|png|webp)$/i.test(path));
let removed = 0;

for (const image of images) {
  const name = basename(image);
  if (documents.some((document) => document.includes(name) || document.includes(encodeURIComponent(name)))) {
    continue;
  }
  await unlink(image);
  removed += 1;
}

if (removed > 0) {
  console.log('Removed ' + removed + ' unused image asset' + (removed === 1 ? '' : 's') + ' from dist.');
}
