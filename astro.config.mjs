import { mkdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';

mkdirSync('school_prices', { recursive: true });
mkdirSync('rooms_photo/large', { recursive: true });
mkdirSync('rooms_photo/small', { recursive: true });

export default defineConfig({
  output: 'static',
  build: {
    format: 'directory',
  },
  server: {
    host: '127.0.0.1',
    port: 4321,
  },
  devToolbar: {
    enabled: false,
  },
});
