import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { describe, expect, it } from 'vitest';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/design-an-email-image.feature'));
const [search] = knowledgeTools(shippedCorpus());

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('finds-the-email-image-medium-by-job', ({ Given, When, Then }) => {
      let results: any[] = [];
      Given('the knowledge library', () => {});
      When('an agent searches the media for "a header image for a newsletter email"', () => {
        results = (
          search!.run(
            search!.input.parse({
              query: 'a header image for a newsletter email',
              kind: 'medium',
              limit: 3,
            }),
          ) as any
        ).results;
      });
      Then('the email-image medium comes first, with its canvases at 600 pixels wide', () => {
        expect(results[0]?.id).toBe('email-image');
        const medium = shippedCorpus().find((e) => e.id === 'email-image');
        expect(medium?.canvases?.length).toBeGreaterThan(0);
        for (const canvas of medium!.canvases!) expect(canvas.width).toBe(600);
      });
    });
  },
  { excludeTags: ['acceptance'] },
);

// What the entry and the skills say, checked as text; whether a picture holds is the owner's read of samples.
const entry = shippedCorpus().find((e) => e.id === 'email-image')?.body ?? '';
const read = (p: string) => readFileSync(path.join(REPO, p), 'utf8');

describe('the email-image entry says what an inbox does to a picture', () => {
  it.each([
    ['PNG with the words drawn in', /PNG/],
    ['SVG and web fonts dropped', /SVG[^.]*web fonts?|web fonts?[^.]*SVG/i],
    ['alt text carries the message', /alt text/i],
    ['dark mode and the halo', /dark/i],
    ['a budget of 100 KB per picture', /100 KB/],
    ['designed at 600, exported at twice that', /1200/],
    ['live text beside the picture', /live text/i],
    ['one beat', /one beat/i],
    ['the design-thinking core', /design-thinking core/],
  ])('%s', (_name, pattern) => {
    expect(entry).toMatch(pattern);
  });
});

describe('the skills route an email picture to the social-image skill', () => {
  it('the start skill names the email-image medium and the social-image skill for it', () => {
    expect(read('plugin/skills/design-start/SKILL.md')).toMatch(
      /`email-image` medium, made by the \[social image skill\]\(\.\.\/design-social-image\/SKILL\.md\)/,
    );
  });

  it('the social-image skill has a section on email pictures: PNG at twice, the budget, light and dark', () => {
    const skill = read('plugin/skills/design-social-image/SKILL.md');
    const section = skill.split(/^## +/m).find((s) => /^Email pictures/.test(s)) ?? '';
    expect(section).toMatch(/`email-image`/);
    expect(section).toMatch(/--scale 2/);
    expect(section).toMatch(/100 KB/);
    expect(section).toMatch(/dark/);
    expect(section).toMatch(/alt text/);
  });
});
