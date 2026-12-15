import { sitePages, siteUrl } from '../config/site';

export function GET() {
  const entries = Object.values(sitePages).map(({ path }) => `  <url><loc>${siteUrl}${path}</loc></url>`);

  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n'), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
