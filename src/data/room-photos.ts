import { createHash } from 'node:crypto';
import { extname, resolve } from 'node:path';
import { listPhotoFiles } from './photo-files';

export async function listRoomPhotos(folder: 'large' | 'small') {
  const directory = resolve('rooms_photo', folder);
  const names = await listPhotoFiles(directory);

  return names.map((name) => {
    // Keep local Astro routes independent of spaces and reserved URL characters in filenames.
    const slug = createHash('sha256').update(name).digest('hex') + extname(name).toLowerCase();
    return { directory, name, slug };
  });
}
