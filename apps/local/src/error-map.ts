// A union of literals (such as 4 or 8) fails with zod's bare "Invalid input", which leaves the caller guessing.
// The MCP SDK and the command line parse each call with the tool's own schema, so one map for this process
// covers both, and such a refusal lists the values it accepts, as an enum's already does.
import { z } from 'zod';

z.config({
  customError: (issue) => {
    if (issue.code !== 'invalid_union') return undefined;
    const values: unknown[] = [];
    for (const [only, ...more] of issue.errors) {
      // Any other kind of union keeps zod's own message.
      if (only?.code !== 'invalid_value' || only.path.length || more.length) return undefined;
      values.push(...only.values);
    }
    // A discriminated union with no matching branch has no values to list.
    if (!values.length) return undefined;
    return `Invalid option: expected one of ${values.map((v) => JSON.stringify(v)).join('|')}`;
  },
});
