import type { Plugin } from 'vite';
import { servePhotoFile } from '../data/photo-files';
import { listSchoolArtwork, schoolArtworkDirectory } from '../data/school-artwork';
import { listRoomPhotos } from '../data/room-photos';
import { listSchoolPricePhotos, schoolPricesDirectory } from '../data/school-prices';

async function findPhoto(url: string) {
  const artwork = /^\/school-covers\/([a-z0-9-]+\.webp)$/.exec(url);
  if (artwork) {
    const name = artwork[1];
    if ((await listSchoolArtwork()).includes(name)) return { directory: schoolArtworkDirectory, name };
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
      if ((!url.startsWith('/school-prices/') && !url.startsWith('/rooms-photo/') && !url.startsWith('/school-covers/'))
        || (request.method !== 'GET' && request.method !== 'HEAD')) {
        return next();
      }

      try {
        const photo = await findPhoto(url);
        const result = photo ? await servePhotoFile(photo.directory, photo.name) : new Response(null, { status: 404 });
        response.statusCode = result.status;
        result.headers.forEach((value, name) => response.setHeader(name, value));
        response.end(request.method === 'HEAD' ? undefined : Buffer.from(await result.arrayBuffer()));
      } catch (error) {
        next(error);
      }
    });
  },
};
