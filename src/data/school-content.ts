import { listSchoolArtwork, listSchoolPortraits } from './school-artwork';
import { listSchoolGallery } from './school-gallery';
import { readSchoolOverview, readSchoolPrograms } from './school-program-details';
import { readSchoolTeachers } from './school-teachers';

export async function activeSchoolPrograms() {
  return (await readSchoolPrograms()).filter(({ hidden }) => !hidden);
}

export async function readSchoolContent() {
  const [programs, teachers, overview, artwork, portraits] = await Promise.all([
    activeSchoolPrograms(), readSchoolTeachers(), readSchoolOverview(), listSchoolArtwork(), listSchoolPortraits(),
  ]);
  return { programs, teachers: teachers.filter(({ hidden }) => !hidden), overview, artwork, portraits };
}

export async function readGalleryContent(programs?: Awaited<ReturnType<typeof activeSchoolPrograms>>) {
  programs ??= await activeSchoolPrograms();
  return { programs, items: await listSchoolGallery(programs) };
}

export type SchoolContent = Awaited<ReturnType<typeof readSchoolContent>>;
export type GalleryContent = Awaited<ReturnType<typeof readGalleryContent>>;
