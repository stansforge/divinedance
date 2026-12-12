import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const imageMimeTypes: Readonly<Record<string, string>> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function listPhotoFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });

  return entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.')
      && Object.hasOwn(imageMimeTypes, extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort();
}

export async function servePhotoFile(directory: string, name: string): Promise<Response> {
  const photo = await readFile(join(directory, name)).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!photo) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(photo), {
    headers: {
      'Content-Type': imageMimeTypes[extname(name).toLowerCase()],
      'Cache-Control': 'no-cache',
    },
  });
}
