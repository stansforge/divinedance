import { activeSchoolPrograms } from '../data/school-content';
import { listSchoolPosters } from '../data/school-posters';
import { renderSitemap } from '../rendering/site-metadata';

export async function GET() {
  const [programs, posters] = await Promise.all([activeSchoolPrograms(), listSchoolPosters()]);
  return new Response(renderSitemap(programs, posters.length > 0), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
