// From ../prism src/logic/checks/cssFontSizeUnit.ts at e84c223.
import { DEFAULT_ROOT_PX } from '../rootSize';
import type { Root } from 'postcss';
import { cssFontSizeUnitParams, DesignError } from '@swash/design';
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';
import type { StaticDetector } from './staticDetector';

const SINGLE_SIZE = /^(\d*\.?\d+)([a-z%]+)$/i;
const ID = 'css-font-size-unit';

export const cssFontSizeUnit: StaticDetector = {
  id: ID,
  format: 'css',
  params: cssFontSizeUnitParams,
  run(root: Root, file: string, rule: Rule): Finding[] {
    const parsed = cssFontSizeUnitParams.safeParse(rule.record.params);
    if (!parsed.success) {
      throw new DesignError(
        `The rule "${rule.record.id}" has params this detector cannot use: ${parsed.error.issues[0]?.message ?? ''}.`,
      );
    }
    const { allowedUnits, minimumRem } = parsed.data;
    const findings: Finding[] = [];

    root.walkDecls(/^font-size$/i, (decl) => {
      const match = SINGLE_SIZE.exec(decl.value.trim());
      if (!match?.[1] || !match[2]) return;
      const value = Number(match[1]);
      const unit = match[2].toLowerCase();
      const report = (message: string, fix?: Finding['fix']): void => {
        findings.push({
          ruleId: rule.record.id,
          tier: rule.record.tier,
          layer: rule.layer,
          detector: ID,
          location: {
            file,
            line: decl.source?.start?.line ?? 1,
            column: decl.source?.start?.column ?? 1,
          },
          observed: decl.toString(),
          message,
          ...(fix ? { fix } : {}),
        });
      };

      if (unit === 'px') {
        const rem = Number((value / DEFAULT_ROOT_PX).toFixed(4));
        if (rem < minimumRem) {
          report(
            `Text size is set in px, and ${value}px is ${rem}rem, below the minimum of ${minimumRem}rem; choose a size from the type scale.`,
          );
        } else {
          report("Text size is set in px, so it ignores the reader's text size setting.", {
            replacement: decl.clone({ value: `${rem}rem` }).toString(),
            note: `${value}px at the default root size of ${DEFAULT_ROOT_PX}px`,
          });
        }
      } else if (!allowedUnits.includes(unit)) {
        report(`Text size is set in ${unit}; use one of ${allowedUnits.join(', ')}.`);
      } else if (unit === 'rem' && value < minimumRem) {
        report(`Text size ${value}rem is below the minimum of ${minimumRem}rem.`);
      }
    });
    return findings;
  },
};
