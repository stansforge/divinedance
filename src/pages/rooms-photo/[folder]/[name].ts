import type { APIRoute, GetStaticPaths } from 'astro';
import { servePhotoFile } from '../../../data/photo-files';
import { rentalHalls } from '../../../data/rental';
import { listRoomPhotos } from '../../../data/room-photos';

export const getStaticPaths: GetStaticPaths = async () => {
  const rooms = await Promise.all(rentalHalls.map(async ({ photoFolder }) => {
    const photos = await listRoomPhotos(photoFolder);
    return photos.map(({ directory, name, slug }) => ({
      params: { folder: photoFolder, name: slug },
      props: { directory, name },
    }));
  }));
  return rooms.flat();
};

export const GET: APIRoute = ({ props: { directory, name } }) => servePhotoFile(directory, name);
