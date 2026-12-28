// The integration rules of review-page.feature's one review page, on the board tool. The rules that need a real
// browser run in one-review-page-in-a-browser.test.ts.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { makeProject, projectAndWriteBoard, REPO, writeFiles } from '../support';
import { items, listed, options, twoPages } from './one-review-page';

const source = readFileSync(path.join(REPO, 'specs/features/review-page.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: Review page\n${source.slice(source.indexOf('  Rule: One review page'), source.indexOf('  Rule: The review page works'))}`,
);
const names = (root: string) => items(root).map((item) => item.name);

describeFeature(feature, ({ Rule }) => {
  Rule('One review page holds everything there is to judge', ({ RuleScenario }) => {
    let root = '';
    const write = async () => {
      await projectAndWriteBoard(root);
    };
    RuleScenario('puts-the-finished-pages-first', ({ Given, When, Then }) => {
      Given('a project with two built pages and a brand kit', () => {
        root = makeProject(twoPages());
      });
      When('the board is written', write);
      Then('the review page lists the two pages, then the brand kit, each by a plain name', () => {
        expect(names(root)).toEqual(['Home', 'Prices', 'Brand kit']);
        for (const item of items(root))
          expect(existsSync(path.join(root, 'design/board', item.copy ?? 'none'))).toBe(true);
      });
      When('an open set of options is added and the board is written', async () => {
        writeFiles(root, options(['one-at-a-time', 'all-at-once']));
        await write();
      });
      Then(
        'the review page lists the options first, then the two pages, then the brand kit',
        () => {
          expect(names(root)).toEqual([
            'A · one-at-a-time',
            'B · all-at-once',
            'Home',
            'Prices',
            'Brand kit',
          ]);
        },
      );
    });

    RuleScenario('says-which-page-could-not-be-read', ({ Given, When, Then }) => {
      Given("a listed page whose address doesn't answer", () => {
        root = makeProject({
          ...twoPages(),
          'design/swash.json': listed(
            // Port 1 refuses every connection.
            { id: 'app', title: 'App', url: 'http://127.0.0.1:1/' },
            { id: 'home', title: 'Home', file: 'index.html' },
          ),
        });
      });
      When('the board is written', write);
      Then('the review page lists it with the reason, and the other pages are there', () => {
        const [app, home] = items(root);
        expect(app).toMatchObject({ name: 'App' });
        expect(app?.reason).toContain('http://127.0.0.1:1/');
        expect(app?.copy).toBeUndefined();
        expect(home).toMatchObject({ name: 'Home', copy: 'review/page.home.html' });
      });
    });

    RuleScenario('leaves-a-settled-set-off-the-page', ({ Given, When, Then }) => {
      Given('a set of options whose choice is recorded in a decision note', () => {
        const files = options(['grid-first', 'list-first']);
        root = makeProject({
          ...twoPages(),
          ...files,
          'design/work/list-first/manifest.json': JSON.stringify({
            id: 'list-first',
            stage: 'layout',
            medium: 'web',
            canvas: 'phone',
            decision: 'pick-list',
          }),
          'design/decisions/pick-list.md':
            '---\nid: pick-list\ndate: 2026-12-23\ndecision: The list comes first.\nreasonType: preference\nconsidered:\n  - option: A · grid-first\n    whyLost: Harder to scan.\nfiles: []\n---\n\nThe person picked the list.\n',
        });
      });
      When('the board is written', write);
      Then("the review page doesn't list that set", () => {
        expect(names(root)).toEqual(['Home', 'Prices', 'Brand kit']);
      });
    });
  });
});
