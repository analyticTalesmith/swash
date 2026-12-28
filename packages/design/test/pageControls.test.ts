// The sliders a page declares (design/work/<page>/controls.json): data that reaches a page's CSS, so what it may hold is
// a list, and a file outside it is refused whole.
import { describe, expect, it } from 'vitest';
import { PageControls } from '../src';
import { makeProject, validate } from './support';

const change = {
  part: 'h1',
  set: 'font-size',
  as: 'size',
  to: ['1rem', null, 'clamp(2rem, 5vw, 4rem)'],
};
const control = {
  id: 'headline',
  says: 'How big the headline is',
  levels: ['Small', 'As it was', 'Big'],
  start: 1,
  changes: [change],
};
const file = (controls: unknown[] = [control], combinations: unknown[] = [{ headline: 2 }]) => ({
  page: 'home',
  controls,
  combinations,
});
const taken = (data: unknown) => PageControls.safeParse(data).success;
const withChange = (over: Record<string, unknown>) =>
  file([{ ...control, changes: [{ ...change, ...over }] }]);

describe('the sliders a page declares', () => {
  it.each([
    ['a size', {}],
    [
      'a color from the system',
      { set: 'color', as: 'color', to: ['var(--color-ink)', null, 'oklch(0.5 0.1 80 / 50%)'] },
    ],
    [
      "one of the page's variables",
      { part: ':root', set: '--radius-card', to: ['0rem', null, '2rem'] },
    ],
    [
      'a layout on a wide screen',
      { set: 'grid-row', as: 'switch', from: '48rem', to: [null, null, '1 / span 2'] },
    ],
    ['a marked part', { part: '[data-swash-id="kit"] > p:nth-of-type(2)' }],
  ])('may set %s', (_what, over) => {
    expect(taken(withChange(over))).toBe(true);
  });

  it.each([
    ['an address', 'url(https://example.com/x.png)'],
    ['an address in capitals', 'URL(x)'],
    ['a picture set', 'image-set(x 1x)'],
    ['a second declaration', '1rem; background: red'],
    ['the end of the rule', '1rem } body { color: red'],
    ['an at-rule', '@import x'],
    ['an escape', '\\75rl(x)'],
    ['a comment', '1rem /* x */'],
    ['a string', '"x"'],
    ['a priority', '1rem !important'],
    ['a page attribute', 'attr(href)'],
    ['nothing', ' '],
  ])('may not give a value that holds %s', (_what, value) => {
    expect(taken(withChange({ to: [value, null, '2rem'] }))).toBe(false);
  });

  it.each([
    ['a property that loads', { set: 'background-image', as: 'switch' }],
    ['a property that hides over others', { set: 'position', as: 'switch' }],
    ['a color blended as a size', { set: 'color', as: 'size' }],
    ['a rule in the part', { part: 'h1 { } body' }],
    ['the review panel', { part: '#swash-review' }],
    ['a condition that is not a width', { from: '1rem) { } @import x' }],
    ['a value for each level but one', { to: ['1rem', null] }],
    ['something at its start', { to: ['1rem', '2rem', '3rem'] }],
    ['a field nobody knows', { script: 'x' }],
  ])('may not set %s', (_what, over) => {
    expect(taken(withChange(over))).toBe(false);
  });

  it('has choices that only switch, and two sliders never set the same thing', () => {
    const { levels: choices, ...rest } = control;
    expect(taken(file([{ ...rest, choices }]))).toBe(false);
    expect(taken(file([{ ...rest, choices, changes: [{ ...change, as: 'switch' }] }]))).toBe(true);
    expect(taken(file([control, { ...control, id: 'again' }]))).toBe(false);
  });

  it.each([
    ['none', []],
    ['the page as it is', [{ headline: 1 }]],
    ['the same twice', [{ headline: 2 }, { headline: 2 }]],
    ['a level it does not have', [{ headline: 3 }]],
    ['a slider that is not there', [{ other: 1 }]],
  ])('offers combinations, but not %s', (_what, combinations) => {
    expect(taken(file(undefined, combinations))).toBe(false);
  });

  it('belongs to a listed page, in the folder of its name', async () => {
    const problems = async (folder: string, listed: string) => {
      const settings = {
        media: ['web'],
        pages: [{ id: listed, title: 'Home', file: 'index.html' }],
      };
      const result = await validate(
        makeProject({
          'index.html': '<h1>Home</h1>',
          'design/swash.json': JSON.stringify(settings),
          [`design/work/${folder}/controls.json`]: JSON.stringify(file()),
        }),
      );
      return result.valid ? [] : result.problems.map(({ message }) => message);
    };
    expect(await problems('home', 'home')).toEqual([]);
    expect(await problems('house', 'home')).toEqual(['must be "house", the folder it is in']);
    expect(await problems('home', 'pricing')).toEqual([
      '"home" is not a page listed in design/swash.json',
    ]);
  });
});
