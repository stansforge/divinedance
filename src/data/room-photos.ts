import { createHash } from 'node:crypto';
import { extname, resolve } from 'node:path';
import { listPhotoFiles } from './photo-files';

export function roomPhotoDirectory(folder: 'large' | 'small') {
  return resolve('media', 'rooms_photo', folder);
}

export async function listRoomPhotos(folder: 'large' | 'small') {
  const directory = roomPhotoDirectory(folder);
  const names = await listPhotoFiles(directory);

  return names.map((name) => {
    // Keep local Astro routes independent of spaces and reserved URL characters in filenames.
    const slug = createHash('sha256').update(name).digest('hex') + extname(name).toLowerCase();
    return { directory, name, slug };
  });
}
