// What the review page saves, from disk or connected, and what it must still refuse.
import { describe, expect, it } from 'vitest';
import { BoardInbox } from '../src';

const saved = (note: Record<string, unknown>) =>
  BoardInbox.safeParse({
    saved: '2026-12-23T10:00:00',
    choices: [],
    notes: [{ width: 1280, note: 'Calmer.', ...note }],
  }).success;

describe('a note on the whole of something', () => {
  it.each([
    ['a listed page', { page: 'home', route: '/' }],
    ['an option', { artifact: 'layout-a' }],
    ['the brand kit', { brandKit: true }],
    ['a component', { page: 'price-card', route: '/design/components/price-card.html' }],
  ])('is taken on %s', (_on, note) => {
    expect(saved(note)).toBe(true);
  });

  it.each([
    ['neither words nor a target', { note: ' ' }],
    ['no target', {}],
    ['a page with no route', { page: 'home' }],
    ['no words', { page: 'home', route: '/', note: ' ' }],
    ['words in no part', { page: 'home', route: '/', quote: 'Refill' }],
    ['a box in no part', { brandKit: true, area: { x: 0, y: 0, width: 10, height: 10 } }],
    [
      'neither words nor a part, asking for other ways',
      { brandKit: true, note: '', request: { kind: 'other-ways', count: 3 } },
    ],
  ])('is refused with %s', (_what, note) => {
    expect(saved(note)).toBe(false);
  });
});

describe('a request for sliders', () => {
  const asks = (about: Record<string, unknown>, request: Record<string, unknown> = {}) =>
    saved({
      note: '',
      ...about,
      request: { kind: 'sliders', named: ['calm to loud'], ideas: 2, levels: 3, ...request },
    });
  const home = { page: 'home', route: '/' };

  it('is taken on a page or a part of it, by name, for ideas or both', () => {
    expect(asks(home)).toBe(true);
    expect(asks({ ...home, element: 'headline', selector: 'body > h1' })).toBe(true);
    expect(asks(home, { named: [] })).toBe(true);
    expect(asks(home, { ideas: 0, levels: 7 })).toBe(true);
  });

  it.each([
    ['nothing asked for', home, { named: [], ideas: 0 }],
    ['more than eight', home, { ideas: 8 }],
    ['one level', home, { levels: 1 }],
    ['eight levels', home, { levels: 8 }],
    ['no page', { brandKit: true }, {}],
  ])('is refused with %s', (_what, about, request) => {
    expect(asks(about, request)).toBe(false);
  });
});

describe('where the sliders were', () => {
  const big = {
    id: 'headline-size',
    says: 'How big the headline is',
    at: 2,
    level: 'Big',
    made: '0123456789ab',
  };
  const home = { page: 'home', route: '/' };
  const real = { request: { kind: 'make-real' }, sliders: [big] };

  it('is taken with a note, and with a request to make that version real', () => {
    expect(saved({ ...home, sliders: [{ ...big, at: 1.35 }] })).toBe(true);
    expect(saved({ ...home, ...real })).toBe(true);
  });

  it.each([
    ['no sliders', { ...home, request: { kind: 'make-real' } }],
    ['no words', { ...home, ...real, note: '' }],
    ['one part only', { ...home, ...real, element: 'headline' }],
    ['no page', { brandKit: true, sliders: [big] }],
    ['the same slider twice', { ...home, ...real, sliders: [big, big] }],
    ['a place off the end of any slider', { ...home, sliders: [{ ...big, at: 7 }] }],
    ['a place that is not a number', { ...home, sliders: [{ ...big, at: '2' }] }],
    ['a value beside the place', { ...home, sliders: [{ ...big, set: 'color' }] }],
  ])('is refused with %s', (_what, note) => {
    expect(saved(note)).toBe(false);
  });
});
