import { build } from 'vite';

await build({
  configFile: false,
  build: {
    ssr: 'src/runtime/school-runtime.ts',
    outDir: '.astro/school-runtime',
    emptyOutDir: true,
    rolldownOptions: {
      output: { entryFileNames: 'school-runtime.mjs' },
    },
  },
});
