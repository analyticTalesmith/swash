// What review-page.feature's scenarios don't pin about the one review page: a later round of options, the notes it
// counts as waiting, and what counts as a change.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeProject, projectAndWriteBoard, writeFiles } from './support';
import { html, items, options, twoPages } from './features/one-review-page';
import { project, variations } from './features/variations-on-a-part';

const manifest = (id: string, extra: object = {}) =>
  JSON.stringify({ id, stage: 'layout', medium: 'web', canvas: 'phone', ...extra });
const names = (root: string) => items(root).map((item) => item.name);

describe('the one review page', () => {
  it('has every copy it lists when the project has no tokens, with nothing to tune', async () => {
    const { 'design/tokens/color.json': _, ...untokened } = project();
    const root = makeProject({
      ...untokened,
      ...variations(),
      'design/work/pitch/index.html': html('Pitch', '<p>One slide</p>'),
      'design/work/pitch/manifest.json': JSON.stringify({
        id: 'pitch',
        stage: 'build',
        medium: 'deck',
        canvas: 'slide',
      }),
    });
    await projectAndWriteBoard(root);
    const copies = items(root).map((item) => item.copy ?? '');
    expect(copies).toContain('review/price-b.html');
    expect(copies).toContain('review/pitch.html');
    const at = (copy: string) => path.join(root, 'design/board', copy);
    expect(copies.filter((copy) => !existsSync(at(copy)))).toEqual([]);
    expect(readFileSync(at('review/price-b.html'), 'utf8')).toContain(
      '#swash-review-tune{display:none}',
    );
  });

  it('makes nothing for a project with neither tokens nor anything to show', async () => {
    const root = makeProject({
      'design/swash.json': '{}',
      'design/work/poster/index.html': html('Poster', '<p>Tonight</p>'),
      'design/work/poster/manifest.json': manifest('poster', { stage: 'build' }),
    });
    await projectAndWriteBoard(root);
    expect(existsSync(path.join(root, 'design/board'))).toBe(false);
  });

  it('shows a later round of options whose stage already has a choice', async () => {
    const root = makeProject({
      ...twoPages(),
      ...options(['old-a', 'old-b']),
      'design/work/old-a/manifest.json': manifest('old-a', { decision: 'pick-a' }),
      'design/decisions/pick-a.md':
        '---\nid: pick-a\ndate: 2026-12-23\ndecision: A.\nreasonType: preference\nconsidered: []\nfiles: [design/work/old-a/manifest.json, design/work/old-b/manifest.json]\n---\n\nThe person picked A.\n',
    });
    await projectAndWriteBoard(root);
    expect(names(root)).toEqual(['Home', 'Prices', 'Brand kit']);
    writeFiles(root, {
      'design/work/new-a/index.html': html('New', '<p data-swash-id="option-label">A · new</p>'),
      'design/work/new-a/manifest.json': manifest('new-a'),
    });
    await projectAndWriteBoard(root);
    expect(names(root)).toEqual(['A · new', 'Home', 'Prices', 'Brand kit']);
  });

  // The decision note as skills and `apply` write it: the chosen file, and each option not taken by its label.
  const picked = (files: string, considered: string) =>
    `---\nid: pick-a\ndate: 2026-12-23\ndecision: A.\nreasonType: preference\nconsidered: ${considered}\nfiles: ${files}\n---\n\nThe person picked A.\n`;
  const chosenA = {
    ...twoPages(),
    ...options(['old-a', 'old-b']),
    'design/work/old-a/manifest.json': manifest('old-a', { decision: 'pick-a' }),
  };

  it('leaves off the options a decision note lists as considered', async () => {
    const root = makeProject({
      ...chosenA,
      'design/decisions/pick-a.md': picked(
        '[design/tokens/color.json]',
        '[{option: "B · old-b", whyLost: Busy.}]',
      ),
    });
    await projectAndWriteBoard(root);
    expect(names(root)).toEqual(['Home', 'Prices', 'Brand kit']);
  });

  it('shows a later round when the earlier note names no file', async () => {
    const root = makeProject({
      ...chosenA,
      'design/decisions/pick-a.md': picked('[]', '[{option: "B · old-b", whyLost: Busy.}]'),
      'design/work/new-a/index.html': html('New', '<p data-swash-id="option-label">A · new</p>'),
      'design/work/new-a/manifest.json': manifest('new-a'),
    });
    await projectAndWriteBoard(root);
    expect(names(root)).toEqual(['A · new', 'Home', 'Prices', 'Brand kit']);
  });

  // design-revise targets this element for a note about the whole of an option.
  it('accepts a feedback record on the whole of an option', async () => {
    const root = makeProject({
      ...twoPages(),
      ...options(['one']),
      'design/work/one/index.html':
        '<!doctype html><title>One</title><body data-swash-id="whole-option"><h1>A</h1></body>',
      'design/feedback/calmer.md':
        '---\nid: calmer\ndate: 2026-12-23\nstatus: open\ntarget: { artifact: one, element: whole-option }\n---\n\n## Note\n\nCalmer.\n',
    });
    await projectAndWriteBoard(root);
    const found = items(root) as (ReturnType<typeof items>[number] & { waiting: number })[];
    expect(found[0]?.waiting).toBe(1);
  });

  it('names an unlabeled option by its title as a person reads it', async () => {
    const root = makeProject({
      'design/swash.json': '{"media":["web"]}',
      ...options(['one']),
      'design/work/one/index.html': html('Harbor &amp; Pine', '<h1>A</h1>'),
    });
    await projectAndWriteBoard(root);
    expect(names(root)).toEqual(['Harbor & Pine']);
  });

  it('counts the notes saved and not yet acted on, and shows the mark in a waiting file', async () => {
    const root = makeProject({
      ...twoPages(),
      ...options(['one', 'two']),
      'design/feedback/inbox/notes-20261223-101500.json': JSON.stringify({
        saved: '2026-12-23T10:15:00',
        choices: [{ set: 'layout', option: 'two' }],
        notes: [{ page: 'home', route: '/index.html', element: 'x', width: 390, note: 'Bigger.' }],
      }),
      'design/feedback/shorter.md':
        '---\nid: shorter\ndate: 2026-12-23\nstatus: open\ntarget: { route: /index.html, selector: h1 }\n---\n\n## Note\n\nShorter.\n',
    });
    await projectAndWriteBoard(root);
    const found = items(root) as (ReturnType<typeof items>[number] & {
      waiting: number;
      chosen?: true;
    })[];
    expect(found.map(({ key, waiting, chosen }) => [key, waiting, chosen ?? false])).toEqual([
      ['option:one', 0, false],
      ['option:two', 0, true],
      ['page:home', 2, false],
      ['page:prices', 0, false],
      ['brand-kit', 0, false],
    ]);
  });

  it('changes a page’s version when a style sheet it links changes, and not otherwise', async () => {
    const page = html('Home', '<link rel="stylesheet" href="styles.css"><h1>Hello</h1>');
    const root = makeProject({ ...twoPages(), 'index.html': page, 'styles.css': 'h1{color:red}' });
    const versions = async () => {
      await projectAndWriteBoard(root);
      return (items(root) as { version?: string }[]).slice(0, 2).map((item) => item.version);
    };
    const before = await versions();
    expect(await versions()).toEqual(before);
    writeFiles(root, { 'styles.css': 'h1{color:blue}' });
    const after = await versions();
    expect(after[0]).not.toBe(before[0]);
    expect(after[1]).toBe(before[1]);
  });
});
