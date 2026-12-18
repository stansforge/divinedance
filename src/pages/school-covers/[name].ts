import type { APIRoute, GetStaticPaths } from 'astro';
import { servePhotoFile } from '../../data/photo-files';
import { listSchoolArtwork, schoolArtworkDirectory } from '../../data/school-artwork';

export const getStaticPaths: GetStaticPaths = async () => {
  const photos = await listSchoolArtwork();
  return photos.map((name) => ({ params: { name }, props: { name } }));
};

export const GET: APIRoute = ({ props: { name } }) => servePhotoFile(schoolArtworkDirectory, name);
