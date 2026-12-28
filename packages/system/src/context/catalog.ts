// From ../prism src/data/catalog.ts at e84c223.
import { posix } from 'node:path';
import {
  ComponentEntry,
  DecisionNote,
  FeedbackNote,
  SwashJson,
  TOKEN_FILE,
  UserFlow,
  parseFrontMatter,
  parseTokens,
  readSections,
  readStates,
  readSteps,
  sectionText,
  type ListedFile,
  type ProjectFiles,
} from '@swash/design';
import type { z } from 'zod';

/**
 * The design folder as context reads it: component entries with their use texts, decision notes, feedback
 * notes, contracts, flows, the main tokens and each theme's tokens, and the settings. The folder must already
 * be valid; this only reads it.
 */
export async function readCatalog(files: ProjectFiles, listed: readonly ListedFile[]) {
  const components: {
    file: string;
    entry: ComponentEntry;
    useFor: string;
    doNotUseFor: string;
    body: string;
  }[] = [];
  const notes: { file: string; feedback: FeedbackNote; note: string }[] = [];
  const decisions: { file: string; note: z.infer<typeof DecisionNote>; why: string }[] = [];
  const contracts = new Map<
    string,
    {
      id: string;
      file: string;
      states: { state: string; trigger: string; shows: string; actions: string; exit: string }[];
      keyboard: string;
      announcements: string;
      failure: string;
    }
  >();
  const flows: {
    id: string;
    file: string;
    goal: string;
    steps: string[];
    failurePaths: string;
    components: string[];
    contracts: string[];
  }[] = [];
  const tokenFiles: { file: string; data: unknown }[] = [];
  const themeFiles = new Map<string, { file: string; data: unknown }[]>();
  let settings: SwashJson = {};
  for (const { file } of listed) {
    if (file === 'design/swash.json')
      settings = SwashJson.parse(JSON.parse(await files.read(file)));
    else if (TOKEN_FILE.test(file))
      tokenFiles.push({ file, data: JSON.parse(await files.read(file)) as unknown });
    else if (/^design\/tokens\/themes\/[^/]+\/[^/]+\.json$/.test(file)) {
      const name = file.split('/')[3] ?? '';
      themeFiles.set(name, [
        ...(themeFiles.get(name) ?? []),
        { file, data: JSON.parse(await files.read(file)) as unknown },
      ]);
    } else if (/^design\/(contracts|flows)\/[^/]+\.md$/.test(file)) {
      const id = posix.basename(file, '.md');
      const parsed = parseFrontMatter(await files.read(file), id);
      if ('problem' in parsed) continue;
      const sections = readSections(parsed.body);
      if (file.startsWith('design/contracts/')) {
        const states = readStates(sectionText(sections, 'States')).rows.map((row) => ({
          state: row[0] ?? '',
          trigger: row[1] ?? '',
          shows: row[2] ?? '',
          actions: row[3] ?? '',
          exit: row[4] ?? '',
        }));
        contracts.set(id, {
          id,
          file,
          states,
          keyboard: sectionText(sections, 'Keyboard and focus'),
          announcements: sectionText(sections, 'Announcements'),
          failure: sectionText(sections, 'Failure and recovery'),
        });
      } else {
        const flow = UserFlow.parse(parsed.data);
        flows.push({
          id,
          file,
          goal: sectionText(sections, 'Goal'),
          steps: readSteps(sectionText(sections, 'Steps')),
          failurePaths: sectionText(sections, 'Failure paths'),
          components: flow.components ?? [],
          contracts: flow.contracts ?? [],
        });
      }
    } else if (/^design\/feedback\/[^/]+\.md$/.test(file)) {
      const parsed = parseFrontMatter(await files.read(file), posix.basename(file, '.md'));
      if (!('problem' in parsed))
        notes.push({
          file,
          feedback: FeedbackNote.parse(parsed.data),
          note: sectionText(readSections(parsed.body), 'Note'),
        });
    } else if (/^design\/(components|decisions)\/[^/]+\.md$/.test(file)) {
      const parsed = parseFrontMatter(await files.read(file), posix.basename(file, '.md'));
      if ('problem' in parsed) continue;
      if (file.startsWith('design/components/')) {
        const sections = readSections(parsed.body);
        components.push({
          file,
          body: parsed.body,
          entry: ComponentEntry.parse(parsed.data),
          useFor: sectionText(sections, 'use it for'),
          doNotUseFor: sectionText(sections, 'do not use it for'),
        });
      } else
        decisions.push({ file, note: DecisionNote.parse(parsed.data), why: parsed.body.trim() });
    }
  }
  const tokens = parseTokens(tokenFiles).tokens;
  const themes = new Map(
    [...themeFiles]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, files]) => [name, parseTokens(files, tokens).tokens]),
  );
  return {
    components,
    decisions,
    notes,
    contracts,
    flows,
    tokens,
    themes,
    settings,
  };
}
