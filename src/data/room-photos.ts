import { createHash } from 'node:crypto';
import { lstat } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { schoolMediaDirectory } from './school-media';

export const roomPhotoFolders = ['large', 'small'] as const;
export type RoomPhotoFolder = typeof roomPhotoFolders[number];

export function roomPhotoDirectory(folder: RoomPhotoFolder, root = resolve(schoolMediaDirectory, 'rooms_photo')) {
  return join(root, folder);
}

export function isRoomPhotoName(file: unknown): file is string {
  return typeof file === 'string' && !file.startsWith('.') && !/[\\/:\x00-\x1f\x7f]/.test(file)
    && /\.(?:avif|gif|jpe?g|png|webp)$/i.test(file);
}

export async function roomPhotoExists(directory: string, file: string) {
  try {
    const info = await lstat(join(directory, file));
    return info.isFile() && info.size > 0;
  } catch (error) {
    if (!['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
    return false;
  }
}

export function roomPhotoSlug(file: string) {
  // Keep static Astro routes independent of spaces and URL delimiters in filenames.
  return createHash('sha256').update(file).digest('hex') + extname(file).toLowerCase();
}

export function publicRoomPhotoName(file: string) {
  // Preserve the percent-encoded filename URLs used by Nginx before the JSON migration.
  return Buffer.from(file).toString('hex').replace(/../g, '%$&');
}
