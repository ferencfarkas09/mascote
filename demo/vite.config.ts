import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  plugins: [
    react(),
    {
      name: 'preview-picture',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'mascote.png', source: readFileSync(new URL('../docs/hero.png', import.meta.url)) });
      },
    },
  ],
  // The demo runs on the source, so changes show up right away.
  resolve: {
    alias: {
      'mascote-kit/ai': new URL('../src/ai/index.ts', import.meta.url).pathname,
      'mascote-kit/node': new URL('../src/node/index.ts', import.meta.url).pathname,
      'mascote-kit': new URL('../src/react/index.ts', import.meta.url).pathname,
    },
  },
});
