import type { APIRoute, GetStaticPaths } from 'astro';
import { servePhotoFile } from '../../../data/photo-files';
import { listRentalHalls } from '../../../data/rental';
import { roomPhotoDirectory, roomPhotoSlug } from '../../../data/room-photos';

export const getStaticPaths: GetStaticPaths = async () => {
  const halls = await listRentalHalls();
  return (halls ?? []).flatMap(({ folder, photos }) => photos.map(({ file }) => ({
    params: { folder, name: roomPhotoSlug(file) },
    props: { directory: roomPhotoDirectory(folder), name: file },
  })));
};

export const GET: APIRoute = ({ props: { directory, name } }) => servePhotoFile(directory, name);
