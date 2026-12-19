import { resolve } from 'node:path';
import { listPhotoFiles } from './photo-files';
import type { SchoolProgram } from './school';
import { isSchoolImage, schoolMediaDirectory } from './school-media';

export const schoolArtworkDirectory = resolve(schoolMediaDirectory, 'school_covers');
export const schoolPortraitDirectory = resolve(schoolMediaDirectory, 'school_teachers');

export async function listSchoolArtwork() {
  return (await listPhotoFiles(schoolArtworkDirectory)).filter(isSchoolImage);
}

export async function listSchoolPortraits() {
  return (await listPhotoFiles(schoolPortraitDirectory)).filter(isSchoolImage);
}

export const defaultSchoolPortraits: Readonly<Record<string, string>> = {
  'batenkova-borke': 'teacher-batenkova-borke.webp',
  krivtsova: 'teacher-krivtsova.webp',
};

export function schoolArtworkName(program: SchoolProgram, variant: 'cover' | 'thumb') {
  const override = variant === 'cover' ? program.cover : program.thumbnail;
  return override === undefined ? program.id + '-' + variant + '.webp' : override;
}
