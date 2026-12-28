// Compiles the plugin's code (ADR 0015, 0021): the local server, plugin/dist/swash-local.js; the deck export's
// PowerPoint writer, plugin/dist/deck-pptx.js (ADR 0018); the helper that puts culori before a page script,
// plugin/dist/page-libraries.js; the film player that export-video.mjs puts in a page, plugin/dist/film.js; and the page scripts, plugin/dist/swash-tune.js and plugin/scripts/design-check.js.
// Only Swash's own code goes in: every outside package is left out and imported at run time from the plugin's
// node_modules, which Claude Code installs from plugin/package.json. With --check, builds in memory and fails if a
// committed file differs (part of npm run check).
import { build } from 'esbuild';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
// Node strips the types from this one file; it imports only node built-ins, yaml and zod.
import { loadCorpus } from '../../../packages/knowledge/src/corpus.ts';
import { FILM_SCRIPT } from '../../../packages/design/src/film/filmScript.ts';
import { browserBuild, DESIGN_CHECK } from '../../../packages/checks/scripts/browser.mjs';
import { tuneBuild } from '../../../packages/surfaces/scripts/browser.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const RULES = path.join(REPO, 'packages/design/rules');
const BOARD_ASSETS = path.join(REPO, 'packages/surfaces/assets');

// A bare import that is not one of Swash's own packages is an outside package: left as an import, for Node to
// resolve from the plugin's node_modules. Swash's packages are compiled in, so the plugin needs no workspaces.
const outsidePackages = {
  name: 'outside-packages',
  setup(build) {
    build.onResolve({ filter: /^[^./]/ }, (args) =>
      args.path.startsWith('@swash/') ? undefined : { path: args.path, external: true },
    );
  },
};

const NODE = {
  absWorkingDir: REPO,
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  write: false,
  metafile: true,
  logLevel: 'warning',
  plugins: [outsidePackages],
};

/** One built file: where it goes, its text, and every source file it took in. */
const output = (file, result, extra = []) => ({
  file,
  text: result.outputFiles[0].text,
  inputs: [...Object.keys(result.metafile.inputs), ...extra],
});

/** Builds every file the plugin ships from this repo, in memory. */
export async function buildPlugin() {
  const render = await browserBuild('render');
  const server = await build({
    ...NODE,
    entryPoints: ['apps/local/src/main.ts'],
    outfile: 'plugin/dist/swash-local.js',
    define: {
      // The knowledge corpus goes inside the file, so the plugin needs no corpus folder (packages/knowledge).
      // The package's own corpus, never KNOWLEDGE_DIR, so every machine builds the same file.
      SWASH_CORPUS: JSON.stringify(
        JSON.stringify(loadCorpus(path.join(REPO, 'packages/knowledge/corpus'))),
      ),
      // The checks module's render script, injected into each page a render plan names (packages/checks).
      SWASH_RENDER_SCRIPT: JSON.stringify(render.text),
      // The board's review panel and the tune panel's style, as { name: text } (packages/surfaces).
      SWASH_BOARD_ASSETS: JSON.stringify(
        JSON.stringify(
          Object.fromEntries(
            readdirSync(BOARD_ASSETS)
              .sort()
              .map((name) => [name, readFileSync(path.join(BOARD_ASSETS, name), 'utf8')]),
          ),
        ),
      ),
      // The shipped rule records go inside too, as their YAML texts; the design module parses them (packages/design).
      SWASH_RULES: JSON.stringify(
        JSON.stringify(
          readdirSync(RULES)
            .filter((name) => name.endsWith('.yaml'))
            .sort()
            .map((name) => ({ file: name, text: readFileSync(path.join(RULES, name), 'utf8') })),
        ),
      ),
    },
  });
  const deck = await build({
    ...NODE,
    entryPoints: ['apps/local/src/deck-pptx.ts'],
    outfile: 'plugin/dist/deck-pptx.js',
  });
  // A build script may name another package's source file (modules.md, D11): the helper alone, for the quick
  // check's script, without the rest of the checks module.
  const libraries = await build({
    ...NODE,
    entryPoints: ['packages/checks/src/pageLibraries.ts'],
    outfile: 'plugin/dist/page-libraries.js',
  });
  const tune = await tuneBuild();
  const quick = await browserBuild('design-check');
  return [
    output('plugin/dist/swash-local.js', server, render.inputs),
    output('plugin/dist/deck-pptx.js', deck),
    output('plugin/dist/page-libraries.js', libraries),
    {
      file: 'plugin/dist/film.js',
      text: `// Built from packages/design/src/film/filmScript.ts by npm run build:local; do not edit it by hand.\nexport const film = ${JSON.stringify(FILM_SCRIPT)};\n`,
      inputs: ['packages/design/src/film/filmScript.ts'],
    },
    { file: 'plugin/dist/swash-tune.js', ...tune },
    { file: DESIGN_CHECK, ...quick },
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checking = process.argv.includes('--check');
  for (const { file, text } of await buildPlugin()) {
    const full = path.join(REPO, file);
    if (!checking) {
      writeFileSync(full, text);
      console.log(`built ${file}`);
    } else if (!existsSync(full) || readFileSync(full, 'utf8') !== text) {
      console.error(`${file} is stale: run npm run build:local and commit it.`);
      process.exit(1);
    } else console.log(`${file} is current`);
  }
}
