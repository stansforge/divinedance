import { galleryMediaType, resolveGalleryMedia } from './gallery-media';
import { hasUniqueIds, isRecord, isText, schoolJsonReader, schoolSlug } from './school-media';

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

function isGalleryItem(value: unknown): value is GalleryItem {
  return isRecord(value)
    && typeof value.id === 'string' && schoolSlug.test(value.id)
    && (value.direction === undefined || (typeof value.direction === 'string' && schoolSlug.test(value.direction)))
    && (value.type === 'photo' || value.type === 'video')
    && typeof value.src === 'string'
    && Boolean(galleryMediaType(value.src)?.startsWith(value.type === 'photo' ? 'image/' : 'video/'))
    && (value.thumbnail === undefined || (typeof value.thumbnail === 'string'
      && Boolean(galleryMediaType(value.thumbnail)?.startsWith('image/'))))
    && isText(value.title)
    && (value.alt === undefined || typeof value.alt === 'string')
    && (value.hidden === undefined || typeof value.hidden === 'boolean');
}

const readGallery = schoolJsonReader<readonly GalleryItem[]>('school-gallery.json', [], (value) =>
  Array.isArray(value) && value.every(isGalleryItem) && hasUniqueIds(value) ? value : undefined);

export async function listSchoolGallery(activeDirections: readonly { id: string }[]) {
  const active = new Set(activeDirections.map(({ id }) => id));
  const items = (await readGallery()).filter(({ hidden, direction }) => !hidden && (!direction || active.has(direction)));
  const resolved = await Promise.all(items.map(async (item) => {
    const [main, thumbnail] = await Promise.all([
      resolveGalleryMedia(item.src),
      item.thumbnail ? resolveGalleryMedia(item.thumbnail) : undefined,
    ]);
    if (!main) return undefined;
    return { ...item, thumbnail: thumbnail ? item.thumbnail : undefined };
  }));
  return resolved.filter((item) => item !== undefined);
}
