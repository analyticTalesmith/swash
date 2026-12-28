/**
 * Public surface of the Ramp engine module.
 * Spec: .claude/docs/planning/tools/ramp.md
 */

export * from "./types";
export { computeAnchorStop } from "./computeAnchorStop";
export {
  findClosestName,
  slugifyName,
  type ClosestNameMatch,
} from "./findClosestName";
export {
  evaluateLightnessCurve,
  evaluateHueCurve,
  evaluateSaturationCurve,
  type SaturationMode,
} from "./curves";
export { maxSrgbChroma, _resetMaxSrgbChromaCache } from "./maxSrgbChroma";
export { solveAnchorPin, type AnchorPinResult } from "./solveAnchorPin";
export { clampToGamut, classifyGamut, type ClampResult } from "./clampToGamut";
export { generateRamp, type GenerateRampResult } from "./generateRamp";
export { formatRamp, type FormatOptions } from "./formatRamp";
export {
  L_PRESETS,
  H_PRESETS,
  S_PRESETS,
  STYLE_SPECS,
  DEFAULT_STYLE,
  styleToCurves,
  detectLPreset,
  detectHPreset,
  detectSPreset,
  detectStyle,
  type LPresetName,
  type HPresetName,
  type SPresetName,
  type StyleName,
} from "./presets";
