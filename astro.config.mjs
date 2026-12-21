import { mkdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import { siteUrl } from './src/config/site.ts';
import { roomPhotoDirectory } from './src/data/room-photos.ts';
import { localMedia } from './src/integrations/local-media.ts';

for (const directory of [roomPhotoDirectory('large'), roomPhotoDirectory('small')]) {
  mkdirSync(directory, { recursive: true });
}

export default defineConfig({
  site: siteUrl,
  output: 'static',
  build: {
    format: 'directory',
  },
  server: {
    host: '127.0.0.1',
    port: 4321,
  },
  vite: {
    plugins: [localMedia],
  },
  devToolbar: {
    enabled: false,
  },
});
