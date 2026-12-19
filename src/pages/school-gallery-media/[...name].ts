import type { APIRoute, GetStaticPaths } from 'astro';
import { serveGalleryMedia } from '../../data/gallery-media';
import { readGalleryContent } from '../../data/school-content';

export const getStaticPaths: GetStaticPaths = async () => {
  const { items } = await readGalleryContent();
  const names = new Set(items.flatMap(({ src, thumbnail }) => thumbnail ? [src, thumbnail] : [src]));
  return [...names].map((name) => ({ params: { name } }));
};

export const GET: APIRoute = ({ params }) => serveGalleryMedia(params.name ?? '');
