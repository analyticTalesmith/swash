// From ../prism src/logic/catalog/context.ts at e84c223, with its input from ../prism src/schemas/context.ts.
// The input is parsed by the front door, so its messages are the ones Prism's context gave.
import { posix } from 'node:path';
import {
  DesignError,
  KNOWN_DETECTORS,
  Slug,
  TokenPattern,
  compareText,
  loadShippedRules,
  replacements,
  tokenName,
  tokenValue,
  validateProject,
  type FeedbackNote,
  type ProjectFiles,
  type Token,
} from '@swash/design';
import { corpus } from '../corpus';
import { z } from 'zod';
import { readCatalog } from './catalog';
import { words } from './words';

interface Gap {
  field: string;
  message: string;
}

interface TokenValue {
  path: string;
  type: string;
  cssVariable: string;
  value: string | null;
  /** Each extra theme's value, when it differs from the main theme's. */
  themes?: Record<string, string>;
}

interface DecisionAnswer {
  id: string;
  file: string;
  date: string;
  decision: string;
  reasonType: 'requirement' | 'evidence' | 'preference';
  why: string;
  /** The note that stands now, at the end of the chain, when another note replaced this one. */
  replacedBy?: string;
}

interface ContractAnswer {
  id: string;
  file: string;
  states: { state: string; trigger: string; shows: string; actions: string; exit: string }[];
  keyboard: string;
  announcements: string;
  failure: string;
}

interface FlowAnswer {
  id: string;
  file: string;
  goal: string;
  steps: string[];
  failurePaths: string;
  components: string[];
  contracts: string[];
  matched?: string[];
}

interface ComponentAnswer {
  id: string;
  file: string;
  aliases: string[];
  code?: string;
  export?: string;
  variants: string[];
  states: string[];
  useFor: string;
  doNotUseFor: string;
  tokens: TokenValue[];
  contracts: ContractAnswer[];
  decisions: DecisionAnswer[];
  gaps: Gap[];
  /** For a job: its words found in the component's id, aliases and use, and those in its "do not use". */
  matched?: string[];
  against?: string[];
}

interface TokenAnswer extends TokenValue {
  description?: string;
  matched: string[];
  decisions: DecisionAnswer[];
  gaps: Gap[];
}

interface NoteAnswer {
  id: string;
  file: string;
  status: 'open' | 'changed';
  date: string;
  target: FeedbackNote['target'];
  note: string;
}

export interface ContextAnswer {
  components: ComponentAnswer[];
  tokens: TokenAnswer[];
  flows: FlowAnswer[];
  decisions: DecisionAnswer[];
  notes: NoteAnswer[];
  gaps: Gap[];
}

const LIMIT = 'Limit must be a whole number from 1 to 20.';

export const ContextInput = z.strictObject({
  inFlight: z.boolean().optional().describe('List open and changed feedback notes.'),
  id: Slug.optional().describe('A component id.'),
  job: z
    .string()
    .min(1, 'Give a job in words.')
    .optional()
    .describe(
      'What you are about to build, in plain words, for example "confirm deleting a project".',
    ),
  limit: z
    .number({ error: LIMIT })
    .int(LIMIT)
    .min(1, LIMIT)
    .max(20, LIMIT)
    .default(5)
    .describe('The most components and the most tokens a job answer returns.'),
});

/** Lower case with spaces trimmed and runs of spaces made one, so a job can equal a name. */
const plain = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Finds what the design system says about a component (by id) or a job (by its words): components with their
 * states, tokens, contracts and the decisions behind them, matching tokens, flows, decisions and open feedback,
 * and the gaps in each entry. With `inFlight`, lists the open and changed feedback notes.
 */
export async function context(
  input: z.output<typeof ContextInput>,
  files: ProjectFiles,
): Promise<ContextAnswer> {
  const { id, job, limit, inFlight } = input;
  if (id === undefined && job === undefined && !inFlight)
    throw new DesignError('Give an id or a job.');
  if (
    (id !== undefined && job !== undefined) ||
    (inFlight && (id !== undefined || job !== undefined))
  )
    throw new DesignError('Give an id or a job, not both.');
  const location = await files.locate('design');
  const listed =
    'kind' in location && location.kind === 'folder' ? await files.list(['design']) : [];
  await validateProject(files, {
    shipped: await loadShippedRules(),
    detectors: KNOWN_DETECTORS,
    knowledge: corpus,
  });
  const catalog = await readCatalog(files, listed);
  catalog.components.sort((a, b) => compareText(a.entry.id, b.entry.id));
  const replaced = replacements(catalog.decisions.map(({ note }) => note));
  // Follows the chain to the note that stands now; `replacements` leaves loops out, so this ends.
  const standing = (id: string): string | undefined => {
    let current = id;
    for (let next = replaced.get(current); next !== undefined; next = replaced.get(current))
      current = next;
    return current === id ? undefined : current;
  };
  const answerDecision = ({ file, note, why }: (typeof catalog.decisions)[number]) => {
    const replacedBy = standing(note.id);
    return {
      id: note.id,
      file,
      date: note.date,
      decision: note.decision,
      reasonType: note.reasonType,
      why,
      ...(replacedBy === undefined ? {} : { replacedBy }),
    };
  };
  /** Orders a replaced decision after the current ones, so the choice that stands is read first. */
  const currentFirst = (a: string, b: string) => Number(replaced.has(a)) - Number(replaced.has(b));
  const gaps = listed.some(({ file }) => file === 'design/brand/brief.md')
    ? []
    : [{ field: 'design/brand/brief.md', message: 'is missing; the brief skill writes it' }];
  const notes = catalog.notes.flatMap(({ file, feedback, note }) =>
    feedback.status === 'accepted'
      ? []
      : [
          {
            id: feedback.id,
            file,
            status: feedback.status,
            date: feedback.date,
            target: feedback.target,
            note,
          },
        ],
  );
  if (inFlight)
    return {
      components: [],
      tokens: [],
      flows: [],
      decisions: [],
      notes: notes.sort((a, b) => compareText(b.date, a.date) || compareText(a.id, b.id)),
      gaps,
    };
  const decisions = (paths: string[]) =>
    catalog.decisions
      .filter(({ note }) => note.files.some((file) => paths.includes(posix.normalize(file))))
      .sort(
        (a, b) =>
          currentFirst(a.note.id, b.note.id) ||
          compareText(b.note.date, a.note.date) ||
          compareText(a.note.id, b.note.id),
      )
      .map(answerDecision);
  const value = (token: Token) => ({
    path: token.path,
    type: token.type,
    cssVariable: tokenName(token.path, catalog.settings),
    value: tokenValue(token.type, token.value, catalog.settings),
    ...(() => {
      const themes = Object.fromEntries(
        [...catalog.themes].flatMap(([name, tokens]) => {
          const override = tokens.find((item) => item.path === token.path);
          const value = override && tokenValue(override.type, override.value, catalog.settings);
          return value == null ? [] : [[name, value]];
        }),
      );
      return Object.keys(themes).length ? { themes } : {};
    })(),
  });
  const matches = (pattern: string, token: Token) =>
    TokenPattern.parse(pattern).endsWith('.*')
      ? token.path.startsWith(pattern.slice(0, -1))
      : token.path === pattern;
  const component = ({
    file,
    entry,
    useFor,
    doNotUseFor,
    body,
  }: (typeof catalog.components)[number]) => {
    const tokens = catalog.tokens.filter((token) =>
      (entry.tokens ?? []).some((pattern) => matches(pattern, token)),
    );
    const gaps: { field: string; message: string }[] = [];
    if (!useFor) gaps.push({ field: '(body)', message: 'has no "Use it for" section' });
    if (!doNotUseFor) gaps.push({ field: '(body)', message: 'has no "Do not use it for" section' });
    if (!entry.code)
      gaps.push({ field: 'code', message: 'is not given; say which file holds the component' });
    if (!entry.states?.length)
      gaps.push({ field: 'states', message: "is not given; list the component's states" });
    for (const [index, pattern] of (entry.tokens ?? []).entries())
      if (!catalog.tokens.some((token) => matches(pattern, token)))
        gaps.push({ field: `tokens.${index}`, message: `"${pattern}" matches no token` });
    for (const [index, contract] of (entry.contracts ?? []).entries())
      if (!catalog.contracts.has(contract))
        gaps.push({
          field: `contracts.${index}`,
          message: `"${contract}" has no file design/contracts/${contract}.md`,
        });
    const descriptions = [
      body,
      ...(entry.contracts ?? []).flatMap(
        (id) => catalog.contracts.get(id)?.states.map((state) => state.state) ?? [],
      ),
    ].map(words);
    for (const [index, state] of (entry.states ?? []).entries()) {
      const stateWords = words(state);
      if (
        !descriptions.some((description) => stateWords.every((word) => description.includes(word)))
      )
        gaps.push({
          field: `states.${index}`,
          message: `"${state}" is not described; say what it looks like and what the person can do`,
        });
    }
    if ((entry.states?.length ?? 0) > 1 && !entry.contracts?.length)
      gaps.push({
        field: 'contracts',
        message:
          'is not given, though the component has more than one state; name the contract that says how they change',
      });
    for (const match of doNotUseFor.matchAll(/`([^`]+)`/g)) {
      const named = match[1] ?? '';
      if (
        Slug.safeParse(named).success &&
        !catalog.components.some(({ entry }) => entry.id === named)
      )
        gaps.push({
          field: '(body)',
          message: `"Do not use it for" names "${named}", which has no entry in design/components/`,
        });
    }
    return {
      id: entry.id,
      file,
      aliases: entry.aliases ?? [],
      ...(entry.code === undefined ? {} : { code: entry.code }),
      ...(entry.export === undefined ? {} : { export: entry.export }),
      variants: entry.variants ?? [],
      states: entry.states ?? [],
      useFor,
      doNotUseFor,
      tokens: tokens.map(value),
      contracts: (entry.contracts ?? []).flatMap((id) => {
        const contract = catalog.contracts.get(id);
        return contract ? [contract] : [];
      }),
      decisions: decisions([
        file,
        ...(entry.code ? [posix.normalize(entry.code)] : []),
        ...tokens.map((token) => token.file),
      ]),
      gaps,
    };
  };
  if (id !== undefined) {
    const found = catalog.components.find((item) => item.entry.id === id);
    if (!found)
      throw new DesignError(
        catalog.components.length
          ? `No component "${id}". Components: ${catalog.components.map((item) => item.entry.id).join(', ')}.`
          : 'There are no component entries in design/components/.',
      );
    return {
      components: [component(found)],
      tokens: [],
      decisions: [],
      notes: [],
      gaps,
      flows: catalog.flows
        .filter((flow) => flow.components.includes(id))
        .sort((a, b) => compareText(a.id, b.id)),
    };
  }
  const query = words(job ?? '');
  const components = catalog.components
    .map((item) => {
      const positive = words([item.entry.id, ...(item.entry.aliases ?? []), item.useFor].join(' '));
      const negative = words(item.doNotUseFor);
      const matched = query.filter((word) => positive.includes(word));
      const against = query.filter((word) => !positive.includes(word) && negative.includes(word));
      const exact = [item.entry.id, ...(item.entry.aliases ?? [])].some(
        (name) => plain(name) === plain(job ?? ''),
      );
      return {
        answer: { ...component(item), matched, against },
        score: matched.length - against.length,
        exact,
      };
    })
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        Number(b.exact) - Number(a.exact) ||
        b.score - a.score ||
        compareText(a.answer.id, b.answer.id),
    )
    .slice(0, limit)
    .map((item) => item.answer);
  const tokens = catalog.tokens
    .map((token) => ({
      token,
      matched: query.filter((word) =>
        words(`${token.path} ${token.description ?? ''}`).includes(word),
      ),
    }))
    .filter((item) => item.matched.length > 0)
    .sort((a, b) => b.matched.length - a.matched.length || compareText(a.token.path, b.token.path))
    .slice(0, limit)
    .map(({ token, matched }) => ({
      ...value(token),
      ...(token.description === undefined ? {} : { description: token.description }),
      matched,
      decisions: decisions([token.file]),
      gaps:
        token.description === undefined
          ? [{ field: '$description', message: 'is not given; say what the token is for' }]
          : [],
    }));
  const flows = catalog.flows
    .map((flow) => ({
      ...flow,
      matched: query.filter((word) =>
        words([flow.id, flow.goal, ...flow.steps].join(' ')).includes(word),
      ),
    }))
    .filter((flow) => flow.matched.length > 0)
    .sort((a, b) => b.matched.length - a.matched.length || compareText(a.id, b.id))
    .slice(0, limit);
  const rankedDecisions = catalog.decisions
    .map((item) => ({
      item,
      score: query.filter((word) =>
        words(
          [
            item.note.id,
            item.note.decision,
            ...item.note.considered.map((option) => option.option),
          ].join(' '),
        ).includes(word),
      ).length,
      inId: query.filter((word) => words(item.note.id).includes(word)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        currentFirst(a.item.note.id, b.item.note.id) ||
        b.score - a.score ||
        b.inId - a.inId ||
        compareText(a.item.note.id, b.item.note.id),
    )
    .slice(0, limit)
    .map(({ item }) => answerDecision(item));
  const rankedNotes = notes
    .map((item) => ({
      item,
      score: query.filter((word) =>
        words([item.id, item.note, JSON.stringify(item.target)].join(' ')).includes(word),
      ).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || compareText(a.item.id, b.item.id))
    .slice(0, limit)
    .map(({ item }) => item);
  return { components, tokens, flows, decisions: rankedDecisions, notes: rankedNotes, gaps };
}
