/**
 * Monotone cubic interpolation (Fritsch–Carlson, 1980).
 * Given N (x, y) points sorted by ascending x, compute Hermite slopes
 * such that interpolation between adjacent points is monotonic — never
 * overshooting either endpoint.
 *
 * Used by the three ramp curves to smoothly fill between the 11 fixed
 * Y values (one per canonical stop) when intermediate stops (150, 250,
 * etc.) are requested for the 19-stop output.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §5.
 */

/** Compute Fritsch–Carlson monotonic slopes for N points. */
function computeSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const n = xs.length;
  if (n < 2) return [0];

  // Secant slopes between consecutive points.
  const d: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  }

  // Initial tangents = average of adjacent secants; endpoints get the secant.
  const m: number[] = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = (d[i - 1] + d[i]) / 2;
  }

  // Fritsch–Carlson monotonicity adjustment.
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      const t = 3 / h;
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }

  return m;
}

/**
 * Interpolate a single y value at x given knot points (xs, ys).
 * xs MUST be sorted ascending. x is clamped to [xs[0], xs[n-1]].
 */
export function monotoneInterpolate(
  xs: readonly number[],
  ys: readonly number[],
  m: readonly number[],
  x: number,
): number {
  const n = xs.length;
  if (n === 0) return 0;
  if (n === 1) return ys[0];
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];

  // Binary search for the segment containing x.
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }

  const h = xs[hi] - xs[lo];
  const t = (x - xs[lo]) / h;
  const t2 = t * t;
  const t3 = t2 * t;

  // Hermite basis functions.
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return h00 * ys[lo] + h10 * h * m[lo] + h01 * ys[hi] + h11 * h * m[hi];
}

/** Convenience: build an interpolator function from (xs, ys). */
export function makeMonotoneInterpolator(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const m = computeSlopes(xs, ys);
  return (x: number) => monotoneInterpolate(xs, ys, m, x);
}
