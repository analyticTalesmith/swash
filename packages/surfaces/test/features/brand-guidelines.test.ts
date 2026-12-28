// The integration rules of brand-guidelines.feature: the board tool writes the brand kit page as the guidelines
// document. The @system rule (printing) runs in brand-guidelines-in-a-browser.test.ts.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { BoardResult } from '../../src';
import { copySample, read, REPO, writeBoard } from '../support';

const text = readFileSync(path.join(REPO, 'specs/features/brand-guidelines.feature'), 'utf8');
const feature = loadFeatureFromText(text.slice(0, text.indexOf('  Rule: The guidelines print')));

const SECTIONS = [
  'cover',
  'voice',
  'logo',
  'colour',
  'type',
  'pictures',
  'components',
  'mediums',
  'approval',
];
/** The fixture's brand notes, changed by `change`. */
const editNotes = (root: string, change: (text: string) => string) => {
  const file = path.join(root, 'design/brand/guidelines.md');
  writeFileSync(file, change(readFileSync(file, 'utf8')));
};
/** The body of one section of the kit page, by id. */
/** The matches of `needle` in `text` once the collapsed details are left out. */
const outside = (text: string, needle: string) =>
  text
    .replace(/<details[\s\S]*?<\/details>/g, '')
    .split(needle)
    .slice(1);
const section = (html: string, id: string) =>
  html.split(`<section id="${id}"`)[1]?.split('</section>')[0] ?? '';

describeFeature(feature, ({ Rule }) => {
  Rule('The brand kit page is the guidelines document', ({ RuleScenario: Scenario }) => {
    let root = '';
    let result: BoardResult;
    const html = () => read(root, 'design/board/kit.html');
    const run = async () => {
      result = await writeBoard(root);
    };

    Scenario('writes-the-guidelines-from-the-accepted-kit', ({ Given, When, Then, And }) => {
      Given(
        'a design folder with tokens, a brief naming web and a social image, a logo and brand notes',
        () => {
          root = copySample('seedkeep');
        },
      );
      When('the board tool runs', run);
      Then('the brand kit page has the nine sections in order, each filled from the kit', () => {
        const page = html();
        expect([...page.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1])).toEqual(SECTIONS);
        const nav = page.split('<nav')[1]?.split('</nav>')[0] ?? '';
        expect([...nav.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])).toEqual(SECTIONS);
        const filled: Record<string, string[]> = {
          cover: ['Seedkeep', 'Get to the right seeds at your branch', 'Accepted', '2026-12-14'],
          voice: [
            'Find seeds at your library',
            'Discover your growing journey',
            'Says what you can do.',
          ],
          logo: [
            '../brand/logo.svg',
            'Half the mark',
            '120 pixels wide',
            'Retype the name in another font.',
          ],
          colour: ['#c0301c', 'The one action on a screen'],
          type: [
            'Alfa Slab One',
            'Public Sans Variable',
            'Vietnamese',
            'Tìm hạt giống ở thư viện của bạn',
          ],
          pictures: ['crops/tomato.svg'],
          components: ['data-entry="button"'],
          mediums: [
            'Black ink only',
            'Tomato for the one main action',
            'No photographs behind the logo',
          ],
          approval: ['Native speakers check the translations.', 'Bring back what seed you can'],
        };
        for (const [id, wanted] of Object.entries(filled))
          for (const line of wanted) expect(section(page, id), `${id}: ${line}`).toContain(line);
      });
      And('each colour pair it shows has its contrast beside it', () => {
        const colour = section(html(), 'colour');
        const pairs = colour.match(/class="guide-pair"/g) ?? [];
        expect(pairs.length).toBeGreaterThan(0);
        const withRatio =
          colour.match(/class="guide-pair">(?:<span[^>]*>Aa<\/span>)?<b>\d+\.\d\d<\/b> : 1/g) ?? [];
        expect(withRatio).toHaveLength(pairs.length);
      });
    });

    Scenario('marks-a-missing-section-instead-of-inventing-it', ({ Given, When, Then, And }) => {
      Given('a design folder with tokens and a brief but no logo and no brand notes', () => {
        root = copySample('seedkeep');
        rmSync(path.join(root, 'design/brand/logo.svg'));
        rmSync(path.join(root, 'design/brand/guidelines.md'));
      });
      When('the board tool runs', run);
      Then('the logo and voice sections say what is missing and which stage fills them', () => {
        for (const id of ['logo', 'voice'])
          expect(section(html(), id)).toMatch(/class="kit-missing"[^>]*>[^<]*design-brand-kit/);
      });
      And('no logo or voice line is made up', () => {
        const page = html();
        expect(section(page, 'voice')).not.toMatch(/<table|<li/);
        expect(section(page, 'logo')).not.toMatch(/<img|<li|<figure|clear space|mask:/i);
        expect(page).not.toContain('Find seeds at your library');
        expect(section(page, 'approval')).toContain('The voice');
      });
    });

    Scenario(
      'renders-the-guidelines-in-the-kits-type-and-colours',
      ({ Given, When, Then, And }) => {
        Given(
          'a design folder with tokens, a logo, brand notes naming font files, and the font files',
          () => {
            root = copySample('seedkeep');
          },
        );
        When('the board tool runs', run);
        Then(
          "the document is set on the kit's ground in its text colour, with its headings in the display face and its body in the text face",
          () => {
            const page = html();
            const main = /<main class="guide" style="([^"]*)"/.exec(page)?.[1] ?? '';
            expect(main).toContain('--g-ground:var(--color-ground)');
            expect(main).toContain('--g-ink:var(--color-ink)');
            expect(main).toContain('--g-display:var(--font-display)');
            expect(main).toContain('--g-body:var(--font-sans)');
            expect(page).toMatch(/\.guide h2[^{]*\{[^}]*var\(--g-display\)/);
            expect(page).toMatch(
              /main\.guide\{[^}]*background:var\(--g-ground\)[^}]*color:var\(--g-ink\)/,
            );
          },
        );
        And("the notes' font files are loaded from the design folder", () => {
          const page = html();
          expect(page).toContain(
            '@font-face{font-family:"Alfa Slab One";src:url("../fonts/alfa-latin.woff2")',
          );
          expect(page).toContain('font-weight:100 900');
        });
        And('the cover shows the logo once, with no second plain-text name', () => {
          const cover = section(html(), 'cover');
          expect(cover.match(/class="brand-mark brand-logo"/g)).toHaveLength(1);
          expect(cover).not.toContain('kit-cover-name');
          expect(cover.replace(/aria-label="[^"]*"/g, '')).not.toContain('Seedkeep');
        });
      },
    );

    Scenario('sets-the-cover-on-a-ground-the-logo-rules-allow', ({ Given, When, Then }) => {
      Given('brand notes whose logo rules do not allow the logo on the action colour', () => {
        root = copySample('seedkeep');
        editNotes(root, (t) =>
          t.replace('logo:\n', 'logo:\n  allowedOn: [structure]\n  notOn: [primary]\n'),
        );
      });
      When('the board tool runs', run);
      Then(
        'the cover is set on the first colour the rules allow, and the logo is not shown on the action colour anywhere',
        () => {
          const page = html();
          expect(section(page, 'cover')).toContain(
            'background:var(--color-structure);color:var(--color-on-structure)',
          );
          expect(section(page, 'cover')).not.toContain('--color-primary');
          const logo = section(page, 'logo');
          expect(logo).toContain('on structure');
          expect(logo).not.toContain('on primary');
        },
      );
    });

    Scenario('shows-the-kits-pictures-and-marks-the-missing-ones', ({ Given, When, Then }) => {
      Given(
        'a design folder with brand notes naming two pictures, one with a file, and a further picture file in design/brand',
        () => {
          root = copySample('seedkeep');
        },
      );
      When('the board tool runs', run);
      Then(
        'the pictures section shows each picture file, and a labelled placeholder frame for the one with no file',
        () => {
          const pictures = section(html(), 'pictures');
          expect(pictures).toContain('src="../brand/crops/tomato.svg"');
          expect(pictures).toContain('src="../brand/crops/bean.svg"');
          expect(pictures).toContain('Drawn next, in the same flat shapes.');
          const frames =
            pictures.match(/class="guide-picture guide-placeholder"[^>]*>[^]*?<\/figure>/g) ?? [];
          expect(frames).toHaveLength(1);
          expect(frames[0]).toContain('Squash: drawing to come');
          expect(frames[0]).not.toContain('<img');
          expect(pictures).not.toContain('logo.svg');
        },
      );
    });

    Scenario('says-which-fonts-are-missing-and-what-stands-in', ({ Given, When, Then }) => {
      Given('a design folder whose font tokens name faces that no font file loads', () => {
        root = copySample('seedkeep');
        editNotes(root, (t) => t.replace(/fonts:\n(?:  .*\n)+?(?=pictures:)/, ''));
      });
      When('the board tool runs', run);
      Then(
        'the type section and what is still to do name each missing face and the face that stands in',
        () => {
          const page = html();
          expect(page).not.toContain('@font-face');
          const type = section(page, 'type');
          expect(type).toMatch(
            /class="kit-missing"[^>]*>[^<]*Alfa Slab One[^<]*no font file[^<]*Cambria stands in/,
          );
          expect(type).toMatch(/Public Sans Variable[^<]*Arial stands in/);
          expect(section(page, 'approval')).toContain('Alfa Slab One: add its font file');
        },
      );
    });

    Scenario('renders-inline-markdown-in-entry-text', ({ Given, When, Then }) => {
      Given('component entries and brand notes with inline code, emphasis and a link', () => {
        root = copySample('seedkeep');
        editNotes(root, (t) =>
          t.replace(
            'why: Says what you can do.',
            "why: 'Says **what** you can do, in `plain` words, _see_ [the rules](https://example.test/rules?a=1&b=2) <b>x</b> [a](https://example.test/a_b_c) [bad](javascript:alert(1)) [sneaky](//evil.test/x).'",
          ),
        );
      });
      When('the board tool runs', run);
      Then('they show as formatted text, and any other markup in them is escaped', () => {
        const page = html();
        expect(section(page, 'components')).toContain('use a <code>line.rule</code> in teal');
        const voice = section(page, 'voice');
        expect(voice).toContain('<strong>what</strong>');
        expect(voice).toContain('<code>plain</code>');
        expect(voice).toContain('<em>see</em>');
        expect(voice).toContain('<a href="https://example.test/rules?a=1&amp;b=2">the rules</a>');
        expect(voice).toContain('&lt;b&gt;x&lt;/b&gt;');
        expect(voice).not.toContain('<b>x</b>');
        expect(voice).toContain('<a href="https://example.test/a_b_c">a</a>');
        expect(voice).not.toMatch(/href="(javascript|\/\/)/);
        expect(voice).toContain('[bad](javascript:alert(1))');
      });
    });

    Scenario('leaves-out-a-font-it-cannot-use-and-says-so', ({ Given, When, Then }) => {
      Given(
        'brand notes naming a font whose name would break out of a style rule and a font file that is not in the design folder',
        () => {
          root = copySample('seedkeep');
          const file = path.join(root, 'design/brand/guidelines.md');
          writeFileSync(
            file,
            readFileSync(file, 'utf8').replace(
              'fonts:\n',
              "fonts:\n  - family: 'x\"}body{display:none'\n    file: fonts/alfa-latin.woff2\n  - family: Gone\n    file: fonts/gone.woff2\n",
            ),
          );
        },
      );
      When('the board tool runs', run);
      Then(
        'neither is written as a font rule, and each is reported by its field and listed under what is still to do',
        () => {
          const page = html();
          expect(page).not.toContain('body{display:none');
          expect(page).not.toContain('"Gone"');
          expect(page).toContain('font-family:"Alfa Slab One"');
          expect(result.problems).toEqual([
            expect.objectContaining({ file: 'design/brand/guidelines.md', field: 'fonts.0' }),
            expect.objectContaining({
              field: 'fonts.1',
              message: 'fonts/gone.woff2 is not in the design folder',
            }),
          ]);
          expect(section(page, 'approval')).toContain(
            'fonts.1 fonts/gone.woff2 is not in the design folder.',
          );
        },
      );
    });

    Scenario('shows-each-colour-once', ({ Given, When, Then, And }) => {
      Given(
        'a design folder with tokens, a brief naming web and a social image, a logo and brand notes',
        () => {
          root = copySample('seedkeep');
        },
      );
      When('the board tool runs', run);
      Then(
        'the colour section shows one swatch for each colour that is not a text partner, with its name, role and hex value',
        () => {
          const colour = section(html(), 'colour');
          const swatches = colour.match(/class="guide-colour"/g) ?? [];
          // 17 colour tokens, less the three on-* partners
          expect(swatches).toHaveLength(14);
          expect(colour).toContain('The one action on a screen');
          // (#12414f is both structure and focus, two tokens)
          for (const hex of ['#c0301c', '#f7b818']) expect(outside(colour, hex)).toHaveLength(1);
        },
      );
      And(
        'the token path, variable and raw value of a colour appear only in a collapsed detail',
        () => {
          const colour = section(html(), 'colour');
          const body = colour
            .replace(/<details class="guide-raw"[\s\S]*?<\/details>/g, '')
            .replace(/ style="[^"]*"/g, '');
          expect(body).not.toMatch(/--color-primary|color\.primary|srgb/);
          expect(colour).toMatch(
            /<details class="guide-raw"[^>]*>[\s\S]*--color-primary[\s\S]*<\/details>/,
          );
          expect(colour).not.toMatch(/<details class="guide-raw" open/);
        },
      );
      And(
        'each text pair that meets the contrast floor is shown with its contrast beside its colour',
        () => {
          const colour = section(html(), 'colour');
          // white on tomato is 5.71 and ink on ground is 15.94 (#1c2326 on white)
          expect(colour).toMatch(/class="guide-pair">(?:<span[^>]*>Aa<\/span>)?<b>5\.71<\/b>/);
          expect(colour).toMatch(/<b>15\.94<\/b>/);
          expect(colour).not.toContain('palette-panels');
        },
      );
    });

    Scenario('names-the-pairs-below-the-floor-as-pairs-not-to-use', ({ Given, When, Then }) => {
      Given(
        'a design folder with tokens, a brief naming web and a social image, a logo and brand notes',
        () => {
          root = copySample('seedkeep');
        },
      );
      When('the board tool runs', run);
      Then(
        'the colour section lists each colour that is below the contrast floor as text on the ground, as not for text',
        () => {
          const colour = section(html(), 'colour');
          const list = /<ul class="guide-never">([\s\S]*?)<\/ul>/.exec(colour)?.[1] ?? '';
          // sunflower on white is 1.7 and the page border is 1.6
          expect(list).toMatch(/accent on ground/);
          expect(list).toMatch(/border on ground/);
          expect(list).not.toMatch(/ink on ground/);
        },
      );
    });

    Scenario('shows-the-kits-own-components-and-no-stock-content', ({ Given, When, Then, And }) => {
      Given(
        'a design folder with tokens, a brief naming web and a social image, a logo, brand notes and component entries',
        () => {
          root = copySample('seedkeep');
        },
      );
      When('the board tool runs', run);
      const own = () =>
        section(html(), 'components').split('<details class="guide-tuning"')[0] ?? '';
      const IDS = [
        'button',
        'difficulty-meter',
        'season-band',
        'seed-card',
        'site-frame',
        'stock-status',
      ];
      Then(
        'the components section has a card for each component entry, with what it is for, its variants and states',
        () => {
          const components = own();
          for (const id of IDS) expect(components, id).toContain(`data-entry="${id}"`);
          expect(components).toContain('The one main action on a screen or card');
          expect(components).toContain('secondary');
          expect(components).toContain('focus-visible');
        },
      );
      And('each card without a drawing says so and which stage draws it', () => {
        const components = own();
        const missing =
          components.match(
            /class="kit-missing"[^>]*>[^<]*design\/components\/[a-z-]+\.html[^<]*design-brand-kit/g,
          ) ?? [];
        expect(missing).toHaveLength(IDS.length - 1); // stock-status has a drawing
        expect(components).toContain('8 packets here');
      });
      And('none of the standard sample content is outside the collapsed tuning specimens', () => {
        const page = html();
        const colour = section(page, 'components');
        const [body, tuning] = colour.split('<details class="guide-tuning"');
        for (const stock of ['Payment failed', 'Team plan', 'Ada Lovelace', 'Storage almost full'])
          expect(body).not.toContain(stock);
        expect(tuning).toContain('Payment failed');
        expect(tuning).toMatch(/^[^>]*>\s*<summary>/);
      });
    });

    Scenario('refuses-brand-notes-it-cannot-read', ({ Given, When, Then }) => {
      Given('brand notes whose front matter does not match the format', () => {
        root = copySample('seedkeep');
        const file = path.join(root, 'design/brand/guidelines.md');
        writeFileSync(file, readFileSync(file, 'utf8').replace(/clearSpace: .*/, 'clearSpace: 3'));
      });
      When('the board tool runs', run);
      Then('it reports the file and the field, and writes the page without those notes', () => {
        expect(result.problems).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              file: 'design/brand/guidelines.md',
              field: 'logo.clearSpace',
            }),
          ]),
        );
        const page = html();
        expect(section(page, 'voice')).toContain('design/brand/guidelines.md');
        expect(section(page, 'voice')).toContain('logo.clearSpace');
        expect(page).not.toContain('Find seeds at your library');
        expect(page).not.toContain('120 pixels wide');
        expect(section(page, 'cover')).toContain('Seedkeep');
      });
    });
  });
});
