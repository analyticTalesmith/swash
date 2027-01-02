import { expect, test } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { checkDeclared } from '../plugin-check/deps.mjs';

test('refuses npm overrides, with which Claude Code installs none of the packages', () => {
  const manifest = { dependencies: {}, overrides: { 'image-size': '2.0.4' } };
  expect(checkDeclared({}, manifest, {})).toEqual([expect.stringMatching(/overrides.*image-size/)]);
});
