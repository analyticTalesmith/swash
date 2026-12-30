import { defineConfig } from 'vitest/config';

const include = [
  'packages/*/test/**/*.test.ts',
  'apps/*/test/**/*.test.ts',
  'tools/test/**/*.test.ts',
];

// Files that launch a real browser. Run side by side with the rest, they compete for the CPU and push steps past
// the 5 s timeout (seen 2026-12-12 in check-themes and the retrieval eval at 2,207 tests). They run one file at a
// time in their own project instead, still in the gating suite, so no test's timeout or assertion is loosened.
const browser = [
  'packages/checks/test/features/check-themes.test.ts',
  'packages/checks/test/features/render-in-a-browser.test.ts',
  'packages/surfaces/test/features/*-in-a-browser.test.ts',
  'apps/local/test/features/*-in-a-browser.test.ts',
  'tools/test/features/check-a-design.test.ts',
  'tools/test/features/light-and-dark.test.ts',
  'tools/test/features/design-stages-run.test.ts',
  'tools/test/features/build-a-deck.test.ts',
  'tools/test/features/build-a-social-image.test.ts',
  'tools/test/features/design-explainer-run.test.ts',
  'tools/test/features/typeset-a-publication.test.ts',
  'tools/test/outline.test.ts',
  'tools/test/look-compare.test.ts',
  'tools/test/features/designs-that-move.test.ts',
  'tools/test/film.test.ts',
  'tools/test/features/site-icons-and-link-previews.test.ts',
  'tools/test/features/printed-brand-pieces.test.ts',
  'tools/test/features/design-seen-in-passing.test.ts',
  'tools/test/features/present-and-export-a-deck.test.ts',
  'packages/surfaces/test/features/variations-on-a-part.test.ts',
];

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'node', include, exclude: browser } },
      { test: { name: 'browser', include: browser, fileParallelism: false } },
    ],
  },
});
