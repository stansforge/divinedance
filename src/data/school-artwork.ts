import { resolve } from 'node:path';
import { listPhotoFiles } from './photo-files';

export const schoolArtworkDirectory = resolve('media', 'school_covers');

export async function listSchoolArtwork() {
  const files = await listPhotoFiles(schoolArtworkDirectory);
  return files.filter((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*-(?:cover|thumb)\.webp$/.test(name));
}

export function schoolArtworkName(id: string, variant: 'cover' | 'thumb') {
  return id + '-' + variant + '.webp';
}
