/**
 * Fluid sizing — CSS clamp() builder.
 *
 *   sizeMin       at viewport ≤ viewportMin
 *   sizeMax       at viewport ≥ viewportMax
 *   linear blend in between
 *
 * Shared primitive — imported by Typography and Type Scale (and by future
 * Spacing / Radius / Grid tools). See spacing.md §1.2 and
 * tools-architecture.md §9.11 for the extraction rationale.
 *
 * Behavior contract: byte-for-byte identical output to the previous
 * `src/lib/engine/typography/fluid.ts` and `src/lib/engine/typescale/fluid.ts`
 * implementations. This module IS those implementations, lifted to a shared
 * location. The old paths now re-export from here.
 */

export interface FluidBounds {
  sizeMin: number;
  sizeMax: number;
}

export function computeFluidBounds(size: number, spread: number): FluidBounds {
  return {
    sizeMin: size * (1 - spread),
    sizeMax: size * (1 + spread),
  };
}

export interface FluidClampInput {
  sizeMin: number; // rem
  sizeMax: number; // rem
  viewportMin: number; // rem
  viewportMax: number; // rem
}

const round4 = (n: number) => Math.round(n * 10000) / 10000;

export function buildFluidClamp({
  sizeMin,
  sizeMax,
  viewportMin,
  viewportMax,
}: FluidClampInput): string {
  // preferred(rem at viewport vp_rem) = a_rem + b_vw * (vp_rem * 16 / 100)
  // Solve for a, b s.t. preferred(viewportMin) = sizeMin, preferred(viewportMax) = sizeMax.
  const vwToRem = (vpRem: number) => (vpRem * 16) / 100;
  const slopeRemPerVwRem =
    (sizeMax - sizeMin) / (vwToRem(viewportMax) - vwToRem(viewportMin));
  const b = slopeRemPerVwRem;
  const a = sizeMin - b * vwToRem(viewportMin);

  return `clamp(${round4(sizeMin)}rem, calc(${round4(a)}rem + ${round4(b)}vw), ${round4(sizeMax)}rem)`;
}
