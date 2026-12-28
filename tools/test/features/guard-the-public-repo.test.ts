import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { repoWith, throwawayFolder } from '../throwaway-repo.js';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/guard-the-public-repo.feature'));

const scanner = path.join(REPO, 'tools/history-scan.mjs');
const linter = path.join(REPO, 'tools/lint-workflows.mjs');

// The fake key is joined at run time, so this file never holds text the repo's own scans refuse.
const FAKE_KEY = 'gh' + 'p_' + 'abcdefghijklmnopqrstuvwxyz0123456789';

function runScan(dir: string) {
  const r = spawnSync(process.execPath, [scanner], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, SWASH_PRIVATE_TERMS: path.join(dir, 'no-such-terms.txt') },
  });
  return { status: r.status, out: r.stdout + r.stderr };
}

function runLint(dir: string) {
  const r = spawnSync(process.execPath, [linter], { cwd: dir, encoding: 'utf8' });
  return { status: r.status, out: r.stdout + r.stderr };
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('reports-a-secret-only-an-old-commit-holds', ({ Given, When, Then }) => {
    let repo: ReturnType<typeof repoWith>;
    let result: ReturnType<typeof runScan>;
    Given(
      'a repository whose second commit added a fake key and whose third commit deleted it',
      () => {
        repo = repoWith([
          { 'readme.md': 'hello\n' },
          { 'config/deploy.env': `TOKEN=${FAKE_KEY}\n` },
          { 'config/deploy.env': null },
        ]);
      },
    );
    When('the history scan runs', () => {
      result = runScan(repo.dir);
    });
    Then("it reports the key with the second commit and the file's path", () => {
      expect(result.status).toBe(1);
      expect(result.out).toContain(repo.commits[1].slice(0, 12));
      expect(result.out).toContain('config/deploy.env');
      expect(result.out).not.toContain(FAKE_KEY);
    });
  });

  Scenario('passes-a-history-with-nothing-secret', ({ Given, When, Then }) => {
    let repo: ReturnType<typeof repoWith>;
    let result: ReturnType<typeof runScan>;
    Given('a repository whose commits hold no secret and no private term', () => {
      repo = repoWith([{ 'readme.md': 'hello\n' }, { 'notes.md': 'nothing to see\n' }]);
    });
    When('the history scan runs', () => {
      result = runScan(repo.dir);
    });
    Then('it reports nothing and exits successfully', () => {
      expect(result.status).toBe(0);
      expect(result.out).not.toMatch(/Refused/);
    });
  });

  Scenario(
    'refuses-a-workflow-that-runs-untrusted-code-with-credentials',
    ({ Given, When, Then }) => {
      const workflows = {
        'target.yml': [
          'name: target',
          'on:',
          '  pull_request_target:',
          'permissions:',
          '  contents: read',
          'jobs:',
          '  a:',
          '    runs-on: ubuntu-latest',
          '    steps:',
          '      - run: echo hi',
          '',
        ].join('\n'),
        'title.yml': [
          'name: title',
          'on: pull_request',
          'permissions:',
          '  contents: read',
          'jobs:',
          '  a:',
          '    runs-on: ubuntu-latest',
          '    steps:',
          '      - run: echo "${{ github.event.pull_request.title }}"',
          '',
        ].join('\n'),
      };
      let dir = '';
      let result: ReturnType<typeof runLint>;
      Given(
        "a workflow triggered by pull_request_target, or one that puts a pull request's title into a run step",
        () => {
          dir = throwawayFolder('lint-workflows');
          execFileSync('git', ['init', '-q'], { cwd: dir });
          const wf = path.join(dir, '.github/workflows');
          mkdirSync(wf, { recursive: true });
          for (const [name, text] of Object.entries(workflows))
            writeFileSync(path.join(wf, name), text);
        },
      );
      When('the workflow lint runs', () => {
        result = runLint(dir);
      });
      Then('it fails and names the workflow, the line and the rule', () => {
        expect(result.status).toBe(1);
        expect(result.out).toContain('target.yml:3');
        expect(result.out).toContain('pull_request_target');
        expect(result.out).toContain('title.yml:9');
        expect(result.out).toContain('github.event');
      });
    },
  );

  Scenario('passes-the-repository-s-own-workflows', ({ Given, When, Then }) => {
    let result: ReturnType<typeof runLint>;
    Given('the workflows in this repository', () => {
      expect(readdirSync(path.join(REPO, '.github/workflows')).length).toBeGreaterThan(0);
      expect(readFileSync(path.join(REPO, '.github/workflows/ci.yml'), 'utf8')).toContain('jobs:');
    });
    When('the workflow lint runs', () => {
      result = runLint(REPO);
    });
    Then('it passes', () => {
      expect(result.out).toContain('Workflows are safe');
      expect(result.status).toBe(0);
    });
  });
});
