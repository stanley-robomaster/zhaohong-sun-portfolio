import { buildPhotoCatalog } from './photo-catalog';

const seriesSources = import.meta.glob<string>('../photos/*/series.{json,yaml,yml}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const photoModules = import.meta.glob<{ default: ImageMetadata }>(
  '../photos/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true },
);

export const photoSeries = buildPhotoCatalog(seriesSources, photoModules);
// The home page shows the first photo marked as the home hero; the Light series is the fallback.
export const homeHero =
  photoSeries.find(({ heroChosen }) => heroChosen)?.hero ??
  photoSeries.find(({ slug }) => slug === 'sky-and-light')?.hero ??
  photoSeries[0]?.hero;
