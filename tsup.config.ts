import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'tsup';
import type { Options } from 'tsup';

const shared: Options = { format: ['esm', 'cjs'], target: 'es2020', dts: true, treeshake: true, splitting: false };

export default defineConfig([
  {
    ...shared,
    entry: { index: 'src/react/index.ts' },
    external: ['react', 'react-dom'],
    minify: true,
    // Lets server components import the figure directly. Added last: bundling drops directives.
    onSuccess: async () => {
      for (const file of ['dist/index.js', 'dist/index.cjs']) {
        const code = await readFile(file, 'utf8');
        if (!code.startsWith('"use client"')) await writeFile(file, `"use client";\n${code}`);
      }
    },
  },
  { ...shared, entry: { node: 'src/node/index.ts', element: 'src/element/index.ts', ai: 'src/ai/index.ts' }, minify: true },
  { ...shared, format: ['esm'], dts: false, platform: 'node', entry: { cli: 'src/cli/index.ts' }, banner: { js: '#!/usr/bin/env node' }, minify: true },
  { ...shared, format: ['esm'], entry: { native: 'src/native/index.ts' }, external: ['react', 'react-native', 'react-native-svg'] },
]);
