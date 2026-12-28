import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { wcagContrast } from 'culori';
import { expect } from 'vitest';
import { createApp } from '../../src/app';
import { devOpenAuthenticator } from '../../src/auth';
import { allTools } from '../../src/tools';

const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/check-contrast.feature'));
const app = createApp({ tools: allTools(), auth: devOpenAuthenticator() });

async function checkContrast(body: object) {
  const res = await app.request('/v1/tools/contrast', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as any };
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('reports-the-wcag-ratio-for-a-pair', ({ Given, When, Then, And }) => {
    let fg = '';
    let bg = '';
    let out: Awaited<ReturnType<typeof checkContrast>>;
    Given('the colours "black" on "white"', () => {
      [fg, bg] = ['black', 'white'];
    });
    When('the agent checks contrast through the REST API', async () => {
      out = await checkContrast({ fg, bg });
    });
    Then('the WCAG ratio is 21', () => {
      expect(out.status).toBe(200);
      expect(out.body.result.wcag.ratio).toBeCloseTo(21, 5);
    });
    And('the pair passes the "4.5" floor', () => {
      expect(out.body.result.wcag.passes['4.5']).toBe(true);
    });
  });

  Scenario('suggests-the-nearest-passing-text-colour', ({ Given, When, Then, And }) => {
    let fg = '';
    let bg = '';
    let out: Awaited<ReturnType<typeof checkContrast>>;
    Given('the colours "#aaaaaa" on "#ffffff"', () => {
      [fg, bg] = ['#aaaaaa', '#ffffff'];
    });
    When('the agent checks contrast with a fix for the text colour', async () => {
      out = await checkContrast({ fg, bg, fix: 'fg' });
    });
    Then('the pair does not pass the "4.5" floor', () => {
      expect(out.body.result.wcag.passes['4.5']).toBe(false);
    });
    And('the suggested text colour reaches 4.5 on "#ffffff"', () => {
      expect(out.body.result.fix.reached).toBe(true);
      expect(wcagContrast(out.body.result.fix.fixedValue, bg)).toBeGreaterThanOrEqual(4.5);
    });
  });

  Scenario('refuses-input-that-is-not-a-colour', ({ Given, When, Then }) => {
    let out: Awaited<ReturnType<typeof checkContrast>>;
    Given('the colours "blurple-ish" on "#ffffff"', () => {});
    When('the agent checks contrast through the REST API', async () => {
      out = await checkContrast({ fg: 'blurple-ish', bg: '#ffffff' });
    });
    Then('the call is refused as invalid input naming the field "fg"', () => {
      expect(out.status).toBe(400);
      expect(out.body.error).toBe('invalid_input');
      expect(out.body.issues[0].path).toBe('fg');
    });
  });
});
