import { defineConfig } from 'tsup';

export default defineConfig({
  entry: [
    'src/server.ts',
    'src/workers.ts',
    'src/search/reindex.ts',
    'src/search/eval.ts',
    'src/seed/seed-products.ts',
    'src/seed/seed-traffic.ts',
    'src/ai/ai.check.ts',
    'src/bootstrap/self-check.ts'
  ],
  format: ['esm'],
  target: 'node22',
  sourcemap: true,
  clean: true,
  dts: false,
  splitting: false
});
