import { activeSchoolPrograms } from '../data/school-content';
import { renderSitemap } from '../rendering/site-metadata';

export async function GET() {
  return new Response(renderSitemap(await activeSchoolPrograms()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
