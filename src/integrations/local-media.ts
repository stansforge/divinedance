import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Plugin } from 'vite';
import { galleryMediaPath, serveGalleryMedia } from '../data/gallery-media';
import { listPhotoFiles, servePhotoFile } from '../data/photo-files';
import { listSchoolArtwork, listSchoolPortraits, schoolArtworkDirectory, schoolPortraitDirectory } from '../data/school-artwork';
import { isSchoolImage } from '../data/school-media';
import { listRoomPhotos } from '../data/room-photos';
import { isPosterImage, posterDirectory, posterMediaPath } from '../data/school-posters';
import { listSchoolPricePhotos, schoolPricesDirectory } from '../data/school-prices';

async function findPhoto(url: string) {
  if (url.startsWith(posterMediaPath)) {
    const name = url.slice(posterMediaPath.length);
    if (isPosterImage(name) && (await listPhotoFiles(posterDirectory)).includes(name)) {
      return { directory: posterDirectory, name };
    }
    return;
  }

  const schoolImage = /^\/(school-covers|school-teachers)\/([^/]+)$/.exec(url);
  if (schoolImage && isSchoolImage(schoolImage[2])) {
    const [, folder, name] = schoolImage;
    const cover = folder === 'school-covers';
    const files = cover ? await listSchoolArtwork() : await listSchoolPortraits();
    if (files.includes(name)) return { directory: cover ? schoolArtworkDirectory : schoolPortraitDirectory, name };
    return;
  }

  const schoolPhoto = /^\/school-prices\/([^/]+)$/.exec(url);
  if (schoolPhoto) {
    let name: string;
    try {
      name = decodeURIComponent(schoolPhoto[1]);
    } catch {
      return;
    }

    if ((await listSchoolPricePhotos()).includes(name)) {
      return { directory: schoolPricesDirectory, name };
    }
    return;
  }

  const roomPhoto = /^\/rooms-photo\/(large|small)\/([^/]+)$/.exec(url);
  if (roomPhoto) {
    const [, folder, slug] = roomPhoto;
    if (folder === 'large' || folder === 'small') {
      const photos = await listRoomPhotos(folder);
      return photos.find((photo) => photo.slug === slug);
    }
  }
}

export const localMedia: Plugin = {
  name: 'divinedance-local-media',
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const url = request.url?.split('?', 1)[0] ?? '';
      const isGalleryMedia = url.startsWith(galleryMediaPath);
      if ((!isGalleryMedia && !url.startsWith(posterMediaPath) && !url.startsWith('/school-prices/') && !url.startsWith('/rooms-photo/') && !url.startsWith('/school-covers/') && !url.startsWith('/school-teachers/'))
        || (request.method !== 'GET' && request.method !== 'HEAD')) {
        return next();
      }

      try {
        if (isGalleryMedia) {
          const result = await serveGalleryMedia(url.slice(galleryMediaPath.length), request.method, request.headers.range);
          response.statusCode = result.status;
          result.headers.forEach((value, name) => response.setHeader(name, value));
          if (result.body) {
            await pipeline(Readable.fromWeb(result.body as Parameters<typeof Readable.fromWeb>[0]), response);
          } else {
            response.end();
          }
          return;
        }

        const photo = await findPhoto(url);
        const result = photo ? await servePhotoFile(photo.directory, photo.name) : new Response(null, { status: 404 });
        response.statusCode = result.status;
        result.headers.forEach((value, name) => response.setHeader(name, value));
        response.end(request.method === 'HEAD' ? undefined : Buffer.from(await result.arrayBuffer()));
      } catch (error) {
        if (!response.destroyed) next(error);
      }
    });
  },
};
