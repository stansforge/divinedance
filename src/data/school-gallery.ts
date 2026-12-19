import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { galleryMediaType, resolveGalleryMedia } from './gallery-media';
import { schoolPrograms } from './school';

export interface GalleryItem {
  id: string;
  direction?: string;
  type: 'photo' | 'video';
  src: string;
  thumbnail?: string;
  title: string;
  alt?: string;
  hidden?: boolean;
}

const directions = new Set(schoolPrograms.map(({ id }) => id));
const file = resolve('media', 'school-gallery.json');
let lastValidItems: GalleryItem[] = [];

function isGalleryItem(value: unknown): value is GalleryItem {
  if (value === null || typeof value !== 'object') return false;
  const item = value as Partial<GalleryItem>;
  return typeof item.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)
    && (item.direction === undefined || (typeof item.direction === 'string' && directions.has(item.direction)))
    && (item.type === 'photo' || item.type === 'video')
    && typeof item.src === 'string'
    && Boolean(galleryMediaType(item.src)?.startsWith(item.type === 'photo' ? 'image/' : 'video/'))
    && (item.thumbnail === undefined || (typeof item.thumbnail === 'string'
      && Boolean(galleryMediaType(item.thumbnail)?.startsWith('image/'))))
    && typeof item.title === 'string' && item.title.trim().length > 0
    && (item.alt === undefined || typeof item.alt === 'string')
    && (item.hidden === undefined || typeof item.hidden === 'boolean');
}

export async function listSchoolGallery() {
  try {
    const raw = await readFile(file, 'utf8');
    const items: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''));
    if (Array.isArray(items) && items.every(isGalleryItem)
      && new Set(items.map(({ id }) => id)).size === items.length) {
      lastValidItems = items;
    }
  } catch {
    // Serve the previous valid list while the local file is absent or being edited.
  }

  const items = await Promise.all(lastValidItems.filter(({ hidden }) => !hidden).map(async (item) => {
    const [main, thumbnail] = await Promise.all([
      resolveGalleryMedia(item.src),
      item.thumbnail ? resolveGalleryMedia(item.thumbnail) : undefined,
    ]);
    if (!main) return undefined;
    return { ...item, thumbnail: thumbnail ? item.thumbnail : undefined };
  }));
  return items.filter((item): item is NonNullable<typeof item> => item !== undefined);
}
