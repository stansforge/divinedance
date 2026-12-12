import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import {
  listSchoolPricePhotos,
  schoolPriceMimeTypes,
  schoolPricesDirectory,
} from '../../data/school-prices';

export const getStaticPaths: GetStaticPaths = async () => {
  const photos = await listSchoolPricePhotos();
  return photos.map((name) => ({ params: { name }, props: { name } }));
};

export const GET: APIRoute = async ({ props: { name } }) => {
  const photo = await readFile(join(schoolPricesDirectory, name)).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!photo) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(photo), {
    headers: {
      'Content-Type': schoolPriceMimeTypes[extname(name).toLowerCase()],
      'Cache-Control': 'no-cache',
    },
  });
};
