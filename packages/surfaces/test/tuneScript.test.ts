// surfaces-module (review finding 1): after a save, the tune panel names the tool that refreshes the board. Prism's
// `prism project` wrote the board; in Swash it writes only the CSS, so following that would leave the pages stale.
import { expect, it } from 'vitest';
import { tuneScript } from '../src/assets';

it('tells the person to run the board tool after a save', async () => {
  const script = await tuneScript();
  expect(script).not.toContain('run prism project to refresh the board');
  expect(script).toContain('run the board tool to refresh the board');
});
