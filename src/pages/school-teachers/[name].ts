import type { APIRoute, GetStaticPaths } from 'astro';
import { listSchoolPortraits, schoolPortraitDirectory } from '../../data/school-artwork';
import { servePhotoFile } from '../../data/photo-files';

export const getStaticPaths: GetStaticPaths = async () =>
  (await listSchoolPortraits()).map((name) => ({ params: { name } }));

export const GET: APIRoute = async ({ params }) => params.name && (await listSchoolPortraits()).includes(params.name)
  ? servePhotoFile(schoolPortraitDirectory, params.name)
  : new Response(null, { status: 404 });
