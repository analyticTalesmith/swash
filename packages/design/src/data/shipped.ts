import { fileURLToPath } from 'node:url';
import type { Rule } from '../schemas/rule';
import { loadRules, parseRules } from './rules';

// apps/local's build embeds the shipped rule files here, as JSON text of [{ file, text }], so the plugin ships
// one file with no rules folder beside it.
declare const SWASH_RULES: string | undefined;

/**
 * The rule records that ship with Swash, in `packages/design/rules/`. Override with DESIGN_RULES_DIR to read
 * them from another folder.
 */
export function shippedRulesDir(): string {
  // fileURLToPath, not URL.pathname: the path must be decoded, or a folder name with a space breaks it.
  return process.env.DESIGN_RULES_DIR ?? fileURLToPath(new URL('../../rules', import.meta.url));
}

/** The shipped rules: embedded in a bundled build, read from `shippedRulesDir()` otherwise. */
export async function loadShippedRules(): Promise<Rule[]> {
  return typeof SWASH_RULES === 'undefined'
    ? loadRules(shippedRulesDir(), 'shipped')
    : parseRules(JSON.parse(SWASH_RULES) as { file: string; text: string }[], 'shipped');
}
