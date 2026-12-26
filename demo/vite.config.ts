import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  plugins: [react()],
  // The demo runs on the source, so changes show up right away.
  resolve: { alias: { mascote: new URL('../src/react/index.ts', import.meta.url).pathname } },
});
