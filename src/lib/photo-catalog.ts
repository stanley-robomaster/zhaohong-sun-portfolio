import YAML from 'yaml';

export interface SeriesPhoto {
  file: string;
  caption?: string;
  image: ImageMetadata;
}

export interface PhotoSeries {
  slug: string;
  title: string;
  title_en: string;
  date?: string;
  dateLabel?: string;
  location?: string;
  description?: string;
  order?: number;
  photos: SeriesPhoto[];
  cover: SeriesPhoto;
  hero: SeriesPhoto;
  heroChosen: boolean;
}

type ImageModules = Record<string, { default: ImageMetadata }>;
type SeriesSource = Record<string, string>;

const imagePath = /\/photos\/([^/]+)\/([^/]+)$/;
const seriesPath = /\/photos\/([^/]+)\/series\.(json|ya?ml)$/i;

function required(value: unknown, field: string, path: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${path}: ${field} must be a non-empty string`);
  }
  return value.trim();
}

// The CMS writes empty optional fields as "" or null; treat those as not set.
function optional(value: unknown, field: string, path: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string' && !value.trim()) return undefined;
  return required(value, field, path);
}

function dateLabel(date: string): string {
  const normalized = date.length === 7 ? `${date}-01` : date;
  const value = new Date(`${normalized}T00:00:00Z`);
  if (Number.isNaN(value.getTime())) throw new Error(`Invalid series date: ${date}`);
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    ...(date.length === 10 ? { day: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(value);
}

export function buildPhotoCatalog(sources: SeriesSource, images: ImageModules): PhotoSeries[] {
  const imageGroups = new Map<string, Map<string, ImageMetadata>>();
  for (const [path, module] of Object.entries(images)) {
    const match = path.match(imagePath);
    if (!match) continue;
    const [, slug, file] = match;
    if (!imageGroups.has(slug)) imageGroups.set(slug, new Map());
    imageGroups.get(slug)!.set(file, module.default);
  }

  const catalog: PhotoSeries[] = [];
  for (const [path, source] of Object.entries(sources)) {
    const match = path.match(seriesPath);
    if (!match) continue;
    const [, slug, format] = match;
    const raw = (format.toLowerCase() === 'json' ? JSON.parse(source) : YAML.parse(source)) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`${path}: invalid series metadata`);
    const title = required(raw.title, 'title', path);
    const title_en = required(raw.title_en, 'title_en', path);
    const date = optional(raw.date, 'date', path);
    if (date && !/^\d{4}-\d{2}(?:-\d{2})?$/.test(date)) throw new Error(`${path}: date must use YYYY-MM or YYYY-MM-DD`);
    const location = optional(raw.location, 'location', path);
    const description = optional(raw.description, 'description', path);
    if (raw.order !== undefined && raw.order !== null && (typeof raw.order !== 'number' || !Number.isFinite(raw.order))) {
      throw new Error(`${path}: order must be a number`);
    }
    const order = typeof raw.order === 'number' ? raw.order : undefined;
    const available = imageGroups.get(slug) ?? new Map();
    if (available.size === 0) throw new Error(`${path}: series has no photos`);
    if (raw.photos !== undefined && !Array.isArray(raw.photos)) throw new Error(`${path}: photos must be an array`);

    const listed = new Set<string>();
    const photos: SeriesPhoto[] = [];
    let markedHero: string | undefined;
    let markedCover: string | undefined;
    for (const entry of (raw.photos as unknown[] | undefined) ?? []) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`${path}: invalid photo entry`);
      const item = entry as Record<string, unknown>;
      const file = required(item.file, 'photos.file', path);
      if (listed.has(file)) throw new Error(`${path}: duplicate photo ${file}`);
      const image = available.get(file);
      if (!image) throw new Error(`${path}: photo ${file} does not exist`);
      listed.add(file);
      if (item.hero === true) markedHero = file;
      if (item.cover === true) markedCover = file;
      photos.push({ file, image, caption: optional(item.caption, 'photos.caption', path) });
    }
    // Without a photos list, show every image in the folder. With a list, show only the
    // listed photos, so removing a photo in the CMS hides it even if the file stays.
    if (raw.photos === undefined) {
      for (const file of [...available.keys()].sort((a, b) => a.localeCompare(b))) {
        photos.push({ file, image: available.get(file)! });
      }
    }
    if (photos.length === 0) throw new Error(`${path}: series lists no photos`);
    const chosenHero = optional(raw.hero, 'hero', path) ?? markedHero;
    const coverFile = optional(raw.cover, 'cover', path) ?? markedCover ?? photos[0].file;
    const heroFile = chosenHero ?? coverFile;
    const cover = photos.find((photo) => photo.file === coverFile);
    const hero = photos.find((photo) => photo.file === heroFile);
    if (!cover || !hero) throw new Error(`${path}: cover or hero photo does not exist`);
    catalog.push({
      slug, title, title_en, date, dateLabel: date ? dateLabel(date) : undefined, location, description, order,
      photos, cover, hero, heroChosen: chosenHero !== undefined,
    });
    imageGroups.delete(slug);
  }
  if (imageGroups.size > 0) {
    throw new Error(`Missing series.json or series.yaml for: ${[...imageGroups.keys()].join(', ')}`);
  }
  return catalog.sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) ||
      (b.date ?? '').localeCompare(a.date ?? '') ||
      a.slug.localeCompare(b.slug),
  );
}
