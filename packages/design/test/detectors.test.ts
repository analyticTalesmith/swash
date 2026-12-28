// The catalogue is the vocabulary of rule records: every shipped rule must name detectors it knows.
import { describe, expect, it } from 'vitest';
import { KNOWN_DETECTORS, loadRules, shippedRulesDir } from '../src';

describe('the detector catalogue', () => {
  it('knows every detector the shipped rules name, with the kind they give it', async () => {
    const named = (await loadRules(shippedRulesDir(), 'shipped')).flatMap(({ record }) =>
      record.detectors.map(({ id, kind }) => ({ rule: record.id, id, kind })),
    );
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(({ id, kind }) => KNOWN_DETECTORS.get(id)?.kind !== kind)).toEqual([]);
  });
});
