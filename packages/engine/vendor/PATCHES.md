# Patches to vendored code

Each patch is marked in the source with `swash patch NNNN`. Send each one upstream to ThemeWorks, then
drop it here when a re-vendor picks up the fix.

## 0001: contrast fix ignored hex and rgb inputs

**File:** `themeworks/src/lib/engine/contrast/fix.ts` (`findFixedFgValue`, `findFixedFgValueDual`)

**Bug:** the parsed colour was relabelled `mode: "oklch"` instead of converted, so a hex or rgb colour had no
`l`, `c` or `h`. The search then assumed mid lightness, lost the hue, and chose the wrong direction.
Asking to fix `#7aa7ff` on white returned `oklch(1 0 0)`, which is white, at a 1:1 ratio.

**Found by:** type-checking the vendored code against `@types/culori`, which rejected the cast.

**Fix:** convert with culori's `converter("oklch")`, for both the foreground and the background.
Regression test: `packages/engine/test/contrast.test.ts`.

## 0002: contrast ratios were wrong for any colour that wasn't hex

**File:** `themeworks/mcp/src/utilityTools.ts` (`checkContrast`)

**Bug:** `wcagRatio` and `apcaLC` in `contrast/index.ts` parse hex only, but the tool's schema accepts any
CSS colour. A name or `oklch()` input was read as garbage: **"black" on "white" reported 1.00:1** and failed
every level. The fix result was affected too, because `findFixedFgValue` returns an `oklch()` string that was
then re-measured with the hex-only function, so a passing fix was reported as `reached: false`.

**Found by:** a regression test for patch 0001 (`#333333` on black) that failed for a different reason.

**Fix:** convert the foreground, the background and the fixed colour to hex with culori before any
measurement. The fixed colour is now returned as hex. Out-of-gamut colours are clamped to sRGB, which
is what WCAG 2 measures anyway. swash also rejects inputs culori can't parse (`src/tools/color.ts`).
Regression tests: `packages/engine/test/contrast.test.ts`.

## 0003: a fixed colour could fail on screen

**File:** `themeworks/src/lib/engine/contrast/fix.ts` (`findFixedFgValue`)

**Bugs:**
1. The search keeps the original chroma at every lightness, so a saturated colour (for example `#0000cc`
   lightened against black) leaves the sRGB gamut. The search measured that impossible colour; the screen
   shows a clamped one at 4.3:1.
2. The search stops exactly on the target. Rounding to 8-bit hex, which every stylesheet does and which
   patch 0002 now does too, can move it just under.

**Fix:** clamp each candidate's chroma to sRGB (culori `clampChroma`) before measuring and returning it,
and search for `target + 0.05` so hex rounding can't undo the pass. The APCA variant has the same
pattern and is not patched yet. Regression tests: `packages/engine/test/contrast.test.ts`, plus a property
test across many colour pairs.
