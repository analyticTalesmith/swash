import { filmTimes, VideoPlan, type Rule } from '@swash/design';
import { position } from '../data/sourceCss';
import type { Finding } from '../schemas/finding';

const words = new Intl.Segmenter('en', { granularity: 'word' });
const countWords = (lines: readonly string[]) =>
  lines.reduce(
    (sum, line) => sum + [...words.segment(line)].filter((part) => part.isWordLike).length,
    0,
  );

/**
 * The frames of a video's plan whose new words are held for less than it takes to read them once. A line that stays
 * over several frames has all of that time; a move's time counts only then, since the words may still be arriving.
 */
export function filmWords(text: string, file: string, rule: Rule): Finding[] {
  const plan = VideoPlan.safeParse(JSON.parse(text));
  // A plan that doesn't read is the design folder's to report.
  if (!plan.success) return [];
  const film = filmTimes(plan.data);
  const perWord = Number(rule.record.params.secondsPerWord);
  return film.flatMap(({ frame, from, to }, i) => {
    const fresh = frame.words.filter((line) => !film[i - 1]?.frame.words.includes(line));
    const leaves = (line: string) => {
      const gone = film.findIndex((later, k) => k > i && !later.frame.words.includes(line));
      return film.at(gone < 0 ? -1 : gone - 1)!.to;
    };
    // What leaves by a moment has to have been read by then, whatever stays on after it.
    const [short] = [...new Set(fresh.map(leaves))]
      .sort((a, b) => a - b)
      .map((until) => {
        const count = countWords(fresh.filter((line) => leaves(line) <= until));
        return { until, count, held: Math.round((until - from) * 1000) / 1000 };
      })
      .filter(({ count, held }) => held < count * perWord);
    if (!short) return [];
    const { until, count, held } = short;
    return [
      {
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector: 'film-words-held',
        location: { file, ...position(text, Math.max(0, text.indexOf(`"${frame.id}"`))) },
        observed: `${count} words for ${held} s, from ${from} to ${until} s`,
        message: `the words of frame "${frame.id}" leave before they can be read; rest it at least ${Math.ceil(count * perWord * 10) / 10} s, better twice that, or show fewer words`,
      },
    ];
  });
}
