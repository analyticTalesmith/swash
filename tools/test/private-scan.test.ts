import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { checkCommitHeader, makeScanner, parseTerms, scanDiff } from '../private-scan/lib.mjs';

// Fixtures are joined from pieces at run time, so this file never holds text the scan itself refuses.
const USERS = 'Us' + 'ers';
const HOME = `C:\\${USERS}\\someone`;
const mail = (name: string, domain: string) => [name, domain].join('@');

describe('private-data scan', () => {
  const scan = makeScanner({ home: HOME, privateTerms: ['Vesta', 'Acme Corp'] });

  it('finds the home folder in every spelling', () => {
    for (const text of [
      `${HOME}\\x`,
      `C:/${USERS}/someone/x`,
      `/c/${USERS}/someone/x`,
      HOME.replaceAll('\\', '\\\\'),
    ]) {
      expect(scan(text)).toContain('home path');
    }
  });

  it('finds any user folder path, email address and secret', () => {
    expect(scan(`see D:/${USERS}/other/notes`)).toContain('user folder path');
    expect(scan(`cd /${'ho' + 'me'}/other/src`)).toContain('user folder path');
    expect(scan(`write to ${mail('person', 'company.io')}`)).toContain('email address');
    expect(scan(`key ${'sk-' + 'ant-'}abcdefghijklmnopqrstu`)).toContain('secret');
  });

  it('lets example.com addresses and repo-relative paths through', () => {
    expect(scan('mail a@example.com about ../swash/docs')).toEqual([]);
  });

  it('matches private terms as whole words, ignoring case', () => {
    expect(scan('built for vesta')).toEqual(['private term']);
    expect(scan('worked at ACME CORP.')).toEqual(['private term']);
    expect(scan('a vestibule light')).toEqual([]);
    expect(scan('acme corporation')).toEqual([]);
  });

  it('ignores terms shorter than three characters, comments and blank lines', () => {
    expect(parseTerms('# list\n\nab\n  Vesta  \n')).toEqual(['ab', 'Vesta']);
    expect(makeScanner({ privateTerms: ['ab'] })('ab cd')).toEqual([]);
  });

  it('reports added lines of a diff with file and line, never the text', () => {
    const diff = [
      '+++ b/docs/a.md',
      '@@ -0,0 +3,2 @@',
      '+fine',
      `+mail ${mail('person', 'company.io')}`,
      `-${mail('person', 'old.io')}`,
    ].join('\n');
    expect(scanDiff(diff, scan)).toEqual([{ kind: 'email address', where: 'docs/a.md', line: 4 }]);
  });
});

describe('commit message header', () => {
  it('accepts conventional headers', () => {
    for (const header of [
      'feat: add a tool',
      'fix(api)!: refuse bad tokens',
      'spike(object-model): gate',
      'chore: x\n\nbody',
    ]) {
      expect(checkCommitHeader(header)).toBeNull();
    }
  });

  it("accepts git's own merge, revert and fixup messages", () => {
    for (const header of ["Merge branch 'chore/x'", 'Revert "feat: x"', 'fixup! feat: x']) {
      expect(checkCommitHeader(header)).toBeNull();
    }
  });

  it('refuses other headers, with the reason', () => {
    expect(checkCommitHeader('added stuff')).toMatch(/type/);
    expect(checkCommitHeader('Feat: capitalised type')).toMatch(/type/);
    expect(checkCommitHeader('feat:no space')).toMatch(/type/);
    expect(checkCommitHeader(`feat: ${'x'.repeat(100)}`)).toMatch(/100/);
    expect(checkCommitHeader('# only a comment\n')).toMatch(/empty/);
  });
});
