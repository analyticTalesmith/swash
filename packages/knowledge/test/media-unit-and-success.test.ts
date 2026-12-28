// Card media-say-what-success-is: the @unit and @integration scenarios. The judgment scenarios (the
// @acceptance ones) are read by the owner from samples, not asserted here.
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { knowledgeTools, loadCorpus } from '../src';

const entries = loadCorpus(path.resolve(import.meta.dirname, '../corpus'));
const media = entries.filter((e) => e.kind === 'medium');
const [search, get] = knowledgeTools(entries);

/** The text of a "## Unit and success" section, up to the next "##" heading. */
function unitAndSuccess(body: string): string | undefined {
  return body.split(/^## +/m).find((s) => /^Unit and success\r?\n/.test(s));
}

describe('says-what-success-is-for-each-medium', () => {
  const MEDIA = [
    'app',
    'deck',
    'document',
    'email-image',
    'explainer-image',
    'logo',
    'poster',
    'printed-piece',
    'publication',
    'site-identity',
    'social-image',
    'video',
    'web',
    'web-app',
  ];

  it('has every medium', () => {
    expect(media.map((e) => e.id).sort()).toEqual(MEDIA);
  });

  it.each(MEDIA)('%s names its unit, success and failure, each with an example', (id) => {
    const section = unitAndSuccess(media.find((e) => e.id === id)?.body ?? '');
    expect(section, `${id} has a "Unit and success" section`).toBeDefined();
    expect(section).toMatch(/\*\*Unit:\*\*/);
    expect(section).toMatch(/\*\*Success:\*\*/);
    expect(section).toMatch(/\*\*Fails when:\*\*/);
    // One example of each: "Example" opens a sentence inside the Success and the Fails-when paragraphs.
    const [, success = '', fails = ''] = section!.split(/\*\*Success:\*\*|\*\*Fails when:\*\*/);
    expect(success, `${id} success example`).toMatch(/Example:/);
    expect(fails, `${id} failure example`).toMatch(/Example:/);
    expect(section, `${id} points to the core`).toMatch(/design-thinking core/);
  });
});

describe('routes-a-report-to-the-document-medium', () => {
  it('puts the document medium first for a brief for a report', () => {
    for (const query of [
      'quarterly report for the board',
      'one-pager to read alone',
      'PDF report',
    ]) {
      const hit = (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any)
        .results[0];
      expect(hit?.id, query).toBe('document');
    }
  });

  it('reads back with the unit and success section in Claude context', () => {
    const entry = get!.run(get!.input.parse({ id: 'document' })) as any;
    expect(entry.found).toBe(true);
    expect(entry.body).toContain('## Unit and success');
  });
});

describe('routes-a-book-length-work-to-the-publication-medium', () => {
  it('puts the publication medium first for a guide, manual, textbook or lesson series', () => {
    for (const query of [
      'user guide for a command-line tool',
      'printed manual with chapters and an index',
      'mini textbook',
      'micro-course of five lessons',
      'technical specification as a book',
    ]) {
      const hit = (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any)
        .results[0];
      expect(hit?.id, query).toBe('publication');
    }
  });

  it('leaves a report to the document medium', () => {
    const hit = (
      search!.run(
        search!.input.parse({ query: 'quarterly report for the board', kind: 'medium', limit: 3 }),
      ) as any
    ).results[0];
    expect(hit?.id).toBe('document');
  });
});

describe('the shared pictures guidance', () => {
  it('is one entry, readable by id, with the four moves', () => {
    const entry = entries.find((e) => e.id === 'pictures');
    expect(entry, 'a pictures entry exists').toBeDefined();
    for (const move of [
      'Choose before drawing',
      'Look while drawing',
      'Use what exists',
      'Hand over',
    ])
      expect(entry!.body, move).toContain(move);
  });

  it('is not a medium: no canvas to check and no medium to pick', () => {
    expect(media.some((e) => e.id === 'pictures')).toBe(false);
  });
});
