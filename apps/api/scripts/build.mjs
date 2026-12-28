// Bundles the server into one file and ships the knowledge corpus and its sources registers beside it.
import { build } from 'esbuild';
import { cpSync, existsSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  outfile: 'dist/main.js',
  sourcemap: true,
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
cpSync('../../packages/knowledge/corpus', 'dist/corpus', { recursive: true });
// loadCorpus reads the registers from the corpus folder's sibling, so dist/sources sits beside dist/corpus.
if (existsSync('../../packages/knowledge/sources'))
  cpSync('../../packages/knowledge/sources', 'dist/sources', { recursive: true });
console.log(
  `built dist/main.js and dist/corpus${existsSync('dist/sources') ? ' and dist/sources' : ''}`,
);
