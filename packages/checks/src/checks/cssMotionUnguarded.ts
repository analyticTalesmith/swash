// From ../prism src/logic/checks/cssMotionUnguarded.ts at e84c223.
import type { Source } from '../data/sourceCss';
import { position } from '../data/sourceCss';
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';

const moving =
  /(?:^|[\s,])(all|transform|translate|scale|rotate|top|right|bottom|left|inset|margin(?:-[a-z-]+)?|width|height)(?=$|[\s,])/i;

export function cssMotionUnguarded(source: Source, file: string, rule: Rule): Finding[] {
  if (source.reducedMotion) return [];
  return source.declarations.flatMap((decl) => {
    const value = decl.value.trim();
    const moves =
      (['animation', 'animation-name'].includes(decl.property) && value.toLowerCase() !== 'none') ||
      (['transition', 'transition-property'].includes(decl.property) && moving.test(value)) ||
      (decl.property === 'scroll-behavior' && value.toLowerCase() === 'smooth');
    if (!moves || !decl.motion || decl.motion.noPreference) return [];
    return [
      {
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector: 'css-motion-unguarded',
        location: { file, ...position(source.text, decl.motion.start) },
        observed: decl.motion.text,
        message:
          'moves with no reduced-motion version; add @media (prefers-reduced-motion: reduce)',
      },
    ];
  });
}
