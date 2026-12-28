// Card media-say-what-success-is: the picture step of the three skills that draw pictures points to the shared
// pictures guidance (one home), and the start skill's plan names the document medium for a report.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const PLUGIN = path.resolve(import.meta.dirname, '../../plugin');
const skill = (name: string) => readFileSync(path.join(PLUGIN, 'skills', name, 'SKILL.md'), 'utf8');

describe('pictures guidance has one home', () => {
  it.each(['design-social-image', 'design-deck', 'design-explainer'])(
    '%s sends its picture step to the pictures entry',
    (name) => {
      expect(skill(name)).toMatch(
        /`knowledge-get` tool[^.]*`pictures`|`pictures`[^.]*`knowledge-get`/,
      );
    },
  );

  it('does not repeat the guidance in the skills', () => {
    for (const name of ['design-social-image', 'design-deck', 'design-explainer'])
      expect(skill(name), name).not.toContain('Choose before drawing');
  });
});

describe('the start skill routes a report to the document medium', () => {
  it('names the document medium in its plan', () => {
    expect(skill('design-start')).toMatch(/report[^.]*`document` medium/);
  });
});

describe('the start skill routes a guide, manual or lesson series to the publication medium', () => {
  it('names the publication medium and its skill in its plan, and offers the stage', () => {
    expect(skill('design-start')).toMatch(/guide[^.]*`publication` medium/);
    expect(skill('design-start')).toContain('(../design-publication/SKILL.md)');
  });
});
