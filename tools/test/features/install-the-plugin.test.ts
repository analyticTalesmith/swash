import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import {
  checkInternalText,
  checkPlugin,
  checkVersion,
  readProjectCards,
  readPluginFiles,
} from '../../plugin-check/lib.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/install-the-plugin.feature'));

// A minimal plugin that passes, as a map of path (relative to the plugin root) to text.
const base = (): Record<string, string> => ({
  '.claude-plugin/plugin.json': JSON.stringify({
    name: 'swash',
    description: 'Design tools',
    version: '0.1.0',
  }),
  'skills/plan/SKILL.md': '---\nname: plan\ndescription: Use when planning.\n---\n\n# Plan\n',
  'hooks/hooks.json': JSON.stringify({
    hooks: {
      Stop: [
        { hooks: [{ type: 'command', command: 'node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs' }] },
      ],
    },
  }),
  'scripts/gate.mjs': "import fs from 'node:fs';\nimport { x } from './lib/x.mjs';\n",
  'scripts/lib/x.mjs': 'export const x = 1;\n',
});

// @system scenarios are run by hand at review (CI has no Claude Code).
describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('accepts-a-well-formed-plugin', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      Given('the plugin folder as committed', () => {
        files = readPluginFiles(path.join(REPO, 'plugin'));
      });
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it reports no problems', () => {
        expect(problems).toEqual([]);
      });
    });

    Scenario('refuses-a-skill-without-a-description', ({ Given, When, Then }) => {
      const files = base();
      let problems: string[] = [];
      Given('a skill whose SKILL.md front matter has a name but no description', () => {
        files['skills/plan/SKILL.md'] = '---\nname: plan\n---\n\n# Plan\n';
      });
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it names the skill and the missing field', () => {
        expect(problems).toEqual([expect.stringMatching(/skills\/plan\/SKILL\.md.*description/)]);
      });
    });

    Scenario('refuses-a-hook-that-points-at-a-missing-script', ({ Given, When, Then }) => {
      const files = base();
      let problems: string[] = [];
      Given('hooks.json names a command under the plugin root that does not exist', () => {
        delete files['scripts/gate.mjs'];
      });
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it names the hook event and the missing file', () => {
        expect(problems).toEqual([expect.stringMatching(/Stop.*scripts\/gate\.mjs/)]);
      });
    });

    Scenario('refuses-a-plugin-script-that-imports-a-package', ({ Given, When, Then }) => {
      const files = base();
      let problems: string[] = [];
      Given(
        'a script under plugin/ that imports anything other than a node: built-in or a relative file',
        () => {
          files['scripts/gate.mjs'] = "import fs from 'fs';\nconst y = await import('yaml');\n";
        },
      );
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it names the script and the import', () => {
        expect(problems).toEqual([
          expect.stringMatching(/scripts\/gate\.mjs.*"fs"/),
          expect.stringMatching(/scripts\/gate\.mjs.*"yaml"/),
        ]);
      });
    });

    Scenario('lists-the-plugin-in-the-repo-marketplace', ({ When, Then }) => {
      let marketplace: { plugins: { name: string; source: string }[] } = { plugins: [] };
      When("the repo's marketplace file is read", () => {
        marketplace = JSON.parse(
          readFileSync(path.join(REPO, '.claude-plugin/marketplace.json'), 'utf8'),
        );
      });
      Then(
        'it lists one plugin named "swash" from "./plugin", and the plugin\'s own file is named "swash"',
        () => {
          expect(marketplace.plugins.map((p) => [p.name, p.source])).toEqual([
            ['swash', './plugin'],
          ]);
          const plugin = readPluginFiles(path.join(REPO, 'plugin'));
          expect(JSON.parse(plugin['.claude-plugin/plugin.json']).name).toBe('swash');
        },
      );
    });

    Scenario('starts-the-local-server-from-the-plugin-folder', ({ When, Then }) => {
      let files: Record<string, string> = {};
      When("the plugin's MCP file is read", () => {
        files = readPluginFiles(path.join(REPO, 'plugin'));
      });
      Then(
        'its swash-local server runs node on "${CLAUDE_PLUGIN_ROOT}/dist/swash-local.js", a file the plugin holds',
        () => {
          const server = JSON.parse(files['.mcp.json']).mcpServers['swash-local'];
          expect([server.command, ...server.args]).toEqual([
            'node',
            '${CLAUDE_PLUGIN_ROOT}/dist/swash-local.js',
          ]);
          expect(files).toHaveProperty(['dist/swash-local.js']);
        },
      );
    });

    Scenario('refuses-a-server-that-runs-a-missing-file', ({ Given, When, Then }) => {
      const files = base();
      let problems: string[] = [];
      Given(
        "the plugin's MCP file starts a server on a file under the plugin root that does not exist",
        () => {
          files['.mcp.json'] = JSON.stringify({
            mcpServers: {
              local: { command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/dist/gone.js'] },
            },
          });
        },
      );
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it names the server and the missing file', () => {
        expect(problems).toEqual([expect.stringMatching(/local server.*dist\/gone\.js/)]);
      });
    });

    Scenario('refuses-a-plugin-that-declares-a-remote-connector', ({ Given, When, Then }) => {
      const files = base();
      let problems: string[] = [];
      Given(
        "the plugin's connector file declares a server whose address is not on this machine",
        () => {
          files['.mcp.json'] = JSON.stringify({
            mcpServers: { hosted: { type: 'http', url: 'https://swash.example/mcp' } },
          });
        },
      );
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it fails and names that connector', () => {
        expect(problems).toEqual([expect.stringMatching(/hosted.*https:\/\/swash\.example\/mcp/)]);
      });
    });

    Scenario('passes-a-plugin-with-only-the-local-server', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      Given(
        "the plugin's connector file declares only the local server, run with node from the plugin's own folder",
        () => {
          files = readPluginFiles(path.join(REPO, 'plugin'));
          expect(Object.keys(JSON.parse(files['.mcp.json']).mcpServers)).toEqual(['swash-local']);
        },
      );
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it passes', () => {
        expect(problems).toEqual([]);
      });
    });

    Scenario('refuses-a-plugin-version-that-differs-from-the-package', ({ Given, When, Then }) => {
      const files = base();
      let root: { version?: string } = {};
      let problems: string[] = [];
      Given('the plugin manifest and the root package name different versions', () => {
        root = { version: '0.2.0' };
      });
      When('the plugin check runs', () => {
        problems = checkVersion(files, root);
      });
      Then('it fails and names both versions', () => {
        expect(problems).toEqual([expect.stringMatching(/plugin\.json.*0\.1\.0.*0\.2\.0/)]);
        // The repo as committed: the two agree.
        const committed = JSON.parse(readFileSync(path.join(REPO, 'package.json'), 'utf8'));
        expect(checkVersion(readPluginFiles(path.join(REPO, 'plugin')), committed)).toEqual([]);
      });
    });

    Scenario('refuses-an-unquoted-plugin-root-path', ({ Given, When, Then }) => {
      const files = base();
      let problems: string[] = [];
      Given('a skill with a command that uses the plugin root path unquoted', () => {
        files['skills/plan/SKILL.md'] +=
          '\nRun `node "${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs"`.\n' +
          'Then run `node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs --all`.\n';
      });
      When('the plugin is checked', () => {
        problems = checkPlugin(files);
      });
      Then('the check names the file and line', () => {
        expect(problems).toEqual([expect.stringMatching(/^skills\/plan\/SKILL\.md:9: .*unquoted/)]);
      });
    });
    Scenario('refuses-a-card-id-in-shipped-text', ({ Given, When, Then }) => {
      const files = base();
      const cards = ['owner-makes-the-design-calls', 'plan', 'gate'];
      let problems: string[] = [];
      Given('a skill file that names a card id', () => {
        files['skills/plan/SKILL.md'] +=
          '\nThe `plan` skill runs `scripts/gate.mjs`.\n' +
          'Take it from the stakes (owner-makes-the-design-calls).\n' +
          'It met every held-out check.\n';
      });
      When('the plugin is checked', () => {
        problems = checkInternalText(files, cards);
      });
      Then('the check names the file and line', () => {
        expect(problems).toEqual([
          expect.stringMatching(/^skills\/plan\/SKILL\.md:9: .*owner-makes-the-design-calls/),
          expect.stringMatching(/^skills\/plan\/SKILL\.md:10: .*held-out/),
        ]);
        // The plugin as committed, against the real cards.
        const shipped = readPluginFiles(path.join(REPO, 'plugin'));
        const ids = Object.keys(readProjectCards(REPO));
        expect(checkInternalText(shipped, ids)).toEqual([]);
      });
    });
  },
  { excludeTags: ['system'] },
);
