// Card checkers-tell-the-truth.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { formatHex, wcagContrast } from 'culori';
import { expect, it } from 'vitest';
import { contrastTool, visionTool } from '../../src';

const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/honest-color-checks.feature'));

const contrast = (input: object) => contrastTool.run(contrastTool.input.parse(input)) as any;
const vision = (input: object) => visionTool.run(visionTool.input.parse(input)) as any;

describeFeature(feature, ({ Scenario }) => {
  Scenario('judges-a-translucent-color-on-its-background', ({ Given, When, Then }) => {
    let out: any;
    Given('the foreground rgba(0,0,0,0.5) on white', () => {});
    When('contrast is checked', () => {
      out = contrast({ fg: 'rgba(0,0,0,0.5)', bg: '#ffffff' });
    });
    Then('the ratio is the one for the blended color, about 4.0, and AA body text fails', () => {
      expect(out.wcag.ratio).toBeCloseTo(wcagContrast('#808080', '#ffffff'), 5);
      expect(out.wcag.ratio).toBeGreaterThan(3.9);
      expect(out.wcag.ratio).toBeLessThan(4.1);
      expect(out.wcag.passes['4.5']).toBe(false);
      expect(out.measuredFg).toBe('#808080');
    });

    // The property behind the example: for any alpha, the ratio is that of the color the screen shows.
    it('measures the blended color for any alpha', () => {
      const bg = { r: 250, g: 244, b: 230 };
      const fg = { r: 20, g: 60, b: 160 };
      for (let n = 0; n < 50; n++) {
        const alpha = Math.round(((n + 1) / 51) * 100) / 100;
        const mix = (f: number, b: number) => Math.round(alpha * f + (1 - alpha) * b);
        const blended = formatHex({
          mode: 'rgb',
          r: mix(fg.r, bg.r) / 255,
          g: mix(fg.g, bg.g) / 255,
          b: mix(fg.b, bg.b) / 255,
        });
        const out = contrast({
          fg: `rgba(${fg.r},${fg.g},${fg.b},${alpha})`,
          bg: `rgb(${bg.r},${bg.g},${bg.b})`,
        });
        expect(out.wcag.ratio, `alpha ${alpha}`).toBeCloseTo(
          wcagContrast(blended, 'rgb(250,244,230)'),
          5,
        );
      }
    });
  });

  Scenario('returns-the-new-ratio-with-a-fix', ({ Given, When, Then }) => {
    let out: any;
    Given('a failing pair', () => {});
    When('contrast is checked with a fix requested', () => {
      out = contrast({ fg: '#aaaaaa', bg: '#ffffff', fix: 'fg' });
    });
    Then('the fix comes with the ratio and levels it reaches', () => {
      expect(out.fix.reached).toBe(true);
      expect(out.fix.ratio).toBeCloseTo(wcagContrast(out.fix.fixedValue, '#ffffff'), 5);
      expect(out.fix.ratio).toBeGreaterThanOrEqual(4.5);
      expect(out.fix.passes).toEqual({ '3': true, '4.5': true, '7': false });
    });

    it('measures a fixed background against the foreground', () => {
      const bgFix = contrast({ fg: '#777777', bg: '#808080', fix: 'bg' });
      expect(bgFix.fix.ratio).toBeCloseTo(wcagContrast('#777777', bgFix.fix.fixedValue), 5);
    });
  });

  Scenario('refuses-a-translucent-background', ({ Given, When, Then }) => {
    let result: ReturnType<typeof contrastTool.input.safeParse>;
    Given('a background with alpha below 1', () => {});
    When('contrast is checked', () => {
      result = contrastTool.input.safeParse({ fg: '#000000', bg: 'rgba(255,255,255,0.5)' });
    });
    Then('the tool says it needs the opaque color underneath, and passes nothing', () => {
      expect(result.success).toBe(false);
      const issue = result.error!.issues[0];
      expect(issue.path).toEqual(['bg']);
      expect(issue.message).toMatch(/opaque color underneath/);
    });
  });

  Scenario(
    'tells-a-pair-everyone-confuses-from-a-color-vision-problem',
    ({ Given, When, Then }) => {
      let out: any;
      Given('the pair #ff0000 and #ff0001', () => {});
      When('color vision is checked', () => {
        out = vision({ colors: ['#ff0000', '#ff0001'] });
      });
      Then(
        'the result says the pair is indistinguishable for everyone, not only under a deficiency',
        () => {
          expect(out.passes).toBe(false);
          expect(out.indistinguishable).toHaveLength(1);
          expect(out.indistinguishable[0]).toMatchObject({ a: '#ff0000', b: '#ff0001' });
          expect(out.indistinguishable[0].fix.to).toMatch(/^#/);
          for (const r of out.results) expect(r.confusable).toEqual([]);
        },
      );
    },
  );
});
