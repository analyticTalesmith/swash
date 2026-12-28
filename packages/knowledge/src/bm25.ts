/**
 * Okapi BM25 keyword search over the corpus. Chosen before embeddings on purpose: it needs no model,
 * no vector store and no network, and it is the baseline any later embedding or hybrid search must beat
 * on the retrieval eval (recall@k).
 */
const STOP = new Set(
  'a an and are as at be but by for from has have in is it its not of on or that the this to was were will with your you'.split(
    ' ',
  ),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export interface Doc {
  /** Field text and the weight its terms get (repeating a field is how BM25F-lite weights it). */
  fields: { text: string; weight: number }[];
}

export class Bm25Index {
  private readonly tf: Map<string, number>[] = [];
  private readonly lengths: number[] = [];
  private readonly df = new Map<string, number>();
  private readonly avgLength: number;

  constructor(
    docs: Doc[],
    private readonly k1 = 1.2,
    private readonly b = 0.75,
  ) {
    for (const doc of docs) {
      const counts = new Map<string, number>();
      let length = 0;
      for (const field of doc.fields)
        for (const term of tokenize(field.text)) {
          counts.set(term, (counts.get(term) ?? 0) + field.weight);
          length += field.weight;
        }
      for (const term of counts.keys()) this.df.set(term, (this.df.get(term) ?? 0) + 1);
      this.tf.push(counts);
      this.lengths.push(length);
    }
    this.avgLength = this.lengths.reduce((a, b) => a + b, 0) / Math.max(1, docs.length);
  }

  /** Returns [docIndex, score] pairs, best first, only for documents that match at least one term. */
  search(query: string, filter?: (index: number) => boolean): [number, number][] {
    const terms = [...new Set(tokenize(query))];
    const n = this.tf.length;
    const scores: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      if (filter && !filter(i)) continue;
      let score = 0;
      for (const term of terms) {
        const f = this.tf[i]!.get(term);
        if (!f) continue;
        const df = this.df.get(term)!;
        const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
        score +=
          (idf * (f * (this.k1 + 1))) /
          (f + this.k1 * (1 - this.b + (this.b * this.lengths[i]!) / this.avgLength));
      }
      if (score > 0) scores.push([i, score]);
    }
    return scores.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  }
}
