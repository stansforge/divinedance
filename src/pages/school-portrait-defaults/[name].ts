import type { APIRoute, GetStaticPaths } from 'astro';
import { resolve } from 'node:path';
import { defaultSchoolPortraits } from '../../data/school-artwork';
import { servePhotoFile } from '../../data/photo-files';

const names = new Set(Object.values(defaultSchoolPortraits));

export const getStaticPaths: GetStaticPaths = () => [...names].map((name) => ({ params: { name } }));

export const GET: APIRoute = ({ params }) => params.name && names.has(params.name)
  ? servePhotoFile(resolve('src', 'assets'), params.name)
  : new Response(null, { status: 404 });
