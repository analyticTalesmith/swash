import { shippedCorpus, type Entry } from '@swash/knowledge';

let loaded: Entry[] | undefined;

/**
 * The shipped knowledge, read once per process: it never changes while the server runs, and reading it again
 * on every call (about 280 files, or the embedded copy's parse) made each directions draw slow.
 */
export function corpus(): Entry[] {
  loaded ??= shippedCorpus();
  return loaded;
}
