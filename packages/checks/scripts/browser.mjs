// Builds the checks module's browser scripts (from ../prism scripts/build-browser.mjs at e84c223):
// - `render`: the script a render plan injects into each page; `verify` runs the plan's detectors with it.
// - `design-check`: plugin/scripts/design-check.js, the quick check Claude pastes into its browser, after culori
//   (plugin/scripts/design-check.mjs joins the two). Its value is the report, so the bundle ends with an expression
//   that runs it.
// apps/local/scripts/build.mjs writes design-check, or with --check fails if the committed file differs.
import { build } from 'esbuild';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const REPO = path.resolve(import.meta.dirname, '../../..');
const SOURCE = path.join(REPO, 'packages/checks/src/browser');
const RULES = path.join(REPO, 'packages/design/rules');
const MEDIA = path.join(REPO, 'packages/knowledge/corpus/media');
export const DESIGN_CHECK = 'plugin/scripts/design-check.js';

// The shipped rules the quick check runs, read from their records so the check and verify share one set of
// numbers. The quick check runs no tells: those are habits that need a stated reason, which a page can't give.
const QUICK_RULES = [
  'text-size-relative',
  'text-contrast-minimum',
  'non-text-contrast-minimum',
  'touch-target-minimum',
  'line-length-maximum',
  'content-fits',
  'fits-the-canvas',
  'talk-text-minimum',
  'thumbnail-text-minimum',
  'words-hold-on-paper',
  'folds-stay-whole',
  'figure-key-matches-marks',
  'figure-labels-clear',
  'figure-connectors-clear',
  'figure-values-match-data',
];

// The fixed canvases of every medium (a slide, a social image), read from the medium entries as the render plan reads
// them, so the quick check knows which viewport sizes must contain their content.
function fixedCanvases() {
  return readdirSync(MEDIA)
    .filter((name) => name.endsWith('.md'))
    .flatMap((name) => {
      const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(
        readFileSync(path.join(MEDIA, name), 'utf8'),
      );
      const canvases = (front ? parse(front[1]).canvases : []) ?? [];
      return canvases
        .filter((c) => c.fixed && c.height)
        .map((c) => ({ width: c.width, height: c.height }));
    });
}

function quickRules() {
  const records = readdirSync(RULES)
    .filter((name) => name.endsWith('.yaml'))
    .map((name) => parse(readFileSync(path.join(RULES, name), 'utf8')));
  return Object.fromEntries(
    QUICK_RULES.map((id) => {
      const record = records.find((r) => r.id === id);
      if (!record) throw new Error(`No shipped rule "${id}" in packages/design/rules.`);
      return [
        id,
        {
          params:
            id === 'fits-the-canvas'
              ? { ...record.params, canvases: fixedCanvases() }
              : record.params,
          detectors: record.detectors.filter((d) => d.kind === 'rendered'),
        },
      ];
    }),
  );
}

const HEADER = `// design-check: a quick check of a rendered page, run in Claude's browser, never in Node and never on the server
// (a design is the user's content, ADR 0009). Paste the whole file into the browser's JavaScript tool on the open
// page at each width, after culori's browser build (scripts/design-check.mjs writes the two as one script); its
// value is the report: { width, findings, unverified, omitted }. Each finding names the
// rule, the element (a CSS selector), what was observed, and a fix. Any finding means the page is not done, except
// corner-fit, which is advice.
// \`unverified\` lists elements the check could not judge (text on an image, gradient or translucent layer): look at
// those by eye.
//
// Built from packages/checks (src/browser/designCheck.ts and the render detectors) by
// packages/checks/scripts/browser.mjs; do not edit it by hand. Rebuild with npm run build:local.
`;

// A page can't import from node_modules, and the plugin ships only Swash's own code (ADR 0021). So a page script
// leaves culori out and reads it from the global that culori's own browser build sets, which goes into the page
// first (withCulori in src/pageLibraries.ts).
export const culoriFromThePage = {
  name: 'culori-from-the-page',
  setup(build) {
    build.onResolve({ filter: /^culori(\/fn)?$/ }, (args) => ({
      path: args.path,
      namespace: 'page',
    }));
    build.onLoad({ filter: /.*/, namespace: 'page' }, () => ({
      contents: 'module.exports = globalThis.culori;',
      loader: 'js',
    }));
  },
};

/** Bundles one browser entry of packages/checks/src/browser into a script: its text and the files it took in. */
export async function browserBuild(name) {
  const quick = name === 'design-check';
  const result = await build({
    absWorkingDir: REPO,
    entryPoints: [path.join(SOURCE, quick ? 'designCheck.ts' : 'entry.ts')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: !quick,
    write: false,
    metafile: true,
    logLevel: 'warning',
    plugins: [culoriFromThePage],
    ...(quick
      ? {
          globalName: '__swashDesignCheck',
          define: { SWASH_QUICK_RULES: JSON.stringify(quickRules()) },
          banner: { js: HEADER },
          footer: { js: '__swashDesignCheck.designCheck();' },
        }
      : {}),
  });
  return { text: result.outputFiles[0].text, inputs: Object.keys(result.metafile.inputs) };
}

/** The text of one browser entry's script, without culori (see culoriFromThePage). */
export async function bundleBrowser(name) {
  return (await browserBuild(name)).text;
}
