import { chmod, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { listRentalHalls } from '../data/rental';
import { readGalleryContent, readSchoolContent } from '../data/school-content';
import { listSchoolPosters } from '../data/school-posters';
import { schoolPrograms } from '../data/school';
import { renderSchoolGallery } from '../rendering/gallery';
import { replaceSection } from '../rendering/html';
import { renderSchoolPosters } from '../rendering/posters';
import { renderRentalHalls, renderRentalTariffColumns } from '../rendering/rental';
import { renderSchoolOverview, renderSchoolProgram } from '../rendering/school';
import { renderPageMetadata, renderSitemap } from '../rendering/site-metadata';

const siteRoot = resolve(process.env.DIVINEDANCE_SITE_ROOT ?? '/srv/divinedance');
const runtime = resolve(process.env.DIVINEDANCE_SCHOOL_RUNTIME ?? '/run/divinedance/school');
const roomPhotosRoot = resolve(process.env.DIVINEDANCE_ROOM_PHOTOS_DIR ?? '/var/www-media/rooms-photo');
const [schoolTemplate, programTemplate, galleryTemplate, postersTemplate, rentTemplate] = await Promise.all([
  'school/index.html', `school/${schoolPrograms[0].id}/index.html`, 'gallery/index.html', 'posters/index.html', 'rent/index.html',
].map((path) => readFile(join(siteRoot, path), 'utf8')));

function templateSocialImage(template: string) {
  const image = /<meta property="og:image" content="([^"]+)"/.exec(template)?.[1];
  if (!image) throw new Error('Missing social image in the Astro template');
  return image;
}

const socialImage = templateSocialImage(programTemplate);

let previous = new Map<string, string>();

async function refresh() {
  const school = await readSchoolContent();
  const [gallery, posters, halls] = await Promise.all([
    readGalleryContent(school.programs), listSchoolPosters(), listRentalHalls(roomPhotosRoot),
  ]);
  const rent = replaceSection(rentTemplate, 'rent-halls', renderRentalHalls(halls, 'public'));
  const generate = (template: string, body: string, metadata?: string) => {
    const page = replaceSection(template, 'school-body', body);
    return metadata ? replaceSection(page, 'metadata', metadata) : page;
  };

  const pages = new Map([
    ['school/index.html', generate(schoolTemplate, renderSchoolOverview(school), renderPageMetadata('school', socialImage, school.programs))],
    ['gallery/index.html', generate(galleryTemplate, renderSchoolGallery(gallery))],
    ['posters/index.html', generate(postersTemplate, renderSchoolPosters(posters),
      renderPageMetadata('posters', socialImage, undefined, posters.length === 0))],
    ['rent/index.html', replaceSection(rent, 'rent-tariff-columns', renderRentalTariffColumns(halls))],
    ['sitemap.xml', renderSitemap(school.programs, posters.length > 0)],
  ]);
  for (const program of school.programs) {
    pages.set(`school/${program.id}/index.html`, generate(programTemplate, renderSchoolProgram(program, school),
      renderPageMetadata(program, socialImage)));
  }
  if (pages.size === previous.size && [...pages].every(([path, page]) => page === previous.get(path))) return;

  const snapshot = await mkdtemp(join(runtime, 'pages-'));
  const link = join(runtime, '.current-' + basename(snapshot));
  try {
    await Promise.all([...pages].map(async ([name, page]) => {
      const file = join(snapshot, name);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, page);
    }));
    // Nginx workers use a different user, and mkdtemp creates the directory with mode 0700.
    await chmod(snapshot, 0o755);
    await symlink(basename(snapshot), link);
    await rename(link, join(runtime, 'current'));
  } catch (error) {
    await rm(link, { force: true });
    await rm(snapshot, { recursive: true, force: true });
    throw error;
  }

  previous = pages;
  // Keep old snapshots long enough for readers already opening files through an earlier link.
  const entries = await readdir(runtime, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^pages-[A-Za-z0-9]+$/.test(entry.name) || entry.name === basename(snapshot)) continue;
    const directory = join(runtime, entry.name);
    if (Date.now() - (await stat(directory)).mtimeMs > 60_000) {
      await rm(directory, { recursive: true, force: true });
    }
  }
}

await mkdir(runtime, { recursive: true });
await refresh();

let lastError = '';
while (true) {
  await setTimeout(3000);
  try {
    await refresh();
    lastError = '';
  } catch (error) {
    const message = String(error);
    if (message !== lastError) console.error('School content refresh failed:', message);
    lastError = message;
  }
}
