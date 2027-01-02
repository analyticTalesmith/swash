import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, expect, it } from 'vitest';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findBrowser } from '../../../plugin/scripts/lib/devtools.mjs';
// @ts-expect-error As above.
import { look, xmlProblem } from '../../../plugin/scripts/look.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/draw-pictures-while-looking.feature'),
);
const LOOK = path.join(REPO, 'plugin/scripts/look.mjs');
const HERO = path.join(REPO, 'plugin/test/fixtures/look/hero.svg');
const PLUGIN = path.join(REPO, 'plugin');

/** The browser the person already has, or why the scenarios that draw are skipped. */
function installedBrowser(): string | undefined {
  try {
    return findBrowser();
  } catch {
    return undefined;
  }
}
const browser = installedBrowser();

const scratch: string[] = [];
const savedBrowser = process.env.SWASH_BROWSER;
const folder = () => {
  const made = mkdtempSync(path.join(tmpdir(), 'swash-look-test-'));
  scratch.push(made);
  return made;
};
afterAll(() => {
  if (savedBrowser === undefined) delete process.env.SWASH_BROWSER;
  else process.env.SWASH_BROWSER = savedBrowser;
  for (const made of scratch) rmSync(made, { recursive: true, force: true });
});

const skill = (name: string) => readFileSync(path.join(PLUGIN, 'skills', name, 'SKILL.md'), 'utf8');
const PICTURES = readFileSync(path.join(REPO, 'packages/knowledge/corpus/ux/pictures.md'), 'utf8');

/** PNG width and height, read from the IHDR chunk. */
function pngSize(file: string) {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describeFeature(
  feature,
  ({ Scenario, ScenarioOutline }) => {
    void ScenarioOutline;
    const drawn = browser ? Scenario : Scenario.skip;

    // Without a browser the scenario is skipped, not passed: this machine has none in a usual place.
    drawn('renders-a-picture-at-the-sizes-it-is-shown', ({ Given, When, Then }) => {
      let out = '';
      let before = '';
      let printed: { png: string; sizes: { label: string; width: number; height: number }[] };
      Given(
        'an SVG picture and the sizes it will be shown, such as a hero at 1440 and 390 wide and a thumbnail',
        () => {
          out = path.join(folder(), 'hero-look.png');
          before = readFileSync(HERO, 'utf8');
        },
      );
      When('Claude runs the look step', () => {
        printed = JSON.parse(
          execFileSync(
            process.execPath,
            [
              LOOK,
              HERO,
              '--size',
              'desktop=1440x810',
              '--size',
              'phone=390x220',
              '--size',
              'thumb=96x54',
              '--out',
              out,
            ],
            { encoding: 'utf8' },
          ),
        );
      });
      Then(
        "one PNG shows the picture at each size side by side, each labeled with its size, drawn by the browser already installed, and the step prints the PNG's path; the picture file is unchanged",
        () => {
          expect(printed.png).toBe(out);
          expect(printed.sizes).toEqual([
            { label: 'desktop', width: 1440, height: 810 },
            { label: 'phone', width: 390, height: 220 },
            { label: 'thumb', width: 96, height: 54 },
          ]);
          // Side by side: wider than all three sizes together and as tall as the tallest, not their sum.
          const png = pngSize(out);
          expect(png.width).toBeGreaterThanOrEqual(1440 + 390 + 96);
          expect(png.height).toBeGreaterThanOrEqual(810);
          expect(png.height).toBeLessThan(810 + 220 + 54);
          expect(readFileSync(HERO, 'utf8')).toBe(before);
        },
      );
    });

    Scenario('says-when-no-browser-can-draw-the-picture', ({ Given, When, Then }) => {
      let out = '';
      let message = '';
      Given('a machine with no Chrome or Edge in a usual place and none named', () => {
        out = path.join(folder(), 'hero-look.png');
        delete process.env.SWASH_BROWSER;
      });
      When('Claude runs the look step', async () => {
        message = await look(
          HERO,
          [{ label: 'desktop', width: 160, height: 90 }],
          { out },
          [],
        ).then(
          () => '',
          (error: Error) => error.message,
        );
      });
      Then(
        'it stops with a message that names what to install or how to name a browser, and writes no PNG',
        () => {
          expect(message).toMatch(/install Microsoft Edge or Google Chrome/);
          expect(message).toMatch(/--browser/);
          expect(existsSync(out)).toBe(false);
        },
      );
    });

    Scenario('says-when-a-picture-does-not-parse', ({ Given, When, Then }) => {
      const files: string[] = [];
      const messages: string[] = [];
      Given('an SVG file that is empty or not well formed', () => {
        const dir = folder();
        for (const [name, text] of [
          ['empty.svg', ''],
          ['broken.svg', '<svg xmlns="http://www.w3.org/2000/svg"><g><rect/></svg>'],
          ['bare.svg', '<svg xmlns="http://www.w3.org/2000/svg"><rect hidden/></svg>'],
        ] as const) {
          const file = path.join(dir, name);
          writeFileSync(file, text);
          files.push(file);
        }
      });
      When('Claude runs the look step', () => {
        for (const file of files) {
          try {
            execFileSync(process.execPath, [LOOK, file, '--size', 'a=100x100'], {
              encoding: 'utf8',
              stdio: 'pipe',
            });
            messages.push('');
          } catch (error) {
            messages.push(String((error as { stderr: string }).stderr));
          }
        }
      });
      Then(
        'it stops with a message naming the file and the problem, rather than a blank render',
        () => {
          files.forEach((file, i) => {
            expect(messages[i], file).toContain(path.basename(file));
          });
          expect(messages[0]).toMatch(/empty/i);
          expect(messages[1]).toMatch(/<g>|<rect/);
          expect(messages[2]).toMatch(/hidden/);
        },
      );
    });

    // The parse check's branches, beyond the three files the scenario writes.
    it.each([
      [
        'a > in an attribute value',
        '<svg xmlns="http://www.w3.org/2000/svg"><text title="a > b">x</text></svg>',
        undefined,
      ],
      [
        'a comment holding a tag and &',
        '<svg xmlns="http://www.w3.org/2000/svg"><!-- <g> & --><g/></svg>',
        undefined,
      ],
      [
        'CDATA in a style',
        '<svg xmlns="http://www.w3.org/2000/svg"><style><![CDATA[a>b{x:1}&]]></style></svg>',
        undefined,
      ],
      [
        'a bare attribute after a >',
        '<svg xmlns="http://www.w3.org/2000/svg"><text title="a > b" hidden>x</text></svg>',
        /hidden/,
      ],
      [
        'an unescaped &',
        '<svg xmlns="http://www.w3.org/2000/svg"><text>A & B</text></svg>',
        /&amp;/,
      ],
      ['an unclosed element', '<svg xmlns="http://www.w3.org/2000/svg"><g></svg>', /<g>/],
      ['a second root', '<svg xmlns="http://www.w3.org/2000/svg"/><svg/>', /second root/],
      ['a non-svg root', '<html/>', /not <svg>/],
    ])('judges %s', (_name, text, problem) => {
      if (problem) expect(xmlProblem(text)).toMatch(problem);
      else expect(xmlProblem(text)).toBeUndefined();
    });

    Scenario('points-every-picture-making-skill-to-the-look-step', ({ Given, When, Then }) => {
      let names: string[] = [];
      Given("the plugin's skills that make a picture", () => {
        names = [
          'design-build',
          'design-social-image',
          'design-deck',
          'design-explainer',
          'design-figures',
          'design-logo',
        ];
      });
      When('their picture steps are read', () => {
        expect(names.every((n) => skill(n).length > 0)).toBe(true);
      });
      Then(
        'each runs the look step and asks what a stranger would call the picture, and the guidance itself lives once, in the pictures entry',
        () => {
          for (const name of names) {
            expect(skill(name), name).toMatch(/look\.mjs/);
            expect(skill(name), name).toMatch(/stranger/);
            expect(skill(name), name).not.toContain('## Look while drawing');
          }
        },
      );
    });

    Scenario('the-pictures-entry-carries-the-method', ({ Given, When, Then }) => {
      let text = '';
      Given('the pictures entry in the knowledge library', () => {
        text = PICTURES;
      });
      When('it is read', () => {});
      Then(
        'it says how to run the look step, how a rich picture is built by a generator, the plan for an information picture and why such pictures work or fail, and what to offer instead of a likeness',
        () => {
          expect(text).toContain('look.mjs');
          expect(text).toMatch(/generator/);
          expect(text).toMatch(/reader's question/);
          expect(text).toMatch(/## Why information pictures work or fail/);
          expect(text).toMatch(/working memory/i);
          expect(text).toMatch(/monogram/);
          expect(text).toMatch(/prefers-color-scheme/);
          expect(text).toMatch(/reduced motion|prefers-reduced-motion/);
          expect(text).toMatch(/one (character )?definition/);
        },
      );
    });
  },
  { excludeTags: ['acceptance'] },
);
