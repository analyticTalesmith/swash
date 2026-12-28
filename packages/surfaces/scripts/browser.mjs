// Builds the surfaces module's page script (from ../prism scripts/build-browser.mjs at e84c223): the tune panel,
// which the board tool writes inline into the brand kit, tune and review pages, after culori. apps/local's build
// writes it to plugin/dist/swash-tune.js, beside the server that reads it.
import { build } from 'esbuild';
import path from 'node:path';
import { culoriFromThePage } from '../../checks/scripts/browser.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');

/** Bundles src/browser/tune.ts into one classic script, without culori: its text and the files it took in. */
export async function tuneBuild() {
  const result = await build({
    absWorkingDir: REPO,
    entryPoints: ['packages/surfaces/src/browser/tune.ts'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    write: false,
    metafile: true,
    logLevel: 'warning',
    plugins: [culoriFromThePage],
  });
  return { text: result.outputFiles[0].text, inputs: Object.keys(result.metafile.inputs) };
}

/** The tune panel's script, without culori (the server puts culori in the page first). */
export async function bundleTune() {
  return (await tuneBuild()).text;
}
