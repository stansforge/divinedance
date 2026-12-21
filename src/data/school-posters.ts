import { resolve } from 'node:path';
import { listPhotoFiles } from './photo-files';
import { hasUniqueIds, isRecord, isText, schoolJsonReader, schoolMediaDirectory, schoolSlug } from './school-media';

export const posterMediaPath = '/school-posters/';
export const posterDirectory = resolve(schoolMediaDirectory, 'school_posters');

export interface SchoolPoster {
  id: string;
  type: 'event' | 'promotion';
  title: string;
  description: string;
  date?: string;
  endDate?: string;
  time?: string;
  image?: string;
  alt?: string;
  href?: string;
  linkLabel?: string;
  hidden?: boolean;
}

export function isPosterImage(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9_][a-z0-9_-]*\.(?:avif|jpe?g|png|webp)$/i.test(value);
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isPosterLink(value: unknown): value is string {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return false;
  if (!(value.startsWith('https://') || (value.startsWith('/') && !value.startsWith('//')))) return false;
  const url = URL.parse(value, 'https://divinedance.ru');
  return Boolean(url && !url.username && !url.password);
}

function isPoster(value: unknown): value is SchoolPoster {
  return isRecord(value)
    && typeof value.id === 'string' && schoolSlug.test(value.id)
    && (value.type === 'event' || value.type === 'promotion')
    && isText(value.title) && isText(value.description)
    && (value.date === undefined || isDate(value.date))
    && (value.endDate === undefined || (isDate(value.endDate) && (!isDate(value.date) || value.endDate >= value.date)))
    && (value.image === undefined || isPosterImage(value.image))
    && (value.href === undefined || isPosterLink(value.href))
    && [value.alt, value.time, value.linkLabel].every((field) => field === undefined || isText(field))
    && (value.hidden === undefined || typeof value.hidden === 'boolean');
}

const readPosters = schoolJsonReader<readonly SchoolPoster[]>('school-posters.json', [], (value) =>
  Array.isArray(value) && value.every(isPoster) && hasUniqueIds(value) ? value : undefined);

const studioDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export async function listSchoolPosters() {
  const [posters, images] = await Promise.all([readPosters(), listPhotoFiles(posterDirectory)]);
  const today = studioDate.format(new Date());
  return posters.filter((poster) => {
    const lastDay = poster.endDate ?? (poster.type === 'event' ? poster.date : undefined);
    return !poster.hidden && (!lastDay || lastDay >= today);
  }).map((poster) => ({
    ...poster,
    image: poster.image && images.includes(poster.image) ? poster.image : undefined,
  }));
}
