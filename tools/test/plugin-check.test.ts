import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// prettier-ignore
// @ts-expect-error: plain ESM tool without type declarations
import { checkInternalText, checkPlugin, checkSkillNames, readProjectCards } from '../plugin-check/lib.mjs';

const MANIFEST = { '.claude-plugin/plugin.json': '{"name":"swash","description":"Design tools"}' };

describe('plugin check', () => {
  // The public copy has no board, so there are no card ids to look for (ADR 0026).
  it('reads no cards where there is no board, and still refuses the other internal words', () => {
    const repo = mkdtempSync(path.join(tmpdir(), 'no-board-'));
    try {
      expect(() => readProjectCards(repo)).not.toThrow();
      expect(
        checkInternalText({ 'skills/a/SKILL.md': '| Plain words | - |\nA held-out check.' }, []),
      ).toEqual([expect.stringMatching(/^skills\/a\/SKILL\.md:2: .*held-out/)]);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

  it('refuses a missing or broken manifest', () => {
    expect(checkPlugin({})).toEqual(['.claude-plugin/plugin.json: missing']);
    expect(checkPlugin({ '.claude-plugin/plugin.json': '{' })).toEqual([
      '.claude-plugin/plugin.json: not valid JSON',
    ]);
    expect(checkPlugin({ '.claude-plugin/plugin.json': '{"name":"swash"}' })).toEqual([
      '.claude-plugin/plugin.json: missing "description"',
    ]);
  });

  it('refuses a broken .mcp.json and a skill with no front matter', () => {
    const files = { ...MANIFEST, '.mcp.json': '{', 'skills/a/SKILL.md': '# A\n' };
    expect(checkPlugin(files)).toEqual([
      '.mcp.json: not valid JSON',
      'skills/a/SKILL.md: no front matter',
    ]);
  });

  it('finds package imports in every import form, and allows built-ins and relative files', () => {
    const script = [
      "import 'node:fs';",
      "import { a } from './a.mjs';",
      "export { b } from '../b.mjs';",
      "export * from 'zod';",
      "const c = require('lodash');",
      "import 'side-effect';",
    ].join('\n');
    const files = { ...MANIFEST, 'scripts/s.mjs': script, 'scripts/a.mjs': '', 'b.mjs': '' };
    expect(checkPlugin(files)).toEqual([
      expect.stringContaining('"zod"'),
      expect.stringContaining('"lodash"'),
      expect.stringContaining('"side-effect"'),
    ]);
  });

  it('refuses a manifest that is not an object, and a skill field that is an empty quoted string', () => {
    for (const text of ['null', '[]', '"swash"']) {
      expect(checkPlugin({ '.claude-plugin/plugin.json': text })).toEqual([
        '.claude-plugin/plugin.json: not a JSON object',
      ]);
    }
    const skill = ['---', 'name: a', 'description: ""', '---', ''].join('\n');
    expect(checkPlugin({ ...MANIFEST, 'skills/a/SKILL.md': skill })).toEqual([
      'skills/a/SKILL.md: front matter has no "description"',
    ]);
  });

  it('finds a missing hook script however the command quotes the root, and in args', () => {
    const ROOT = '${CLAUDE_PLUGIN_ROOT}';
    const hooks = (hook: object) =>
      JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: 'command', ...hook }] }] } });
    for (const hook of [
      { command: `node "${ROOT}"/scripts/x.mjs` },
      { command: `node '${ROOT}/scripts/x.mjs'` },
      { command: 'node', args: [`${ROOT}/scripts/x.mjs`] },
    ]) {
      expect(checkPlugin({ ...MANIFEST, 'hooks/hooks.json': hooks(hook) })).toEqual([
        'hooks/hooks.json: the Stop hook runs scripts/x.mjs, which does not exist',
      ]);
    }
  });

  it('reports a malformed hook event instead of throwing', () => {
    const files = { ...MANIFEST, 'hooks/hooks.json': '{"hooks":{"Stop":{"hooks":[]}}}' };
    expect(checkPlugin(files)).toEqual(['hooks/hooks.json: the Stop event is not a list']);
  });

  it('finds package imports hidden by comments, template literals or computed specifiers', () => {
    const BT = '`';
    const script = [
      'import { /* note */ a } from "zod";',
      `import b from ${BT}yaml${BT};`,
      "import c from 'node:path'; // from 'fake-in-comment'",
      "const d = 'http://example.com'; import e from './e.mjs';",
      'const f = await import(name);',
      `const g = require(${BT}$` + `{base}/h${BT});`,
    ].join('\n');
    expect(checkPlugin({ ...MANIFEST, 'scripts/s.mjs': script, 'scripts/e.mjs': '' })).toEqual([
      expect.stringContaining('"zod"'),
      expect.stringContaining('"yaml"'),
      expect.stringContaining('a computed specifier'),
      expect.stringContaining('a computed specifier'),
    ]);
  });

  it('finds package imports after regex literals with quotes or comment marks, and inside templates', () => {
    const BT = '`';
    const cases = [
      `const fence = /${BT}${BT}${BT}/;\nimport z from 'zod';`,
      `const q = /'/;\nimport z from 'zod';`,
      `const q = /"/;\nimport z from 'zod';`,
      `const c = /\\/\\*/;\nimport z from 'zod';`,
      `const c = /a\\/\\/b/;\nimport z from 'zod';`,
      `const t = ${BT}$` + `{await import('zod')}${BT};`,
    ];
    cases.push("console.log(require('zod'));");
    for (const script of cases) {
      expect(checkPlugin({ ...MANIFEST, 'scripts/s.mjs': script }), script).toEqual([
        expect.stringContaining('"zod"'),
      ]);
    }
  });

  it('refuses a script that does not parse, and node:module', () => {
    expect(checkPlugin({ ...MANIFEST, 'scripts/s.mjs': 'import {' })).toEqual([
      "scripts/s.mjs: does not parse, so its imports can't be checked",
    ]);
    const script = "import { createRequire } from 'node:module';";
    expect(checkPlugin({ ...MANIFEST, 'scripts/s.mjs': script })).toEqual([
      expect.stringContaining('"node:module"'),
    ]);
  });

  it('accepts the built local server and tune script in dist/, and still refuses a package import in plugin source', () => {
    const built = "import { createRequire } from 'node:module';\nimport { z } from 'zod';";
    const files = {
      ...MANIFEST,
      'dist/swash-local.js': built,
      'dist/swash-tune.js': built,
      'dist/swash-tune.mjs': "import 'zod';",
      'dist/other.js': "import 'zod';",
      'scripts/s.mjs': "import 'zod';",
    };
    expect(checkPlugin(files)).toEqual([
      expect.stringMatching(/^dist\/swash-tune\.mjs: imports "zod"/),
      expect.stringMatching(/^dist\/other\.js: imports "zod"/),
      expect.stringMatching(/^scripts\/s\.mjs: imports "zod"/),
    ]);
  });

  it('refuses a relative import that leaves the plugin folder', () => {
    const files = {
      ...MANIFEST,
      'scripts/lib/a.mjs': ["import '../b.mjs';", "import '../../../packages/x.mjs';"].join('\n'),
      'scripts/b.mjs': '',
    };
    expect(checkPlugin(files)).toEqual([
      'scripts/lib/a.mjs: imports "../../../packages/x.mjs", which is outside the plugin folder; an install copies only plugin/',
    ]);
  });

  it('refuses a relative import of a file the plugin does not have', () => {
    const files = {
      ...MANIFEST,
      'scripts/a.mjs': ["import './lib/b.mjs';", "import './missing.mjs';", "import './lib';"].join(
        '\n',
      ),
      'scripts/lib/b.mjs': '',
    };
    expect(checkPlugin(files)).toEqual([
      'scripts/a.mjs: imports "./missing.mjs", which is not in the plugin; the script would fail to load',
      'scripts/a.mjs: imports "./lib", which is not in the plugin; the script would fail to load',
    ]);
  });

  it('refuses a skill whose name is not its folder, and a link to a file the plugin does not have', () => {
    const skill = [
      '---',
      'name: b',
      'description: Use when.',
      '---',
      '',
      'See [c](../c/SKILL.md).',
    ].join('\n');
    expect(checkPlugin({ ...MANIFEST, 'skills/a/SKILL.md': skill })).toEqual([
      'skills/a/SKILL.md: its name "b" is not its folder "a"',
      'skills/a/SKILL.md: links to ../c/SKILL.md, which is not in the plugin',
    ]);
    const linked = { ...MANIFEST, 'skills/a/SKILL.md': skill.replace('name: b', 'name: a') };
    expect(
      checkPlugin({ ...linked, 'skills/c/SKILL.md': skill.replace('name: b', 'name: c') }),
    ).toEqual([]);
  });

  it('refuses a skill that types a length, ratio, percentage or duration', () => {
    const skill = (line: string) =>
      ['---', 'name: a', 'description: Use when.', '---', '', line].join('\n');
    for (const line of [
      'Keep 44px targets.',
      'Contrast of 4.5:1.',
      'At least 80 %.',
      'Wait 200ms.',
      'Use 1.5rem.',
    ]) {
      expect(checkPlugin({ ...MANIFEST, 'skills/a/SKILL.md': skill(line) }), line).toEqual([
        'skills/a/SKILL.md: types a threshold; name the rule that holds it instead ([rule: <id>])',
      ]);
    }
    expect(
      checkPlugin({ ...MANIFEST, 'skills/a/SKILL.md': skill('At a phone width (375).') }),
    ).toEqual([]);
  });

  it('refuses an MCP server that runs a file the plugin does not have', () => {
    const mcp = (file: string) =>
      JSON.stringify({
        mcpServers: { local: { command: 'node', args: [`$` + `{CLAUDE_PLUGIN_ROOT}/${file}`] } },
      });
    expect(checkPlugin({ ...MANIFEST, '.mcp.json': mcp('dist/server.js') })).toEqual([
      '.mcp.json: the local server runs dist/server.js, which does not exist',
    ]);
    expect(
      checkPlugin({ ...MANIFEST, '.mcp.json': mcp('dist/server.js'), 'dist/server.js': '' }),
    ).toEqual([]);
  });
});

describe('the tool and rule ids skills name', () => {
  const skill = (body: string) => ({
    'skills/a/SKILL.md': ['---', 'name: a', 'description: Use when.', '---', '', body].join('\n'),
  });
  const known = {
    tools: ['contrast', 'ramp', 'knowledge-search'],
    rules: ['text-contrast-minimum'],
    coming: { tools: { check: 'checks-module' }, rules: { 'off-system-colour': 'design-module' } },
    cards: { 'checks-module': 'ready', 'design-module': 'in-progress', 'local-server': 'done' },
  };

  it('accepts tools and rules in the registry or on the coming list, named alone or in a list', () => {
    const body = [
      'Use the `contrast` tool, then the `ramp` and `knowledge-search` tools.',
      'Run the `check` tool [rule: text-contrast-minimum] [rule: off-system-colour].',
    ].join('\n');
    expect(checkSkillNames(skill(body), known)).toEqual([]);
  });

  it('names each tool or rule a skill names that is neither registered nor coming', () => {
    const body = [
      'Use the `contrast`, `palette` and `ramp` tools, or the `knowledge` tool.',
      'Keep it short [rule: line-length-maximum].',
      'Run the `check` tool [rule: off-system-colour].',
    ].join('\n');
    expect(checkSkillNames(skill(body), known)).toEqual([
      'skills/a/SKILL.md: names the tool "palette", which is not in the registry or on the coming list',
      'skills/a/SKILL.md: names the tool "knowledge", which is not in the registry or on the coming list',
      'skills/a/SKILL.md: cites the rule "line-length-maximum", which is not a shipped rule or on the coming list',
    ]);
  });

  it('refuses a coming entry that has arrived, that no skill names, or whose card is done or missing', () => {
    const coming = {
      tools: { ramp: 'checks-module', check: 'local-server', unused: 'checks-module' },
      rules: { 'off-system-colour': 'no-such-card' },
    };
    const body = 'The `ramp` and `check` tools [rule: off-system-colour].';
    expect(checkSkillNames(skill(body), { ...known, coming })).toEqual([
      'coming list: the tool "ramp" is in the registry now; take it off the list',
      'coming list: the tool "check" waits on local-server, which is done; rename it in the skills or bring it in',
      'coming list: no skill names the tool "unused"; take it off the list',
      'coming list: the rule "off-system-colour" names the card no-such-card, which does not exist',
    ]);
  });
});

// Card design-thinking-core, scenario links-the-core-from-every-making-skill.
describe('the shared design-thinking core', () => {
  const CORE = 'skills/design-start/thinking.md';
  const core = [
    '# Thinking before the look',
    '',
    'A unit with no way on, or an error with no way back, strands the person.',
    '',
  ].join('\n');
  const skill = (name: string, body: string) =>
    `---\nname: ${name}\ndescription: Use when testing.\n---\n\n# ${name}\n\n${body}\n`;
  const LINK = 'Answer the [design-thinking core](../design-start/thinking.md) first.';
  const MAKING = [
    'brand-kit',
    'build',
    'deck',
    'directions',
    'document',
    'explainer',
    'figures',
    'layouts',
    'logo',
    'publication',
    'revise',
    'social-image',
    'video',
  ];
  // A plugin whose making skills all link the core before their first section.
  const linked = (): Record<string, string> => ({
    ...MANIFEST,
    [CORE]: core,
    ...Object.fromEntries(
      MAKING.map((m) => [
        `skills/design-${m}/SKILL.md`,
        skill(`design-${m}`, `${LINK}\n\n## Plan\n`),
      ]),
    ),
  });

  it('accepts making skills that link the core before their own steps, and a skill that makes nothing', () => {
    const files = {
      ...linked(),
      'skills/design-adopt/SKILL.md': skill('design-adopt', '## Adopt\n'),
    };
    expect(checkPlugin(files)).toEqual([]);
  });

  it('refuses a making skill that does not link the core, or links it only after its first step', () => {
    const files = {
      ...linked(),
      'skills/design-deck/SKILL.md': skill('design-deck', '## Plan the arc\n'),
      'skills/design-build/SKILL.md': skill('design-build', `## Settle the brief\n\n${LINK}\n`),
    };
    expect(checkPlugin(files)).toEqual([
      'skills/design-build/SKILL.md: does not link the design-thinking core (skills/design-start/thinking.md) before its first section',
      'skills/design-deck/SKILL.md: does not link the design-thinking core (skills/design-start/thinking.md) before its first section',
    ]);
  });

  it('refuses a making skill that is missing, so a renamed one is not left unchecked', () => {
    const files = linked();
    delete files['skills/design-deck/SKILL.md'];
    expect(checkPlugin(files)).toEqual([
      'skills/design-deck/SKILL.md: is a making skill but not in the plugin; update MAKING_SKILLS',
    ]);
  });

  it('refuses a skill that copies a sentence of the core instead of linking it', () => {
    const copied = 'A unit with no way on, or an error with no way back, strands the\nperson.';
    const files = {
      ...linked(),
      'skills/design-deck/SKILL.md': skill('design-deck', `${LINK}\n\n## Plan\n\n${copied}\n`),
    };
    expect(checkPlugin(files)).toEqual([
      'skills/design-deck/SKILL.md: repeats the design-thinking core ("A unit with no way on, or an error with no way back, strands the person."); link to it instead',
    ]);
  });
});
