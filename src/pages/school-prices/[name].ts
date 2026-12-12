import type { APIRoute, GetStaticPaths } from 'astro';
import { servePhotoFile } from '../../data/photo-files';
import {
  listSchoolPricePhotos,
  schoolPricesDirectory,
} from '../../data/school-prices';

export const getStaticPaths: GetStaticPaths = async () => {
  const photos = await listSchoolPricePhotos();
  return photos.map((name) => ({ params: { name }, props: { name } }));
};

export const GET: APIRoute = ({ props: { name } }) => servePhotoFile(schoolPricesDirectory, name);
