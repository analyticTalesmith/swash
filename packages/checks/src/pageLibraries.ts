import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

// Swash's page scripts (the render script, the tune panel, the quick check) are compiled without culori, since the
// plugin ships only Swash's own code (ADR 0021), and a page can't import from node_modules. So culori's own browser
// build, from the installed package, goes into the page first and sets the global the scripts read. Resolved from
// this file, so a built copy finds the plugin's node_modules and the repo finds its own.
let culori: Promise<string> | undefined;

/** `script` with culori's browser build before it, as one script for a page. */
export async function withCulori(script: string): Promise<string> {
  culori ??= readFile(
    path.join(
      path.dirname(createRequire(import.meta.url).resolve('culori/package.json')),
      'bundled/culori.min.js',
    ),
    'utf8',
  );
  // The build declares `var culori`; the explicit global also holds where a tool runs the text inside a function.
  return `${await culori}\nglobalThis.culori = culori;\n${script}`;
}
