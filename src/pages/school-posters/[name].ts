import type { APIRoute, GetStaticPaths } from 'astro';
import { servePhotoFile } from '../../data/photo-files';
import { listSchoolPosters, posterDirectory } from '../../data/school-posters';

export const getStaticPaths: GetStaticPaths = async () => {
  const posters = await listSchoolPosters();
  const images = new Set(posters.flatMap(({ image }) => image ? [image] : []));
  return [...images].map((name) => ({ params: { name }, props: { name } }));
};

export const GET: APIRoute = ({ props: { name } }) => servePhotoFile(posterDirectory, name);
