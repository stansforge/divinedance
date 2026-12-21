import { schoolProgramMetadata, sitePages, siteUrl, type SitePage } from '../config/site';
import { schoolProgramPath, type SchoolProgram } from '../data/school';
import { structuredData } from '../data/structured-data';
import { html } from './html';

export function renderPageMetadata(page: SitePage | SchoolProgram, image: string, programs?: readonly SchoolProgram[], noindex = false) {
  const { path, title, description } = typeof page === 'string' ? sitePages[page] : schoolProgramMetadata(page);
  const canonical = new URL(path, siteUrl).href;
  const schema = JSON.stringify(structuredData(page, image, programs)).replaceAll('<', '\\u003c');

  return `<meta name="description" content="${html(description)}">
<link rel="canonical" href="${html(canonical)}">
<meta property="og:title" content="${html(title)}">
<meta property="og:description" content="${html(description)}">
<meta property="og:url" content="${html(canonical)}">
<title>${html(title)}</title>
${noindex ? '<meta name="robots" content="noindex">' : ''}
<script type="application/ld+json">${schema}</script>`;
}

export function renderSitemap(programs: readonly SchoolProgram[], hasPosters: boolean) {
  const publicPages = Object.values(sitePages).filter(({ path }) => hasPosters || path !== sitePages.posters.path);
  const paths = [...publicPages.map(({ path }) => path), ...programs.map(({ id }) => schoolProgramPath(id))];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}
