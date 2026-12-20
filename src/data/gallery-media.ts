import { createReadStream } from 'node:fs';
import { lstat } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { schoolMediaDirectory } from './school-media';

export const galleryMediaPath = '/school-gallery-media/';
const galleryDirectory = resolve(schoolMediaDirectory, 'school_gallery');
const mediaTypes = new Map([
  ['.avif', 'image/avif'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
]);

export function galleryMediaType(name: string) {
  if (!/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?[a-z0-9_][a-z0-9_-]*\.[a-z0-9]+$/i.test(name)) return undefined;
  return mediaTypes.get(extname(name).toLowerCase());
}

export async function resolveGalleryMedia(name: string) {
  const type = galleryMediaType(name);
  if (!type) return undefined;
  const path = resolve(galleryDirectory, name);
  try {
    const folder = dirname(name);
    if (folder !== '.' && !(await lstat(resolve(galleryDirectory, folder))).isDirectory()) return undefined;
    const file = await lstat(path);
    if (file.isFile() && file.size > 0) return { path, size: file.size, type };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

function byteRange(header: string | undefined, size: number) {
  const match = header && /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match) return undefined;
  const [, first, last] = match;
  if (!first && !last) return null;
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

export async function serveGalleryMedia(name: string, method = 'GET', rangeHeader?: string) {
  const file = await resolveGalleryMedia(name);
  if (!file) return new Response(null, { status: 404 });

  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
    'Content-Type': file.type,
    'X-Content-Type-Options': 'nosniff',
  });
  const range = method === 'HEAD' ? undefined : byteRange(rangeHeader, file.size);
  if (range === null) {
    headers.set('Content-Range', 'bytes */' + file.size);
    return new Response(null, { status: 416, headers });
  }
  if (range) {
    headers.set('Content-Range', 'bytes ' + range.start + '-' + range.end + '/' + file.size);
  }
  headers.set('Content-Length', String(range ? range.end - range.start + 1 : file.size));
  // Node's Web Streams and the DOM BodyInit type have different TypeScript declarations.
  const body = method === 'HEAD' ? null
    : Readable.toWeb(createReadStream(file.path, range)) as unknown as ReadableStream<Uint8Array>;
  return new Response(body, { status: range ? 206 : 200, headers });
}
