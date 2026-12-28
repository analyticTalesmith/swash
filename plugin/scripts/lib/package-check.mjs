// Package check: says whether a design package in design/ is well formed, so the build and the done gate can
// rely on its ids. It checks form, not quality: whether the stories are good is the owner's to accept.
// Works on a map of file name -> text so the rules can be tested without a file system. Node built-ins only.

export const PACKAGE_FILES = ['product.md', 'stories.md', 'coverage.md', 'done.md'];

const STORY = /^###\s+(S-[A-Z]\d+)\b/;
const CRITERION = /^(\d+)\.\s/;
const CITATION = /\[pattern:\s*([^\]]*)\]/g;
// Library ids are lower-case words joined by hyphens, optionally after their kind: tree-view, ux/tree-view.
const PATTERN_ID = /^(?:[a-z]+\/)?[a-z0-9]+(?:-[a-z0-9]+)*$/;
// A status is lower case and stands alone or leads a note: open, open: click, n/a: no keyboard drag, later.
// "Open the menu" or a state named "open (menu)" is a label, not a status.
const STATUS = /^(open|later|n\/a)(?=$|\s*[:·])(.*)$/;

const lines = (text) => text.split(/\r?\n/);
const headings = (text) =>
  lines(text)
    .filter((line) => /^#{2,3}\s/.test(line))
    .map((line) =>
      line
        .replace(/^#+\s+/, '')
        .trim()
        .toLowerCase(),
    );

// Anything that looks like a status, right or wrong: it decides which columns are status columns, and the
// strict STATUS then refuses the wrong ones (Open, yes, N/A, done) instead of reading them as labels.
const STATUS_LIKE = /^(open|later|n\/a|yes|no|done|todo|tbd)(?=$|\s*[:·])/i;

function checkCitations(file, line, where, label, problems, summary) {
  for (const [, cited] of line.matchAll(CITATION)) {
    const pattern = cited.trim();
    if (!PATTERN_ID.test(pattern)) {
      problems.push(
        `${file}:${where}: ${label}cites "${pattern}"; citations use the library's ids, like [pattern: tree-view]`,
      );
    } else if (!summary.patterns.includes(pattern)) summary.patterns.push(pattern);
  }
}

function checkStories(text, problems, summary) {
  const places = new Map();
  let story = null;
  let count = 0;
  let criterion = null; // the criterion a wrapped (indented) line continues
  const close = () => {
    if (story && count === 0) problems.push(`stories.md: ${story} has no acceptance criteria`);
  };
  lines(text).forEach((line, i) => {
    const where = `stories.md:${i + 1}`;
    const heading = STORY.exec(line);
    if (heading || /^#{1,3}\s/.test(line)) {
      close();
      story = heading ? heading[1] : null;
      count = 0;
      criterion = null;
      if (story) {
        if (summary.stories.includes(story))
          problems.push(`${where}: story ${story} appears twice`);
        else summary.stories.push(story);
      }
      return;
    }
    const item = CRITERION.exec(line);
    if (story && item) {
      count++;
      criterion = `${story}.${item[1]}`;
      if (!places.has(criterion)) {
        places.set(criterion, []);
        summary.criteria.push(criterion);
      }
      places.get(criterion).push(where);
    } else if (!/^\s+\S/.test(line)) {
      criterion = null;
    }
    checkCitations('stories.md', line, i + 1, criterion ? `${criterion} ` : '', problems, summary);
  });
  close();
  if (summary.stories.length === 0) {
    problems.push('stories.md: no stories (headings like "### S-A1 ...")');
  }
  for (const [id, where] of places) {
    if (where.length > 1) {
      problems.push(`stories.md: ${id} appears ${where.length} times, at ${where.join(', ')}`);
    }
  }
}

const cells = (row) =>
  row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());

// In each table, the label columns come first and name the row; the first column where most filled cells look
// like a status starts the status columns, and every column from there on holds statuses. So an action called
// "open" stays a label, and junk that outnumbers the statuses in a column is still refused (review at
// e4adb47). Every cell in a status column must be open,
// n/a or later, alone or with a note. A bare n/a is allowed: in a state table it usually means the
// representation cannot show the state, and the package that won the spike used it that way (owner's yes,
// 2026-12-11). A blank cell, or a status column blank in every row, is what is refused.
function checkCoverage(text, problems, summary) {
  const all = lines(text);
  let statusCells = 0;
  all.forEach((line, i) => checkCitations('coverage.md', line, i + 1, '', problems, summary));
  for (let i = 0; i < all.length; i++) {
    if (!/^\s*\|/.test(all[i]) || !/^\s*\|[\s|:-]+\|?\s*$/.test(all[i + 1] ?? '')) continue;
    const header = cells(all[i]);
    const rows = [];
    let j = i + 2;
    for (; j < all.length && /^\s*\|/.test(all[j]); j++) {
      rows.push({ line: j + 1, cells: cells(all[j]) });
    }
    const filled = header.map((_, c) => rows.map((r) => r.cells[c] ?? '').filter(Boolean));
    const first = filled.findIndex(
      (col) => col.filter((cell) => STATUS_LIKE.test(cell)).length * 2 > col.length,
    );
    const status = header.map((_, c) => first >= 0 && c >= first);
    const blank = header.map((column, c) => status[c] && column !== '' && filled[c].length === 0);
    if (status.some(Boolean)) {
      header.forEach((column, c) => {
        if (blank[c]) {
          problems.push(
            `coverage.md:${i + 1}: column "${column}" is blank in every row; each cell must be open, n/a or later`,
          );
        }
      });
    }
    for (const row of rows) {
      const name = row.cells.filter((cell, c) => !status[c] && cell).join(' / ');
      header.forEach((column, c) => {
        if (!status[c] || blank[c]) return; // a blank column is reported once, above
        const cell = row.cells[c] ?? '';
        if (STATUS.test(cell)) statusCells++;
        else {
          const where = `coverage.md:${row.line}: row "${name}", column "${column}"`;
          const what = cell ? `is "${cell}"` : 'is empty';
          problems.push(`${where} ${what}; each cell must be open, n/a or later`);
        }
      });
    }
    i = j - 1;
  }
  if (statusCells === 0 && !problems.some((p) => p.startsWith('coverage.md:'))) {
    problems.push(
      'coverage.md: no coverage cells; tables must mark each action and state open, n/a or later',
    );
  }
}

function checkSections(file, text, required, problems) {
  const found = headings(text);
  for (const section of required) {
    if (!found.includes(section.toLowerCase())) problems.push(`${file}: no "${section}" section`);
  }
}

/** Returns { problems, stories, criteria, patterns }; an empty problems list means the package is well formed. */
export function checkPackage(files) {
  const problems = [];
  const summary = { stories: [], criteria: [], patterns: [] };
  const missing = PACKAGE_FILES.filter((name) => typeof files[name] !== 'string');
  for (const name of missing) problems.push(`${name}: missing from design/`);
  if (!missing.includes('product.md')) {
    checkSections('product.md', files['product.md'], ['Job to be done', 'Who it is for'], problems);
    if (!headings(files['product.md']).includes('grounding')) {
      problems.push(
        'product.md: no "Grounding" section; the package must list which patterns it looked up and what it could not ground in the pattern library',
      );
    }
  }
  if (!missing.includes('stories.md')) checkStories(files['stories.md'], problems, summary);
  if (!missing.includes('coverage.md')) checkCoverage(files['coverage.md'], problems, summary);
  if (!missing.includes('done.md')) {
    checkSections(
      'done.md',
      files['done.md'],
      ['What success looks like', 'What failure looks like', 'Checklist'],
      problems,
    );
  }
  return { problems, ...summary };
}
